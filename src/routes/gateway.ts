import { FastifyInstance } from 'fastify';

export async function gatewayRoutes(server: FastifyInstance) {
    // Deprecated. Use src/proxy/server.ts for the Secure Proxy implementation.
    server.log.warn("Legacy gatewayRoutes loaded but not implemented. Use /mcp endpoint via proxy/server.ts");
}
