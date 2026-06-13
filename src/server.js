import { createApp } from "./app.js";
import { config } from "./config.js";
import { initDb } from "./db/database.js";

await initDb();

const app = createApp();

app.listen(config.port, () => {
  console.log(`CertExtractAI Node backend listening on http://localhost:${config.port}`);
});

