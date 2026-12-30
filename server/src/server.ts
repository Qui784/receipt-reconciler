import express from "express";
import importsRouter from "./imports.ts";

const app = express();
app.use("/api/imports", importsRouter);
const port = Number(process.env.PORT ?? 3000);

app.get("/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.listen(port, () => {
  console.log(`Receipt Reconciler listening on port ${port}`);
});