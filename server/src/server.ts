/* Initialize Express and register routes */
import express from "express";
import importsRouter from "./imports.ts";
import { pool } from "./db.ts";
import receiptsRouter from "./receipts.ts";
import reconciliationRouter from "./reconciliation.ts";

const app = express();

app.use(express.json());

app.use("/api/imports", importsRouter);
app.use("/api/receipts", receiptsRouter);
app.use("/api/reconciliation", reconciliationRouter);

const port = Number(process.env.PORT ?? 3000);

app.get("/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.get("/api/accounts", async (_req, res, next) => {
  try {
    const result = await pool.query(
      "SELECT id, label FROM card_account ORDER BY label, id"
    );
    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

app.get("/api/categories", async (_req, res, next) => {
  try {
    const result = await pool.query("SELECT id, name FROM category ORDER BY name");

    res.json(result.rows);
  } catch (error) {
    next(error);
  }
});

app.listen(port, () => {
  console.log(`Receipt Reconciler listening on port ${port}`);
});