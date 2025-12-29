import { redis, RedisKeys } from '../config/redis';
import { logger } from '../config/logger';
import crypto from 'crypto';

export class RedisControls {

    static async checkRateLimit(agentId: string): Promise<boolean> {
        const key = RedisKeys.RATE_LIMIT(agentId);
        try {
            const current = await redis.incr(key);
            if (current === 1) {
                await redis.expire(key, 60);
            }
            return current <= 100;
        } catch (err) {
            logger.error({ err }, "Redis Rate Limit Failure");
            throw err;
        }
    }

    static async checkReplay(body: any): Promise<boolean> {
        const hash = crypto.createHash('sha256').update(JSON.stringify(body)).digest('hex');
        const key = RedisKeys.REPLAY_HASH(hash);

        try {
            // Atomic Set if Not Exists with Expiry
            // Returns 'OK' if set (fresh), null if exists (replay)
            // ioredis set(key, value, 'EX', seconds, 'NX')
            const res = await redis.set(key, '1', 'EX', 300, 'NX');
            return res === 'OK';
        } catch (err) {
            logger.error({ err }, "Redis Replay Check Failure");
            throw err;
        }
    }

    static async acquireLock(agentId: string): Promise<(() => Promise<void>) | null> {
        const key = RedisKeys.EXEC_LOCK(agentId);
        try {
            // Lock for 30s
            const res = await redis.set(key, 'locked', 'EX', 30, 'NX');
            if (res !== 'OK') return null;

            return async () => {
                await redis.del(key);
            };
        } catch (err) {
            logger.error({ err }, "Redis Lock Acquisition Failure");
            throw err;
        }
    }
}
