import { logger } from '../config/logger';
import { env } from '../config/env';

export class McpForwarder {
    private upstreamUrl: string;
    private timeoutMs: number;

    constructor(upstreamUrl: string, timeoutMs: number = 5000) {
        this.upstreamUrl = upstreamUrl;
        this.timeoutMs = timeoutMs;
    }

    async forward(payload: any, headers: Record<string, string>) {
        logger.info({ upstream: this.upstreamUrl, method: payload.method }, "Forwarding MCP Request");

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.timeoutMs);

        try {
            // Clean headers - do not forward sensitive auth headers to untrusted upstream
            const safeHeaders = {
                'Content-Type': 'application/json',
                'x-request-id': headers['x-request-id'],
                // Add trace headers if needed
            };

            // @ts-ignore
            const response = await fetch(this.upstreamUrl, {
                method: 'POST',
                headers: safeHeaders,
                body: JSON.stringify(payload),
                signal: controller.signal
            });

            clearTimeout(timeoutId);

            if (!response.ok) {
                logger.error({ status: response.status }, "Upstream MCP Server Error");
                throw new Error(`Upstream error: ${response.statusText}`);
            }

            const data = await response.json();
            return data;

        } catch (error: any) {
            clearTimeout(timeoutId);
            if (error.name === 'AbortError') {
                logger.error("Upstream request timed out");
                throw new Error("Upstream request timed out");
            }
            logger.error({ err: error }, "Forwarding failed");
            throw error;
        }
    }
}

// Singleton or configurable instance
// For demo, we point to a mock upstream or itself (careful of loops, but fine for structural demo)
export const mcpForwarder = new McpForwarder(process.env.MCP_UPSTREAM_URL || 'http://localhost:3001/mcp'); 
