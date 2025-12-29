import Fastify from 'fastify';
import helmet from '@fastify/helmet';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit'; // IP level
import { env } from '../config/env';
import { authenticate } from '../middleware/auth';
import { validateMcpRequest } from '../middleware/validation';
import { McpProxyHandler } from './handler';
import { logger } from '../config/logger';
import { initDatabase } from '../db/init';
import { redis } from '../config/redis';
import { HealthMonitor } from '../infra/health';
import { PolicyValidator } from '../policy/validator';

const server = Fastify({
    logger: false
});

async function main() {
    try {
        // 1. Initialize & Verify Storage (Postgres)
        await initDatabase();

        // 2. Validate Policy Integrity (Security Gate)
        const isSafe = await PolicyValidator.validateStartup();
        if (!isSafe) {
            throw new Error("Security Policy Validation Failed");
        }

        // 3. Dry Run Mode
        if (env.MODE === 'policy_check') {
            logger.info("ℹ️ MODE=policy_check: Server passed validation. Exiting.");
            process.exit(0);
        }

        // 4. Validate Redis Connection
        const redisStatus = await redis.ping();
        if (redisStatus !== 'PONG') {
            throw new Error(`Redis Unreachable: ${redisStatus}`);
        }
        logger.info('Redis Connection Verified');

        // 5. Setup Server
        await server.register(helmet);
        await server.register(cors, { origin: false }); // Strict

        // IP Rate Limit (DDoS)
        await server.register(rateLimit, { max: 1000, timeWindow: '1 minute' });

        server.post('/mcp', {
            preValidation: [authenticate],
            preHandler: [validateMcpRequest],
            handler: McpProxyHandler.handle
        });

        server.get('/health', async () => {
            return await HealthMonitor.getHealth();
        });

        await server.listen({ port: env.PORT, host: '0.0.0.0' });
        logger.info(`🛡️ MCP Security Gateway running on port ${env.PORT}. Secure & Ready.`);

    } catch (err) {
        logger.fatal({ err }, "❌ Startup Failed");
        process.exit(1);
    }
}

main();