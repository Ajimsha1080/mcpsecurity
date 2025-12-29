import { checkDatabaseHealth } from '../config/database';
import { redis } from '../config/redis';

export interface SystemHealth {
    status: 'ok' | 'degraded' | 'unhealthy';
    db: 'connected' | 'disconnected';
    redis: 'connected' | 'disconnected';
    timestamp: string;
}

export class HealthMonitor {
    static async getHealth(): Promise<SystemHealth> {
        const dbUp = await checkDatabaseHealth();
        const redisUp = redis.status === 'ready';

        const dbStatus = dbUp ? 'connected' : 'disconnected';
        const redisStatus = redisUp ? 'connected' : 'disconnected';
        const overall = (dbUp && redisUp) ? 'ok' : 'unhealthy';

        return {
            status: overall,
            db: dbStatus,
            redis: redisStatus,
            timestamp: new Date().toISOString()
        };
    }
}
