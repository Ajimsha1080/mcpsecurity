# MCP Security Gateway

**Production Level Security Proxy for AI Agents**

## 🚨 The Problem
Model Context Protocol (MCP) connects AI agents to your sensitive infrastructure (Databases, APIs, Filesystems). Without a gateway, a compromised or hallucinating AI has **unrestricted access** to destroy data, leak secrets, or crash systems.

## 🛡️ The Solution
This Gateway acts as a **Zero Trust** firewall for MCP. It sits between your AI Agent and your MCP Servers, enforcing strict policies, audit logging, and rate limiting.

**Guarantees:**
*   **Fail-Closed Architecture**: If DB, Redis, or Policies are unreachable, ALL execution stops.
*   **No Wildcards**: Explicit allow-lists only.
*   **Immutable Audit Logs**: Every decision (allow/deny) is recorded in Postgres.
*   **Replay Protection**: Prevents duplicate tool execution.
*   **Execution Locking**: Prevents race conditions by locking agents to 1 request at a time.

## 🏗️ Architecture

```mermaid
graph LR
    A[AI Agent] -->|JSON-RPC via HTTP| G[Security Gateway]
    G -->|Auth Token Lookkup| DB[(PostgreSQL)]
    G -->|Rate Limit & Lock| R[(Redis)]
    G -->|Policy Check| DB
    G -->|Audit Log| DB
    G -->|Authorized Call| T[MCP Tool Server]
```

## 🚀 How to Run

### Prerequisites
*   PostgreSQL
*   Redis
*   Node.js 18+

### Environment
Create `.env`:
```bash
NODE_ENV=production
DATABASE_URL=postgresql://user:pass@host:5432/mcp_sec
REDIS_URL=redis://host:6379
JWT_SECRET=super_long_secret_32_chars_plus
FAIL_MODE=fail_closed
```

### Start
```bash
# Install
npm install

# Test Policy Validity
MODE=policy_check npm start

# Run Server
# Run Server
npm start

### CLI Tools
```bash
# Run Attack Simulation
npm run test:security

# Tail Audit Logs
npm run audit:tail

# Export Audit Logs
npm run audit:export
```
```

## ✅ Security Capabilities

| Feature | Implementation | Threat Mitigated |
| :--- | :--- | :--- |
| **Authentication** | Bearer Token (DB Backed) | Unauthorized Access |
| **Authorization** | RBAC Policy Engine (Postgres) | Privilege Escalation |
| **Integrity** | Tool Registry & Policy Validation | Configuration Drift |
| **Availability** | Redis Rate Limiting & Locking | DoS / Race Conditions |
| **Traceability** | Structured Audit Logs | Non-Repudiation |
| **Safety** | Replay Hash Verification | Replay Attacks |

**Note**: This system does not sanitize the *content* of the tool input (e.g. SQL Injection inside a valid SQL tool call), but it strictly controls *which* tool and *who* can call it.
