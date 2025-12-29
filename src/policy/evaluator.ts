import { db } from '../config/database';
import { logger } from '../config/logger';

export class PolicyEngine {

    static async evaluate(agentId: string, tool: string, action: string): Promise<{ allowed: boolean; reason: string }> {
        try {
            // 1. Tool Registry Check
            const toolRes = await db.query(
                `SELECT allowed_actions FROM tools WHERE tool_name = $1`,
                [tool]
            );

            if (toolRes.rows.length === 0) {
                // Must return 403 effectively, handled by calling code based on this decision
                return { allowed: false, reason: `Unknown Tool: ${tool} (Blocked by Registry)` };
            }

            const allowedActions = toolRes.rows[0].allowed_actions || [];
            if (!allowedActions.includes(action)) {
                return { allowed: false, reason: `Action '${action}' not supported by tool '${tool}'` };
            }

            // 2. Policy Check
            const policyRes = await db.query(
                `SELECT effect FROM policies 
                 WHERE agent_id = $1 AND tool_name = $2 AND action = $3`,
                [agentId, tool, action]
            );

            const rules = policyRes.rows;
            const denyRule = rules.find((r: any) => r.effect === 'deny');
            if (denyRule) return { allowed: false, reason: "Explicit Policy Deny" };

            const allowRule = rules.find((r: any) => r.effect === 'allow');
            if (allowRule) return { allowed: true, reason: "Policy Allow" };

            // 3. Default Deny
            return { allowed: false, reason: "Implicit Deny (No Allow Policy)" };

        } catch (err) {
            logger.error({ err, agentId, tool }, "Policy Evaluation DB Error");
            throw new Error("Policy Subsystem Unreachable"); // Causes 503 Fail Closed in Handler
        }
    }
}
