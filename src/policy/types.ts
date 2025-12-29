export type PolicyEffect = 'allow' | 'deny';

export interface PolicyCondition {
    tool?: string;    // Regex or exact match
    action?: string;  // Regex or exact match
    tenantId?: string; // If present, applies only to this tenant
    agentId?: string; // If present, applies only to this agent
    params?: Record<string, string>; // Match specific parameters? (Advanced)
}

export interface PolicyRule {
    rule_id: string;
    effect: PolicyEffect;
    conditions: PolicyCondition;
    priority?: number; // Higher number = higher priority? Or simple order.
}

export interface PolicyDecision {
    allowed: boolean;
    reason?: string;
    matchedRuleId?: string;
}
