import express from "express";

const PORT = Number(process.env.PORT ?? 4000);

const app = express();

app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
