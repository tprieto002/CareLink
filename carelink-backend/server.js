import https from "https";
import fs from "fs";
import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import registerRouter from "./routes/register.js";
import usersRouter from "./routes/users.js";
import pushRouter from "./routes/push.js";
import metricasRouter from "./routes/metricas.js";
import { iniciarDBMetricMonitor } from "./services/dbMetricMonitor.js";

dotenv.config();

const app = express();

app.use(cors({
  origin: "https://localhost:5173",
  credentials: true,
}));

app.use(express.json());

app.use("/register", registerRouter);
app.use("/users", usersRouter);
app.use("/push", pushRouter);
app.use("/metricas", metricasRouter);

app.get("/health", (_req, res) => res.json({ status: "ok" }));

const PORT = process.env.PORT || 3000;

const options = {
  key: fs.readFileSync("./localhost+2-key.pem"),
  cert: fs.readFileSync("./localhost+2.pem"),
};

https.createServer(options, app).listen(PORT)
  .on("listening", async () => {
    console.log(`✅ Backend corriendo en https://localhost:${PORT}`);
    await iniciarDBMetricMonitor(15000);
  })
  .on("error", (err) => {
    console.error("Error al iniciar el servidor HTTPS:", err);
  });