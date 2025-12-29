import { Principal } from '../types/mcp';
import { env } from '../config/env';

// Mock Identity Store
const API_KEYS: Record<string, Principal> = {
    'sk_admin_12345': { id: 'admin-user', role: 'admin', permissions: ['*'] },
    'sk_agent_007': { id: 'senior-agent', role: 'agent', permissions: ['tools/call'] },
    'sk_guest_999': { id: 'guest-user', role: 'user', permissions: [] },
};

export class IdentityService {
    static async resolve(apiKey: string): Promise<Principal | null> {
        // In production, this would hit Redis or Postgres
        // For now, check hardcoded keys + Environment Admin Key

        if (apiKey === env.JWT_SECRET) {
            return { id: 'system-admin', role: 'admin', permissions: ['*'] };
        }

        const principal = API_KEYS[apiKey];
        if (principal) return principal;

        return null;
    }
}
