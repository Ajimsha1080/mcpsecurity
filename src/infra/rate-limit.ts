import { redis, RedisKeys } from '../config/redis';
import { logger } from '../config/logger';

export class RateLimiter {
    /**
     * Checks rate limit for agent.
     * @returns {boolean} true if allowed, false if limit exceeded.
     * @throws Error if Redis fails (Fail Closed)
     */
    static async checkLimit(agentId: string, limit: number = 100, windowSeconds: number = 60): Promise<boolean> {
        const key = RedisKeys.RATE_LIMIT(agentId);

        try {
            const multi = redis.multi();
            multi.incr(key);
            multi.expire(key, windowSeconds);
            const res = await multi.exec();

            if (!res || !res[0]) {
                throw new Error("Redis Transaction Failed");
            }

            const [err, count] = res[0];
            if (err) throw err;

            if ((count as number) > limit) {
                return false;
            }
            return true;

        } catch (err) {
            logger.error({ err, agentId }, "Rate Limit Check Failed");
            // Fail Closed
            throw err;
        }
    }
}
