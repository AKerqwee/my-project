import http from 'node:http';
import { handleRequest } from './modules/router.js';
import { attachRequestLogger } from './modules/logger.js';

const PORT = process.env.PORT || 3000;

const server = http.createServer(async (req, res) => {
  attachRequestLogger(req, res);

  try {
    await handleRequest(req, res);
  } catch (err) {
    console.error('[Server Error]', err);

    if (!res.headersSent) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ error: 'Internal Server Error' }));
    }
  }
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});