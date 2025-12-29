import { z } from 'zod';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const envSchema = z.object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.coerce.number().default(3000),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),

    // Infrastructure (MANDATORY - No Defaults, No Mocks)
    DATABASE_URL: z.string().url("Valid DATABASE_URL is required"),
    REDIS_URL: z.string().url("Valid REDIS_URL is required"),

    // Security
    FAIL_MODE: z.literal('fail_closed').default('fail_closed'),
    JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 chars"),

    // Operational
    MODE: z.enum(['server', 'policy_check']).default('server')
});

export const env = envSchema.parse(process.env);
