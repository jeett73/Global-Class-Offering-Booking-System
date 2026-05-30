import { createApp } from "./app";
import { config } from "./config";
import { pool } from "./db";

const app = createApp();

const server = app.listen(config.port, () => {
  console.log(`Class booking API listening on port ${config.port}`);
});

function shutdown() {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
