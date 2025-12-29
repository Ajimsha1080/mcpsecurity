import { logger } from '../config/logger';

export enum AuditAction {
    Authentication = 'AUTH',
    Authorization = 'AUTHZ',
    ToolExecution = 'TOOL_EXEC',
    ResourceAccess = 'RESOURCE_READ',
    System = 'SYSTEM',
}

export enum AuditStatus {
    Success = 'SUCCESS',
    Failure = 'FAILURE',
    Denied = 'DENIED',
}

export class AuditLogger {
    static log(
        action: AuditAction,
        status: AuditStatus,
        context: {
            requestId: string;
            principalId?: string;
            resource?: string;
            details?: any;
        }
    ) {
        logger.info({
            event: 'audit_log',
            timestamp: new Date().toISOString(),
            action,
            status,
            requestId: context.requestId,
            principalId: context.principalId || 'anonymous',
            resource: context.resource,
            details: context.details,
        });
    }
}
