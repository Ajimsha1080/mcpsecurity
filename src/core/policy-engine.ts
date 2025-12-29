import { Policy, Principal } from '../types/mcp';
import { logger } from '../config/logger';

// Mock Policy Store - In a real app this would be in Redis/Postgres
// defaulting to explicit deny-all if no policies match
const policies: Policy[] = [
    {
        id: 'pol-001',
        description: 'Allow all agents to list tools',
        effect: 'allow',
        principals: ['*'],
        actions: ['tools/list'],
        resources: ['*'],
    },
    {
        id: 'pol-002',
        description: 'Allow senior-agent to execute read files',
        effect: 'allow',
        principals: ['senior-agent', 'mock-agent-001'],
        actions: ['tools/call'],
        resources: ['filesystem/read_file'],
    }
];

export class PolicyEngine {
    /**
     * Evaluates if a principal is allowed to perform an action on a resource.
     * Default is DENY.
     */
    static async evaluate(
        principal: Principal,
        action: string, // e.g. "tools/call"
        resource: string // e.g. "filesystem/read_file" or "*" for generic
    ): Promise<boolean> {

        // 1. Authorization Logic
        // We iterate through policies. If we find an explicit DENY, we stop and return false.
        // If we find an ALLOW, we keep checking for DENYs (if using priority), but for simplicity:
        // We will use "Deny-Overrides" or "First-Applicable". 
        // Let's go with: Default Deny. Search for matching ALLOW. If matching DENY found, block immediately.

        let allowed = false;

        // TODO: Optimize policy lookup (this is O(N))
        for (const policy of policies) {
            if (!this.matchPrincipal(policy.principals, principal.id)) continue;
            if (!this.matchAction(policy.actions, action)) continue;
            // For tools/call, the 'resource' is the specific tool name. 
            // For tools/list, resource is global (*).
            if (!this.matchResource(policy.resources, resource)) continue;

            if (policy.effect === 'deny') {
                logger.warn({ principal: principal.id, action, resource, matchedPolicy: policy.id }, 'Access Explicitly Denied');
                return false;
            }

            if (policy.effect === 'allow') {
                allowed = true;
            }
        }

        if (!allowed) {
            logger.info({ principal: principal.id, action, resource }, 'Access Denied (No matching allow policy)');
        }

        return allowed;
    }

    private static matchPrincipal(policyPrincipals: string[], principalId: string): boolean {
        return policyPrincipals.includes('*') || policyPrincipals.includes(principalId);
    }

    private static matchAction(policyActions: string[], action: string): boolean {
        // Exact match for now. Could support regex or globs.
        return policyActions.includes('*') || policyActions.includes(action);
    }

    private static matchResource(policyResources: string[], resource: string): boolean {
        // Simple glob matching support or direct string match
        if (policyResources.includes('*')) return true;
        return policyResources.includes(resource);
    }
}
