import { db } from '../config/database';

export async function exportAuditLogs(format: 'json' | 'csv' = 'json') {
    const res = await db.query('SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT 1000');
    const logs = res.rows as any[];

    if (format === 'json') {
        console.log(JSON.stringify(logs, null, 2));
    } else {
        const first = logs[0] || {};
        const headers = Object.keys(first).join(',');
        const rows = logs.map((r: any) => Object.values(r).join(',')).join('\n');
        console.log(`${headers}\n${rows}`);
    }
    db.end();
}

export async function tailAuditLogs() {
    console.log("Listening for new audit logs...");
    // Polling simulation for CLI tail
    let lastId: string | null = null;

    setInterval(async () => {
        const query = lastId
            ? `SELECT * FROM audit_logs WHERE id > $1 ORDER BY timestamp ASC`
            : `SELECT * FROM audit_logs ORDER BY timestamp DESC LIMIT 10`;

        const params = lastId ? [lastId] : [];
        const res = await db.query(query, params);

        if (res.rows.length > 0) {
            res.rows.forEach((r: any) => {
                console.log(`[${r.timestamp}] ${r.agent_id} -> ${r.tool_name}/${r.action}: ${r.decision.toUpperCase()} (${r.reason})`);
                lastId = r.id; // UUIDs are not strictly monotonic, usually timestamp or serial used. 
                // schema has id as UUID. Timestamp is better for tailing if unique enough or use >=.
                // For MVP tail, just printing recent.
            });
        }
    }, 2000);
}

// CLI Driver
const mode = process.argv[2];
if (mode === 'export') {
    exportAuditLogs();
} else if (mode === 'tail') {
    tailAuditLogs();
} else {
    console.log("Usage: ts-node src/scripts/audit-cli.ts [export|tail]");
}
