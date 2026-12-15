import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LOG_DIR = path.join(__dirname, '..', 'logs');
const LOG_FILE = path.join(LOG_DIR, 'requests.log');


export function attachRequestLogger(req, res) {
  const startTime = process.hrtime.bigint();

  res.on('finish', async () => {
    const endTime = process.hrtime.bigint();
    const durationMs = Number(endTime - startTime) / 1_000_000;
    const timestamp = new Date().toISOString();
    const logLine = `[${timestamp}] ${req.method} ${req.url} ${res.statusCode} ${durationMs.toFixed(2)}ms`;

    console.log(logLine);

    try {
      await mkdir(LOG_DIR, { recursive: true });
      await appendFile(LOG_FILE, `${logLine}\n`, 'utf-8');
    } catch (err) {
      console.error('[Logger Error] Failed to write request log:', err.message);
    }
  });
}