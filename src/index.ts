import fastify, { FastifyInstance, FastifyRequest } from 'fastify';
import helmet from '@fastify/helmet';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import crypto from 'crypto';
import { IncomingMessage } from 'http';
import { env } from './config/env';
import { logger } from './config/logger';
import { db, checkDatabaseHealth } from './config/database'; // fixed import
import { gatewayRoutes } from './routes/gateway';

const server: FastifyInstance = fastify({
    logger: true,
    requestIdHeader: 'x-request-id',
    genReqId: (req: IncomingMessage) => (req.headers['x-request-id'] as string) || crypto.randomUUID(),
    disableRequestLogging: true, // We will use a custom logger middleware if needed, or rely on Pino's default
});

// Security Middleware
async function bootstrap() {
    try {
        // 1. Security Headers
        await server.register(helmet, {
            global: true,
            contentSecurityPolicy: true, // Default strict CSP
            frameguard: { action: 'deny' }, // Prevent clickjacking
        });

        // 2. CORS (Strict)
        await server.register(cors, {
            origin: false, // Disable all by default, explicitly allow via logic later if needed or set strict allowlist
            methods: ['POST', 'GET'], // MCP is usually JSON-RPC over POST or SSE (GET)
        });

        // 3. Rate Limiting (DoS protection)
        await server.register(rateLimit, {
            max: 100,
            timeWindow: '1 minute',
            errorResponseBuilder: (req, context) => ({
                code: 429,
                error: 'Too Many Requests',
                message: 'Rate limit exceeded. Zero Trust enforced.',
            }),
        });

        // 4. Input Validation (Global Hook Placeholder)
        server.addHook('preValidation', async (request, reply) => {
            // Future: Validate content-type, size, etc.
        });

        // Health Check Endpoint
        server.get('/health', async (request, reply) => {
            const dbHealth = await checkDatabaseHealth();
            if (!dbHealth) {
                return reply.status(503).send({ status: 'down', db: 'unhealthy' });
            }
            return { status: 'ok', version: process.env.npm_package_version };
        });

        // Register Gateway Routes
        await server.register(gatewayRoutes);

        // Start Server
        await server.listen({ port: env.PORT, host: '0.0.0.0' });
        logger.info(`🛡️ MCP Security Gateway running on port ${env.PORT}`);

    } catch (err) {
        server.log.error(err);
        process.exit(1);
    }
}

// Graceful Shutdown
['SIGINT', 'SIGTERM'].forEach((signal) => {
    process.on(signal, async () => {
        logger.info(`Received ${signal}, shutting down...`);
        await server.close();
        await db.end();
        process.exit(0);
    });
});

bootstrap();
