import { db } from '../config/database';
import { logger } from '../config/logger';

export interface AuthenticatedAgent {
    id: string; // UUID
    name: string;
    role: string;
}

export class AgentService {

    /**
     * Authenticate via Token Table.
     */
    static async authenticate(token: string): Promise<AuthenticatedAgent | null> {
        try {
            const res = await db.query(
                `SELECT a.id, a.name, a.role, a.status
                 FROM tokens t
                 JOIN agents a ON t.agent_id = a.id
                 WHERE t.token_id = $1 AND (t.expires_at IS NULL OR t.expires_at > NOW())`,
                [token]
            );

            if (res.rows.length === 0) {
                logger.warn("Auth Failed: Invalid Token");
                return null;
            }

            const agent = res.rows[0];
            if (agent.status !== 'active') {
                logger.warn({ agentId: agent.id }, "Auth Failed: Agent Disabled");
                return null;
            }

            return {
                id: agent.id,
                name: agent.name,
                role: agent.role
            };

        } catch (err) {
            logger.error({ err }, "DB Auth Error");
            // Fail Closed check: If DB fails, we return null -> 401
            return null;
        }
    }
}
