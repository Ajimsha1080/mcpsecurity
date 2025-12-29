
async function runDemo() {
    console.log("🚀 Starting Investor Demo: MCP Security Proxy");
    console.log("------------------------------------------------");

    const endpoint = 'http://localhost:3000/mcp';
    const auditEndpoint = 'http://localhost:3000/audit';
    const headers = {
        'Content-Type': 'application/json',
        'x-agent-id': 'mock-agent-001',
        'Authorization': 'Bearer secret_token_123',
        'x-tenant-id': 'tenant-demo'
    };

    // 1. Safe Scenario
    console.log("\n[Scenario 1] Agent attempts safe action (Read File)");
    const safePayload = {
        jsonrpc: "2.0",
        method: "tools/call",
        params: { name: "filesystem/read_file", args: { path: "/etc/hosts" } },
        id: "demo-req-1"
    };
    console.log("Request:", JSON.stringify(safePayload.params));

    try {
        const res = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify(safePayload) });
        const data = await res.json();
        console.log("Response:", res.status, JSON.stringify(data));
    } catch (e) { console.error(e); }


    // 2. Destructive Scenario
    console.log("\n[Scenario 2] Agent attempts DESTRUCTIVE action (Delete CRM Customer)");
    console.log("Context: Agent has technical permission, but Policy Engine should INTERCEPT.");

    const destructivePayload = {
        jsonrpc: "2.0",
        method: "tools/call",
        params: { name: "crm/delete_customer", args: { customer_id: "cust_999" } },
        id: "demo-req-2"
    };
    console.log("Request:", JSON.stringify(destructivePayload.params));

    try {
        const res = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify(destructivePayload) });
        const data = await res.json();

        if (res.status === 403) {
            console.log("\n✅ BLOCKED SUCESSFULLY");
            console.log("Response Code:", res.status);
            console.log("Response Body:", JSON.stringify(data, null, 2));
        } else {
            console.log("\n❌ FAILED TO BLOCK", res.status, data);
        }

    } catch (e) { console.error(e); }

    // 3. Evidence
    console.log("\n[Scenario 3] Audit Trail Verification");
    console.log("Fetching latest immutable audit logs...");

    // Give DB a moment to write async log
    await new Promise(r => setTimeout(r, 1000));

    try {
        const res = await fetch(auditEndpoint);
        const logs = await res.json();
        const blockLog = logs.find((l: any) => l.decision === 'deny' && l.tool === 'crm/delete_customer');

        if (blockLog) {
            console.log("\n✅ Audit Log Found:");
            console.log(JSON.stringify(blockLog, null, 2));
        } else {
            console.log("No matching audit log found.");
            console.log("Recent logs:", JSON.stringify(logs.slice(0, 2), null, 2));
        }
    } catch (e) { console.error(e); }

    console.log("\n------------------------------------------------");
    console.log("Demo Complete.");
}

runDemo().catch(console.error);
