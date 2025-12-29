import { db } from '../config/database';
import { logger } from '../config/logger';

export interface AuditEntry {
    agentId?: string; // Optional if auth failed
    tool: string;
    action: string;
    decision: 'allow' | 'deny';
    reason: string;
    requestHash?: string;
}

export class AuditService {

    static async log(entry: AuditEntry) {
        try {
            await db.query(
                `INSERT INTO audit_logs (agent_id, tool_name, action, decision, reason, request_hash)
                 VALUES ($1, $2, $3, $4, $5, $6)`,
                [
                    entry.agentId || null,
                    entry.tool,
                    entry.action,
                    entry.decision,
                    entry.reason,
                    entry.requestHash || null
                ]
            );
        } catch (err) {
            logger.error({ err }, "🚨 FATAL: Audit Log Failure");
            // If Audit fails, we usually can't do much if the request was failing anyway,
            // but if the request was ALLOWED, this failure effectively denies it (if awaited in critical path).
            // "Logs MUST persist... If Postgres unavailable -> FAIL CLOSED".
            throw err;
        }
    }
}
