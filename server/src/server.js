import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import https from 'https';
import { createApp } from './app.js';
import { connectDatabase } from './config/database.js';
import config from './config/index.js';

const ensureUploadDirs = () => {
  const base = path.resolve(config.upload.dir);
  for (const sub of ['', 'submissions', 'signatures', 'temp']) {
    fs.mkdirSync(path.join(base, sub), { recursive: true });
  }
};

const startServer = async () => {
  try {
    await connectDatabase();
    ensureUploadDirs();

    const app = createApp();
    const PORT = config.port;

    if (config.ssl?.keyPath && config.ssl?.certPath) {
      const options = {
        key: fs.readFileSync(config.ssl.keyPath),
        cert: fs.readFileSync(config.ssl.certPath),
      };
      https.createServer(options, app).listen(PORT, () => {
        console.log(`[Server] HTTPS running on port ${PORT} (${config.nodeEnv})`);
        console.log(`[Server] API: https://localhost:${PORT}/api/v1`);
      });
      return;
    }

    app.listen(PORT, () => {
      console.log(`[Server] Running on port ${PORT} (${config.nodeEnv})`);
      console.log(`[Server] API: http://localhost:${PORT}/api/v1`);
    });
  } catch (error) {
    console.error('[Server] Failed to start:', error.message);
    process.exit(1);
  }
};

startServer();
