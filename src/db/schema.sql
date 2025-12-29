-- Enable pgcrypto for UUIDs
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Agents
CREATE TABLE IF NOT EXISTS agents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  role TEXT DEFAULT 'agent',
  status TEXT DEFAULT 'active', -- active, disabled
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Tokens (API Keys)
CREATE TABLE IF NOT EXISTS tokens (
  token_id TEXT PRIMARY KEY, -- The actual secret/hash
  agent_id UUID NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  expires_at TIMESTAMP WITH TIME ZONE
);

-- 3. Tools (Registry)
CREATE TABLE IF NOT EXISTS tools (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tool_name TEXT UNIQUE NOT NULL,
  allowed_actions TEXT[] NOT NULL DEFAULT '{}'
);

-- 4. Policies (RBAC/ABAC)
CREATE TABLE IF NOT EXISTS policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id UUID REFERENCES agents(id) ON DELETE CASCADE, -- If NULL, could be global policy? User implied specific.
  tool_name TEXT NOT NULL,
  action TEXT NOT NULL,
  effect TEXT CHECK (effect IN ('allow', 'deny')) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_policies_lookup ON policies(agent_id, tool_name);

-- 5. Audit Logs (Immutable)
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id UUID, -- Nullable if auth failed
  tool_name TEXT NOT NULL,
  action TEXT NOT NULL,
  decision TEXT NOT NULL, -- allow, deny
  reason TEXT,
  request_hash TEXT, -- SHA256 of payload
  timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(timestamp);
CREATE INDEX IF NOT EXISTS idx_audit_agent ON audit_logs(agent_id);
