import Redis from 'ioredis';
import { env } from './env';
import { logger } from './logger';

// Strict Redis Connection (Fail Closed)
export const redis = new Redis(env.REDIS_URL, {
    maxRetriesPerRequest: 3,
    enableOfflineQueue: false, // Fail immediately if down
    retryStrategy: (times) => {
        if (times > 5) {
            logger.fatal("Redis Retry Limit Exceeded (Fail Closed)");
            return null; // Stop retrying, crash
        }
        return Math.min(times * 100, 2000); // Backoff
    }
});

redis.on('error', (err) => {
    logger.error({ err }, "Redis Connection Error");
});

export const RedisKeys = {
    RATE_LIMIT: (agentId: string) => `ratelimit:${agentId}`,
    EXEC_LOCK: (agentId: string) => `lock:${agentId}`,
    REPLAY_HASH: (hash: string) => `replay:${hash}`
};
