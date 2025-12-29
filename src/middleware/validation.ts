import { FastifyRequest, FastifyReply } from 'fastify';
import { z } from 'zod';
import { logger } from '../config/logger';

// Enhanced JSON-RPC Schema including strict limits
export const McpRequestSchema = z.object({
    jsonrpc: z.literal("2.0"),
    method: z.string().min(1).max(100),
    params: z.record(z.string(), z.any()).optional(),
    id: z.union([z.string(), z.number(), z.null()]).optional(),
}).strict(); // Reject unknown fields

export const validateMcpRequest = async (req: FastifyRequest, reply: FastifyReply) => {
    // 1. Payload Size Check (Fastify handles bodyLimit, but we double check logic if needed)
    // Fastify default is 1MB, ensuring we are within safe bounds for JSON-RPC

    // 2. Schema Validation
    const parseResult = McpRequestSchema.safeParse(req.body);

    if (!parseResult.success) {
        req.log.warn({ err: parseResult.error }, "Malformed MCP Request");
        return reply.code(400).send({
            jsonrpc: "2.0",
            id: null,
            error: {
                code: -32600,
                message: "Invalid Request",
                data: parseResult.error.format()
            }
        });
    }

    // Attach validated data to request for use in handler
    (req as any).mcpRequest = parseResult.data;
};
