import cors from "cors";
import express from "express";
import { errorHandler } from "./middlewares/error-handler.js";
import { routes } from "./routes/index.js";

const app = express();

app.use(
  cors({
    origin: "http://localhost:5173",
  })
);
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

app.use("/api", routes);

app.use(errorHandler);

export { app };
