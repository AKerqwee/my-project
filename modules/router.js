import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import crypto from 'node:crypto';
import { getAll, getById, create } from './storage.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.join(__dirname, '..', 'public');

function sendJson(res, statusCode, payload, extraHeaders = {}) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    ...extraHeaders
  });
  res.end(JSON.stringify(payload, null, 2));
}

async function parseJsonBody(req) {
  let rawBody = '';
  for await (const chunk of req) {
    rawBody += chunk;
  }
  if (!rawBody.trim()) {
    throw new SyntaxError('Request body cannot be empty');
  }
  return JSON.parse(rawBody);
}

function validateMarginalia(data) {
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return 'Request body must be a JSON object';
  }
  if (typeof data.bookTitle !== 'string' || data.bookTitle.trim() === '') {
    return 'Field "bookTitle" is required and must be a non-empty string';
  }
  if (typeof data.author !== 'string' || data.author.trim() === '') {
    return 'Field "author" is required and must be a non-empty string';
  }
  if (typeof data.genre !== 'string' || data.genre.trim() === '') {
    return 'Field "genre" is required and must be a non-empty string';
  }
  if (typeof data.page !== 'number' || !Number.isInteger(data.page) || data.page <= 0) {
    return 'Field "page" is required and must be a positive integer';
  }
  if (typeof data.quote !== 'string' || data.quote.trim() === '') {
    return 'Field "quote" is required and must be a non-empty string';
  }
  if (typeof data.note !== 'string' || data.note.trim() === '') {
    return 'Field "note" is required and must be a non-empty string';
  }
  if (data.tags !== undefined && (!Array.isArray(data.tags) || !data.tags.every((t) => typeof t === 'string'))) {
    return 'Field "tags" must be an array of strings';
  }
  if (data.isFavorite !== undefined && typeof data.isFavorite !== 'boolean') {
    return 'Field "isFavorite" must be a boolean';
  }
  return null;
}

export async function handleRequest(req, res) {
  const parsedUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = parsedUrl.pathname;
  const method = req.method;


  if (pathname === '/' || pathname === '/style.css' || pathname === '/app.js') {
    if (method !== 'GET') {
      return sendJson(res, 405, { error: `Method ${method} not allowed for ${pathname}` }, { Allow: 'GET' });
    }

    const fileMap = {
      '/': { file: 'index.html', type: 'text/html; charset=utf-8' },
      '/style.css': { file: 'style.css', type: 'text/css; charset=utf-8' },
      '/app.js': { file: 'app.js', type: 'application/javascript; charset=utf-8' }
    };

    const target = fileMap[pathname];
    try {
      const content = await readFile(path.join(PUBLIC_DIR, target.file), 'utf-8');
      res.writeHead(200, { 'Content-Type': target.type });
      return res.end(content);
    } catch (err) {
      if (err.code === 'ENOENT') {
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        return res.end(`<h1>404 Not Found</h1><p>${target.file} has not been created yet.</p>`);
      }
      throw err;
    }
  }

  
  if (pathname === '/api/marginalia') {
    if (method === 'GET') {
      const records = await getAll();
      const genreFilter = parsedUrl.searchParams.get('genre');

      if (genreFilter !== null && genreFilter.trim() !== '') {
        const filtered = records.filter(
          (item) => item.genre.toLowerCase() === genreFilter.trim().toLowerCase()
        );
        return sendJson(res, 200, filtered);
      }

      return sendJson(res, 200, records);
    }

    if (method === 'POST') {
      let body;
      try {
        body = await parseJsonBody(req);
      } catch {
        return sendJson(res, 400, { error: 'Invalid JSON format in request body' });
      }

      const validationError = validateMarginalia(body);
      if (validationError) {
        return sendJson(res, 400, { error: validationError });
      }

      const newRecord = {
        id: `m-${crypto.randomUUID().slice(0, 8)}`,
        bookTitle: body.bookTitle.trim(),
        author: body.author.trim(),
        genre: body.genre.trim().toLowerCase(),
        page: body.page,
        quote: body.quote.trim(),
        note: body.note.trim(),
        tags: body.tags ? body.tags.map((t) => t.trim()) : [],
        isFavorite: Boolean(body.isFavorite),
        createdAt: new Date().toISOString()
      };

      const saved = await create(newRecord);
      return sendJson(res, 201, saved);
    }

    return sendJson(
      res,
      405,
      { error: `Method ${method} not allowed on /api/marginalia` },
      { Allow: 'GET, POST' }
    );
  }

  
  if (pathname.startsWith('/api/marginalia/')) {
    const id = decodeURIComponent(pathname.slice('/api/marginalia/'.length));

    if (!id || id.includes('/')) {
      return sendJson(res, 404, { error: `Route ${pathname} not found` });
    }

    if (method !== 'GET') {
      return sendJson(
        res,
        405,
        { error: `Method ${method} not allowed on /api/marginalia/${id}` },
        { Allow: 'GET' }
      );
    }

    const record = await getById(id);
    if (!record) {
      return sendJson(res, 404, { error: `Marginalia with id "${id}" not found` });
    }

    return sendJson(res, 200, record);
  }

  
  if (pathname.startsWith('/api')) {
    return sendJson(res, 404, { error: `API endpoint ${pathname} not found` });
  }

  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
  return res.end('<!DOCTYPE html><html><body><h1>404 - Page Not Found</h1></body></html>');
}