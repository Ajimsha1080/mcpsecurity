import { FastifyRequest, FastifyReply } from 'fastify';
import { logger } from '../config/logger';
import { AgentService } from '../core/agent-service';

export interface AuthenticatedRequest extends FastifyRequest {
    user: {
        agentId: string;
        name: string;
        role: string;
    };
}

export const authenticate = async (req: FastifyRequest, reply: FastifyReply) => {
    // 1. Extract Credentials
    const authHeader = req.headers.authorization;
    // x-agent-id is optional now as Token defines identity, but we can verify match if sent
    const declaredAgentId = req.headers['x-agent-id'] as string;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        logger.warn({ ip: req.ip }, "Missing Bearer Token");
        return reply.code(401).send({ error: "Unauthorized: Missing Token" });
    }

    const token = authHeader.split(' ')[1];

    // 2. Validate Credentials (DB Lookup)
    const agent = await AgentService.authenticate(token);

    if (!agent) {
        logger.warn({ ip: req.ip }, "Invalid Token");
        return reply.code(401).send({ error: "Unauthorized: Invalid Credentials" });
    }

    // Optional: Verify declared ID matches token identity
    if (declaredAgentId && declaredAgentId !== agent.name && declaredAgentId !== agent.id) {
        // agent.name is 'mock-agent-001' usually. agent.id is UUID.
        // If user sends name, we check name. If UUID, check ID.
        // For now, let's warn but rely on Token identity.
        logger.warn({ declared: declaredAgentId, actual: agent.name }, "Agent ID Mismatch (Token vs Header)");
    }

    // 3. Attach Identity
    (req as unknown as AuthenticatedRequest).user = {
        agentId: agent.id, // UUID
        name: agent.name,
        role: agent.role
    };

    logger.debug({ agentId: agent.id }, "Agent Authenticated");
};
