import { db } from '../config/database';
import { logger } from '../config/logger';

export class PolicyValidator {

    static async validateStartup(): Promise<boolean> {
        logger.info("🛡️ Performing Security Policy Integrity Check...");

        try {
            // 1. Check for Empty Policies
            const polCount = await db.query('SELECT count(*) as c FROM policies');
            if (parseInt(polCount.rows[0].c) === 0) {
                logger.error("❌ CRTICAL: No Security Policies Found! System unsafe.");
                return false;
            }

            // 2. Check for Wildcards (Strict Mode)
            const wildcardRes = await db.query(
                `SELECT * FROM policies WHERE tool_name = '*' OR action = '*'`
            );
            if (wildcardRes.rows.length > 0) {
                logger.error("❌ CRITICAL: Wildcard policies detected. Strict Mode prohibits wildcards.");
                return false;
            }

            // 3. Verify Integrity (Orphaned Policies)
            // Ensure all policies reference valid tools
            // (DB FK usually handles this, but let's check manually if loose)
            const orphanRes = await db.query(
                `SELECT p.id, p.tool_name FROM policies p 
                 LEFT JOIN tools t ON p.tool_name = t.tool_name
                 WHERE t.id IS NULL`
            );
            if (orphanRes.rows.length > 0) {
                logger.error({ policies: orphanRes.rows }, "❌ CRITICAL: Policies referencing unknown tools detected.");
                return false;
            }

            logger.info("✅ Policy Integrity Verified.");
            return true;

        } catch (err) {
            logger.error({ err }, "Policy Validation Error");
            return false;
        }
    }
}
