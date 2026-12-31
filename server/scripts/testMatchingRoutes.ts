// Run from server/ with DATABASE_URL configured. Only session-local tables are used.
import assert from "node:assert/strict";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import express from "express";
import { pool } from "../src/db.ts";
import imports from "../src/imports.ts";
import receipts from "../src/receipts.ts";
import { saveMatches } from "../src/services/transactionMatcher.ts";

// Every request must use this same PostgreSQL session. Never fall back to public.
pool.options.max = 1;
pool.options.options = "-c search_path=pg_temp";
const app = express();
app.use(express.json());
app.use("/api/receipts", receipts);
app.use("/api/imports", imports);
const onError: express.ErrorRequestHandler = (err, _req, res, _next) => {
    res.status(500).json({ code: err.code });
};
app.use(onError);

const server = app.listen(0, "127.0.0.1");
try {
    await once(server, "listening");
    const address = server.address();
    assert(address && typeof address !== "string");
    const base = `http://127.0.0.1:${address.port}/api/`;
    const schema = await readFile(
        new URL("../db/receipt-reconciler-schema.sql", import.meta.url), "utf8"
    );
    const start = schema.indexOf("CREATE TABLE realtor");
    const end = schema.indexOf("END;\n$schema$");
    assert(start >= 0 && end > start, "Check the schema fixture boundaries.");
    const ddl = schema.slice(start, end).replaceAll("CREATE TABLE", "CREATE TEMP TABLE");
    assert.equal((await pool.query("SHOW search_path")).rows[0].search_path, "pg_temp");
    await pool.query(ddl);
    await pool.query(`
        INSERT INTO realtor(name) VALUES ('Demo');
        INSERT INTO card_account(realtor_id, label) VALUES (1, 'Visa'), (1, 'MC');
    `);

    async function post(path: string, body: string, expected = 201) {
        const response = await fetch(base + path, {
            method: "POST",
            headers: { "Content-Type": path === "receipts" ? "application/json" : "text/csv" },
            body
        });
        const data = await response.json();
        assert.equal(response.status, expected, JSON.stringify(data));
        if (expected === 500) assert.equal(data.code, "23514");
        return data.matched;
    }

    function receipt(vendor: string, amount = "10.00", card: number | null = 1, status = 201) {
        return post("receipts", JSON.stringify({
            vendor, amount, card_account_id: card, issued_on: "2026-11-02"
        }), status);
    }

    function statement(rows: string, card = 1, status = 201) {
        return post(`imports/accounts/${card}/statements`,
            "posted_on,description,amount\n" + rows + "\n", status);
    }

    const first = "2026-11-05,OAK,10.00\n2026-11-02,Fern,-12.00";
    assert.equal(await receipt("Oak"), false);
    assert.equal(await statement(first), 1);
    assert.equal(await receipt("Fern", "-12.00"), true);
    await statement(first, 1, 409);
    console.log("PASS: both entry orders, three-day delay, refund and duplicate import");

    assert.equal(await statement("2026-11-06,Late,10.00\n2026-11-02,Park,10.00"), 0);
    assert.equal(await receipt("Late"), false);
    assert.equal(await statement("2026-11-02,Park,10.00", 2), 0);
    assert.equal(await receipt("Park", "10.00", null), false);
    await receipt("Dup");
    await receipt("Dup");
    assert.equal(await statement("2026-11-02,Dup,10.00"), 0);
    assert.equal(await statement("2026-11-02,Same,10.00"), 0);
    assert.equal(await receipt("Same", "10.00", 2), false);
    assert.equal(await receipt("Same"), true);
    console.log("PASS: four-day exclusion, ambiguous cards, duplicate candidates and exact match");

    await pool.query("UPDATE receipt_match SET source='manual', confidence_pct=NULL WHERE receipt_id=1");
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        assert.equal(await saveMatches(client, { receiptId: 1 }), 0);
        assert.equal(await saveMatches(client, { batchId: 1 }), 0);
    } finally {
        await client.query("ROLLBACK");
        client.release();
    }
    const totals = await pool.query(`
        SELECT count(*) AS total, count(*) FILTER (WHERE source='manual') AS manual
        FROM receipt_match WHERE ended_at IS NULL
    `);
    assert.deepEqual(totals.rows[0], { total: "3", manual: "1" });
    console.log("PASS: repeat run and manual match preservation");

    // Force the next match inserts to fail, then verify the parent writes rolled back.
    await statement("2026-11-02,Fail,10.00");
    await receipt("Other");
    await pool.query("ALTER TABLE receipt_match ADD CHECK (false) NOT VALID");
    await receipt("Fail", "10.00", 1, 500);
    await statement("2026-11-02,Other,10.00", 1, 500);
    assert.equal((await pool.query("SELECT id FROM receipt WHERE vendor='Fail'")).rowCount, 0);
    assert.equal((await pool.query("SELECT id FROM card_transaction WHERE description='Other'")).rowCount, 0);
    console.log("PASS: both routes roll back on match failure");
} finally {
    server.close();
    await pool.end();
}
