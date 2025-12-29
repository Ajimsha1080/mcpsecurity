export interface JsonRpcRequest {
    jsonrpc: "2.0";
    method: string;
    params?: any;
    id?: string | number | null;
}

export interface JsonRpcResponse {
    jsonrpc: "2.0";
    result?: any;
    error?: {
        code: number;
        message: string;
        data?: any;
    };
    id: string | number | null;
}

export interface McpToolCall {
    name: string;
    arguments: Record<string, any>;
}

export interface Principal {
    id: string;
    role: 'admin' | 'agent' | 'user';
    permissions: string[];
}

export interface SecurityContext {
    principal: Principal;
    requestId: string;
    timestamp: Date;
    ip: string;
}

export interface Policy {
    id: string;
    description: string;
    effect: 'allow' | 'deny';
    principals: string[] | ['*'];
    actions: string[] | ['*']; // e.g. "tool:execute", "resource:read"
    resources: string[] | ['*']; // Glob pattern?
    conditions?: Record<string, any>;
}
