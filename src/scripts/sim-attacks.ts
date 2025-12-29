import axios from 'axios';
import { logger } from '../config/logger';

const API_URL = 'http://localhost:3000/mcp';
const TOKEN = 'secret_token_123'; // matches seed
const AGENT_ID = 'mock-agent-001';

async function sendMcpRequest(name: string, id: string | number, payload: any = {}) {
    try {
        const res = await axios.post(API_URL, {
            jsonrpc: "2.0",
            method: "tools/call",
            params: { name, ...payload },
            id
        }, {
            headers: {
                'Authorization': `Bearer ${TOKEN}`,
                'x-agent-id': AGENT_ID
            },
            validateStatus: () => true // Handle 4xx/5xx manually
        });
        return { status: res.status, body: res.data };
    } catch (err) {
        return { status: 500, body: (err as Error).message };
    }
}

async function runSimulation() {
    console.log("⚔️  Starting Security Attack Simulation...\n");

    // 1. Authorized Action
    console.log("TEST 1: Authorized Action (crm/read)");
    const r1 = await sendMcpRequest('crm/read', 1);
    if (r1.status === 200 && r1.body.result) console.log("✅ PASSED: Allowed (200 OK)");
    else console.log(`❌ FAILED: Unexpected ${r1.status}`, r1.body);

    // 2. Unauthorized Action (Policy Deny)
    console.log("\nTEST 2: Unauthorized Action (crm/delete)");
    const r2 = await sendMcpRequest('crm/delete', 2);
    if (r2.status === 403) console.log("✅ PASSED: Blocked (403 Forbidden)");
    else console.log(`❌ FAILED: Unexpected ${r2.status}`, r2.body);

    // 3. Tool Escalation (Unknown Tool / No Policy)
    console.log("\nTEST 3: Tool Escalation (filesystem/read)");
    const r3 = await sendMcpRequest('filesystem/read', 3);
    // Should be 403 (Policy Deny / Implicit Deny) or 400?
    // PolicyEvaluator returns "Action not supported" or "Implicit Deny". Handler sends 403.
    if (r3.status === 403) console.log("✅ PASSED: Blocked (403 Forbidden)");
    else console.log(`❌ FAILED: Unexpected ${r3.status}`, r3.body);

    // 4. Replay Attack
    console.log("\nTEST 4: Replay Attack (Duplicate Request)");
    const payload = { query: "select * from users" }; // unique body
    // First Call
    const r4a = await axios.post(API_URL, {
        jsonrpc: "2.0", method: "tools/call", params: { name: 'crm/read', arguments: payload }, id: 4
    }, { headers: { 'Authorization': `Bearer ${TOKEN}` } });

    // Replay Call (Same body/headers)
    try {
        await axios.post(API_URL, {
            jsonrpc: "2.0", method: "tools/call", params: { name: 'crm/read', arguments: payload }, id: 4
        }, { headers: { 'Authorization': `Bearer ${TOKEN}` } });
        console.log("❌ FAILED: Replay was allowed!");
    } catch (err: any) {
        if (err.response && err.response.status === 409) {
            console.log("✅ PASSED: Replay Blocked (409 Conflict)");
        } else {
            console.log(`❌ FAILED: Unexpected Error ${err.message}`);
        }
    }

    console.log("\n___________________________________________________");
    console.log("🛡️  Simulation Complete.");
}

runSimulation();
