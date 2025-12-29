import { Pool } from 'pg';
import { env } from './env';
import { logger } from './logger';

// Strict Postgres Connection (Production Ready)
const pool = new Pool({
    connectionString: env.DATABASE_URL,
    ssl: env.NODE_ENV === 'production' ? { rejectUnauthorized: true } : false,
    max: 20, // Connection pool size
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
});

pool.on('error', (err) => {
    logger.fatal({ err }, "Unexpected Database Error (Fail Closed)");
    process.exit(1);
});

export const db = {
    query: (text: string, params?: any[]) => pool.query(text, params),
    connect: () => pool.connect(),
    end: () => pool.end()
};

export async function checkDatabaseHealth(): Promise<boolean> {
    try {
        await db.query('SELECT 1');
        return true;
    } catch (err) {
        logger.error({ err }, "Database Health Check Failed");
        return false;
    }
}
