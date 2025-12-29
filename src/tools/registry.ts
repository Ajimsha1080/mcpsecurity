import { db } from '../config/database';
import { logger } from '../config/logger';

/**
 * DB-Backed Tool Registry.
 */
export class ToolRegistry {

    /**
     * Checks if a tool is registered for the given tenant and allows the action.
     * @returns boolean true if valid and allowed.
     */
    static async validateTool(tenantId: string, toolName: string, actionName: string): Promise<boolean> {
        try {
            // Check if tool exists for this tenant (or globally null, if supported, but strict tenant for now)
            // And if action is in the allowed_actions array.
            const res = await db.query(
                `SELECT allowed_actions FROM tools WHERE name = $1 AND tenant_id = $2`,
                [toolName, tenantId]
            );

            if (res.rows.length === 0) {
                // Tool not registered
                return false;
            }

            const allowedActions: string[] = res.rows[0].allowed_actions || [];
            if (allowedActions.includes(actionName)) {
                return true;
            }

            return false;

        } catch (err) {
            logger.error({ err, tenantId, toolName }, "Tool Registry DB Lookup Failed");
            // Fail Closed
            throw err; // Let handler catch and return 500/503
        }
    }
}

/**
 * Helper to parse MCP Method Name into Tool + Action
 */
export function parseToolName(mcpName: string): { tool: string, action: string } | null {
    const separators = ['/', '.'];
    for (const sep of separators) {
        if (mcpName.includes(sep)) {
            const parts = mcpName.split(sep);
            if (parts.length === 2) {
                return { tool: parts[0], action: parts[1] };
            }
        }
    }
    return null;
}
