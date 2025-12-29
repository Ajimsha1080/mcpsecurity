CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id UUID NOT NULL,
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
  agent_id VARCHAR(255) NOT NULL,
  tenant_id VARCHAR(255) NOT NULL,
  tool VARCHAR(255) NOT NULL,
  action VARCHAR(255) NOT NULL,
  decision VARCHAR(10) NOT NULL CHECK (decision IN ('allow', 'deny')),
  policy_id VARCHAR(255),
  request_hash VARCHAR(64) NOT NULL, -- SHA-256 of payload
  metadata JSONB
);

CREATE INDEX IF NOT EXISTS idx_audit_agent ON audit_logs(agent_id);
CREATE INDEX IF NOT EXISTS idx_audit_tenant ON audit_logs(tenant_id);
CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON audit_logs(timestamp);

-- Optional: Revoke UPDATE/DELETE privileges in a real deployment
-- REVOKE UPDATE, DELETE ON audit_logs FROM mcp_role;
