import express from "express";

const router = express.Router();

router.post(
    "/accounts/:accountId/statements",
    express.text({ type: "text/csv" }),
    (req, res) => {
        res.json({
            accountId: req.params.accountId,
            requiredCsv: req.body
        });
    }
);

export default router;