import { db } from '../config/database';
import { logger } from '../config/logger';
import fs from 'fs';
import path from 'path';

/**
 * Production Seeder
 * Ensure basic policies exist.
 */
export async function seedDatabase(client: any): Promise<boolean> {
    logger.info('🛡️ Verifying Security Policies...');

    try {
        // 1. Ensure Schema
        const schemaPath = path.join(__dirname, 'schema.sql');
        if (fs.existsSync(schemaPath)) {
            const schema = fs.readFileSync(schemaPath, 'utf8');
            await client.query(schema);
        }

        // 2. Check for Agent
        // We look up by name or a fixed ID if we want consistency.
        const AGENT_NAME = 'mock-agent-001';
        let agentId: string;

        const agentRes = await client.query('SELECT id FROM agents WHERE name = $1', [AGENT_NAME]);
        if (agentRes.rows.length === 0) {
            logger.info('Creating Default Agent...');
            const insRes = await client.query(
                `INSERT INTO agents (name, role, status) VALUES ($1, 'agent', 'active') RETURNING id`,
                [AGENT_NAME]
            );
            agentId = insRes.rows[0].id;

            // Create Token
            // In real world, hash this. For MVP step 3 req: "token: secret_token_123"
            // The prompt "TABLE tokens (token_id TEXT PRIMARY KEY...)" implies raw token or hash ID?
            // "token_id" usually means the lookup ID. If using Bearer token, we usually treat the token as the secret.
            // I will store the token "secret_token_123" directly as token_id for simplicity of lookup, 
            // OR usually we hash it. The requirements didn't specify hashing for this table, but assumed it matches.
            // Let's store it as is for the demo requirement compliance.
            await client.query(
                `INSERT INTO tokens (token_id, agent_id, expires_at) VALUES ($1, $2, NOW() + INTERVAL '1 year')`,
                ['secret_token_123', agentId]
            );
        } else {
            agentId = agentRes.rows[0].id;
        }

        // 3. Tools
        // crm -> allowed: read
        await client.query(
            `INSERT INTO tools (tool_name, allowed_actions) VALUES ($1, $2)
             ON CONFLICT (tool_name) DO UPDATE SET allowed_actions = $2`,
            ['crm', ['read']]
        );
        // filesystem -> allowed: [] (none)
        await client.query(
            `INSERT INTO tools (tool_name, allowed_actions) VALUES ($1, $2)
             ON CONFLICT (tool_name) DO UPDATE SET allowed_actions = $2`,
            ['filesystem', []]
        );

        // 4. Policies
        // allow crm/read
        // deny crm/delete
        // We use UPSERT or DELETE+INSERT

        // Clean existing policies for this agent/tool to ensure clean state
        await client.query('DELETE FROM policies WHERE agent_id = $1', [agentId]);

        // Allow crm/read
        await client.query(
            `INSERT INTO policies (agent_id, tool_name, action, effect) VALUES ($1, $2, $3, 'allow')`,
            [agentId, 'crm', 'read']
        );
        // Deny crm/delete
        await client.query(
            `INSERT INTO policies (agent_id, tool_name, action, effect) VALUES ($1, $2, $3, 'deny')`,
            [agentId, 'crm', 'delete']
        );

        logger.info('✅ Security Policies Enforced.');
        return true;

    } catch (err) {
        logger.error({ err }, '🚨 Seed Failed');
        throw err;
    }
}
