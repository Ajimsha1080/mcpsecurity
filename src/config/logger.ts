import pino from 'pino';
import { env } from './env';

export const logger = pino({
    level: env.LOG_LEVEL,
    // transport: undefined, // Standard JSON output for now to reduce errors
    redact: {
        paths: ['req.headers.authorization', 'req.headers["x-mcp-api-key"]', 'password', 'token'],
        censor: '[REDACTED]',
    },
    serializers: {
        req: (req) => ({
            method: req.method,
            url: req.url,
            id: req.id,
            remoteAddress: req.remoteAddress,
        }),
        err: pino.stdSerializers.err,
    },
});
