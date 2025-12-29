import { db } from '../config/database';
import { logger } from '../config/logger';
import { seedDatabase } from './seed';

export async function initDatabase() {
    logger.info('🔌 Connecting to Secure Storage...');
    const client = await db.connect();

    try {
        await client.query('BEGIN');

        // Seed & Validate
        await seedDatabase(client);

        // Verification
        const res = await client.query(`SELECT count(*) as c FROM agents`);
        if (parseInt(res.rows[0].c) === 0) {
            throw new Error("Integrity Check Failed: Agents Missing");
        }

        await client.query('COMMIT');
        logger.info('✅ Storage Subsystem Ready.');

    } catch (err) {
        await client.query('ROLLBACK');
        logger.error({ err }, '🚨 FATAL: Storage Initialization Failed');
        throw err;
    } finally {
        client.release();
    }
}
