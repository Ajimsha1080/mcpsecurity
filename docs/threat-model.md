# Threat Model: MCP Security Gateway

## 1. System Overview
The MCP Security Gateway acts as a mandatory intermediary between untrusted AI agents and sensitive backend tools (Database, API, Filesystem). It enforces strict authorization, rate limiting, and immutable audit logging.

**Trust Assumption**: The AI Agent is **UNTRUSTED**. It may be hallucinating, compromised, or malicious (prompt injection).

## 2. Threat Assumptions
*   **AI Compromise / Hallucination**: The AI may request dangerous actions (e.g., `DROP TABLE`, `DELETE user`) that are valid MCP calls but violate business rules.
*   **Prompt Injection**: Malicious user input may override system instructions to force the AI to execute unauthorized tools.
*   **Replay Attacks**: An attacker may intercept a valid signed request and replay it to duplicate an action (e.g., double spend).
*   **DoS**: An agent may flood the system with requests to degrade service.
*   **Escalation**: An agent with valid credentials for "read" may attempt "write" or "admin" actions.

## 3. Mitigated Threats
| Threat | Mitigation | Mechanism |
| :--- | :--- | :--- |
| **Unauthorized Tool Use** | **Blocked** | Strict DB-backed Allow-List. No wildcards. |
| **Privilege Escalation** | **Blocked** | Policy Engine enforces (Agent, Tool, Action) via RBAC. |
| **Replay Attacks** | **Blocked** | Redis-backed Request Hash Deduplication (TTL window). |
| **Concurrency Abuse** | **Blocked** | Execution Lock (1 active request per agent). |
| **DoS/Flooding** | **Blocked** | Rate Limiting (Token Bucket via Redis). |
| **Audit evasion** | **Prevented** | Atomic Audit Logging. request fails if log fails. |
| **Configuration Drift** | **Prevented** | Startup Policy Validation (Server blocks startup if policies invalid). |

## 4. Threats Out of Scope
*   **Compromised Database/Redis**: If the infrastructure itself is compromised, the gateway cannot guarantee security.
*   **Collusion**: If a human operator manually approves a malicious request (if Human-in-loop is added later).
*   **Physical Access**: Direct server access.

## 5. Failure Behavior (Fail-Closed)
The system is designed to **FAIL CLOSED**.
*   If **PostgreSQL** is unreachable -> ALL requests are **DENIED**.
*   If **Redis** is unreachable -> ALL requests are **DENIED** (Cannot verify replay/rate limit).
*   If **Policy** is missing/ambiguous -> Request is **DENIED**.

## 6. Significance of Execution-Time Enforcement
Static analysis of prompts is insufficient because LLMs are non-deterministic. The Gateway enforces security at the **Execution Layer**, checking the *actual* RPC call (Tool + Params) against rigorous policies, rendering Prompt Injection ineffective for tool misuse.
