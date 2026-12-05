import { pool } from "./db/pool.js";
import { createApp } from "./app.js";
import { env } from "./config/env.js";

const app = createApp();

const server = app.listen(env.API_PORT, env.API_HOST, () => {
  console.log(`listening on http://${env.API_HOST}/${env.API_PORT}`)
})

let isShuttingDown = false;

function shutdown(signal: string) {
  if (isShuttingDown) return;
  isShuttingDown = true;

  console.log(`${signal} received. shutting down...`);

  server.close(async () => {
    await pool.end();
    process.exit(0);
  })
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));


console.log(process.env.VITE_API_URL);
