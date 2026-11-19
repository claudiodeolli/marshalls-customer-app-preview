// Echo Lab local server. No npm dependencies: `node server.mjs`.
//
// The server exists for two reasons:
//   1. serve the static app;
//   2. fetch YouTube captions server-side (the browser cannot do it reliably
//      because of YouTube's BotGuard / timedtext restrictions).

import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';

import { createDiskCache } from './src/server/cache.mjs';
import {
  TranscriptError,
  extractVideoId,
  loadTranscript,
} from './src/server/youtube.mjs';
import { aiConfig, aiStatus, coachRoleplay, suggestContent } from './src/server/ai.mjs';
import { resolveConfig, resolveSuggestions } from './src/server/resolve.mjs';
import { defineConfig, fetchDefinition } from './src/server/define.mjs';
import { synthesizeSpeech, ttsConfig, warmTts } from './src/server/tts.mjs';
import { sanitizeCoachInput } from './src/shared/roleplay.mjs';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC_DIR = path.join(ROOT, 'public');
const SHARED_DIR = path.join(ROOT, 'src', 'shared');
const CACHE_DIR = path.join(ROOT, '.cache');
const cache = createDiskCache(CACHE_DIR);

const MIME = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
  ['.png', 'image/png'],
  ['.ico', 'image/x-icon'],
  ['.woff2', 'font/woff2'],
  ['.txt', 'text/plain; charset=utf-8'],
]);

function parseArgs(argv) {
  const args = { port: Number(process.env.PORT) || 4317, open: false };
  for (let index = 0; index < argv.length; index += 1) {
    const value = argv[index];
    if (value === '--open') args.open = true;
    else if (value === '--no-open') args.open = false;
    else if (value === '--port' && argv[index + 1]) {
      args.port = Number(argv[index + 1]);
      index += 1;
    }
  }
  if (!Number.isInteger(args.port) || args.port < 1 || args.port > 65535) {
    args.port = 4317;
  }
  return args;
}

function isInside(parent, target) {
  const relative = path.relative(parent, target);
  return Boolean(relative) && !relative.startsWith('..') && !path.isAbsolute(relative);
}

async function sendFile(res, filePath, method) {
  let stat;
  try {
    stat = await fs.stat(filePath);
  } catch {
    return false;
  }
  if (!stat.isFile()) return false;
  const extension = path.extname(filePath).toLowerCase();
  const type = MIME.get(extension) || 'application/octet-stream';
  res.writeHead(200, {
    'content-type': type,
    'content-length': stat.size,
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
  if (method === 'HEAD') {
    res.end();
    return true;
  }
  const data = await fs.readFile(filePath);
  res.end(data);
  return true;
}

async function serveStatic(req, res, pathname) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Pedido inválido.');
    return;
  }
  if (decoded.includes('\0')) {
    res.writeHead(400);
    res.end('Pedido inválido.');
    return;
  }

  let baseDir;
  let relative;
  if (decoded === '/') {
    baseDir = PUBLIC_DIR;
    relative = 'index.html';
  } else if (decoded.startsWith('/shared/')) {
    baseDir = SHARED_DIR;
    relative = decoded.slice('/shared/'.length);
  } else {
    baseDir = PUBLIC_DIR;
    relative = decoded.replace(/^\/+/, '');
  }
  const target = path.resolve(baseDir, relative);
  if (!isInside(baseDir, target) && target !== path.join(PUBLIC_DIR, 'index.html')) {
    res.writeHead(403, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Acesso negado.');
    return;
  }
  const served = await sendFile(res, target, req.method);
  if (!served) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Não encontrado.');
  }
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': Buffer.byteLength(body),
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
  res.end(body);
}

const inFlight = new Map();

const coachBuckets = new Map();

function coachRateLimited(ip, limit = 20, windowMs = 60_000) {
  const now = Date.now();
  const key = String(ip || 'local');
  const current = coachBuckets.get(key);
  if (!current || now > current.resetAt) {
    coachBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  current.count += 1;
  if (coachBuckets.size > 500) {
    for (const [bucketKey, bucket] of coachBuckets) {
      if (now > bucket.resetAt) coachBuckets.delete(bucketKey);
    }
  }
  return current.count > limit;
}

function readJsonBody(req, limit = 8_192) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    let tooLarge = false;
    req.on('data', (chunk) => {
      if (tooLarge) return;
      size += chunk.length;
      if (size > limit) {
        tooLarge = true;
        chunks.length = 0;
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (tooLarge) {
        reject(Object.assign(new Error('too-large'), { code: 'too-large' }));
        return;
      }
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error('bad-json'), { code: 'bad-json' }));
      }
    });
    req.on('error', reject);
  });
}

async function handleRecommend(req, res) {
  const config = aiConfig();
  if (!config.enabled) {
    sendJson(res, 200, { ok: false, code: 'no-key' });
    return;
  }
  const ip = req.socket?.remoteAddress || 'local';
  if (coachRateLimited(ip, 10)) {
    sendJson(res, 429, { ok: false, code: 'rate-limited' });
    return;
  }
  let body;
  try {
    body = await readJsonBody(req);
  } catch (error) {
    sendJson(res, error?.code === 'too-large' ? 413 : 400, {
      ok: false,
      code: error?.code === 'too-large' ? 'too-large' : 'invalid-body',
    });
    return;
  }
  const result = await suggestContent(body?.profile, config);
  if (result.ok) {
    const items = await resolveSuggestions(result.items, resolveConfig());
    sendJson(res, 200, {
      ok: true,
      summary: result.summary,
      items,
      model: result.model,
      cached: Boolean(result.cached),
      resolved: items.filter((item) => item.resolved).length,
    });
    return;
  }
  const status =
    result.code === 'rate-limited'
      ? 429
      : result.code === 'timeout'
        ? 504
        : result.code === 'invalid-profile'
          ? 400
          : 502;
  sendJson(res, status, { ok: false, code: result.code });
}

async function handleDefine(req, res, url) {
  const ip = req.socket?.remoteAddress || 'local';
  if (coachRateLimited(ip, 60)) {
    sendJson(res, 429, { ok: false, code: 'rate-limited' });
    return;
  }
  const word = String(url.searchParams.get('word') || '').trim();
  if (!word) {
    sendJson(res, 400, { ok: false, code: 'invalid-word' });
    return;
  }
  const entry = await fetchDefinition(word, defineConfig());
  sendJson(res, 200, { ok: true, found: Boolean(entry), entry });
}

async function handleTts(req, res) {
  const ip = req.socket?.remoteAddress || 'local';
  if (coachRateLimited(ip, 60)) {
    sendJson(res, 429, { ok: false, code: 'rate-limited' });
    return;
  }
  let body;
  try {
    body = await readJsonBody(req);
  } catch (error) {
    sendJson(res, error?.code === 'too-large' ? 413 : 400, {
      ok: false,
      code: error?.code === 'too-large' ? 'too-large' : 'invalid-body',
    });
    return;
  }
  const text = String(body?.text ?? '').trim().slice(0, 420);
  if (!text) {
    sendJson(res, 400, { ok: false, code: 'invalid-text' });
    return;
  }
  let entry;
  try {
    entry = await synthesizeSpeech(text, {
      voice: body?.voice,
      speed: body?.speed,
      prefetch: Boolean(body?.prefetch),
    });
  } catch (error) {
    console.error('[tts]', error?.message || error);
    sendJson(res, 503, { ok: false, code: 'tts-unavailable' });
    return;
  }
  if (!entry?.file) {
    sendJson(res, 503, { ok: false, code: 'tts-unavailable' });
    return;
  }
  const data = await fs.readFile(entry.file);
  res.writeHead(200, {
    'content-type': 'audio/wav',
    'content-length': data.length,
    'cache-control': 'public, max-age=604800',
    'x-tts-cached': entry.cached ? '1' : '0',
    'x-content-type-options': 'nosniff',
  });
  res.end(data);
}

async function handleResolve(req, res) {
  const ip = req.socket?.remoteAddress || 'local';
  if (coachRateLimited(ip, 20)) {
    sendJson(res, 429, { ok: false, code: 'rate-limited' });
    return;
  }
  let body;
  try {
    body = await readJsonBody(req);
  } catch (error) {
    sendJson(res, error?.code === 'too-large' ? 413 : 400, {
      ok: false,
      code: error?.code === 'too-large' ? 'too-large' : 'invalid-body',
    });
    return;
  }
  const clean = (value, max) => String(value ?? '').trim().slice(0, max);
  const items = (Array.isArray(body?.items) ? body.items : [])
    .slice(0, 6)
    .map((item) => ({
      kind: item?.kind === 'video' ? 'video' : 'article',
      title: clean(item?.title, 90),
      query: clean(item?.query, 140),
      source: clean(item?.source, 60),
      reason: clean(item?.reason, 200),
    }))
    .filter((item) => item.title && item.query);
  if (!items.length) {
    sendJson(res, 400, { ok: false, code: 'invalid-items' });
    return;
  }
  const resolved = await resolveSuggestions(items, resolveConfig());
  sendJson(res, 200, {
    ok: true,
    items: resolved,
    resolved: resolved.filter((item) => item.resolved).length,
  });
}

async function handleCoach(req, res) {
  const config = aiConfig();
  if (!config.enabled) {
    sendJson(res, 200, { ok: false, code: 'no-key' });
    return;
  }
  const ip = req.socket?.remoteAddress || 'local';
  if (coachRateLimited(ip)) {
    sendJson(res, 429, { ok: false, code: 'rate-limited' });
    return;
  }
  let body;
  try {
    body = await readJsonBody(req);
  } catch (error) {
    sendJson(res, error?.code === 'too-large' ? 413 : 400, {
      ok: false,
      code: error?.code === 'too-large' ? 'too-large' : 'invalid-body',
    });
    return;
  }
  const input = sanitizeCoachInput(body);
  if (input.error) {
    sendJson(res, 400, { ok: false, code: input.error });
    return;
  }
  const result = await coachRoleplay(input, config);
  if (result.ok) {
    sendJson(res, 200, {
      ok: true,
      feedback: result.feedback,
      model: result.model,
      cached: Boolean(result.cached),
    });
    return;
  }
  const status =
    result.code === 'rate-limited'
      ? 429
      : result.code === 'timeout'
        ? 504
        : result.code === 'auth'
          ? 502
          : 502;
  sendJson(res, status, { ok: false, code: result.code });
}

async function handleTranscript(url, res) {
  const rawInput = url.searchParams.get('videoId') || url.searchParams.get('url') || '';
  const trackKey = url.searchParams.get('track') || null;
  const refresh = url.searchParams.get('refresh') === '1';
  const videoId = extractVideoId(rawInput);
  if (!videoId) {
    sendJson(res, 400, {
      error: {
        code: 'INVALID_URL',
        message: 'Informe um link ou ID de vídeo do YouTube válido.',
      },
    });
    return;
  }
  const key = `${videoId}:${trackKey || ''}:${refresh ? '1' : '0'}`;
  let promise = inFlight.get(key);
  if (!promise) {
    promise = loadTranscript(videoId, { trackKey, refresh, cache });
    inFlight.set(key, promise);
    const cleanup = () => inFlight.delete(key);
    promise.then(cleanup, cleanup);
  }
  try {
    const data = await promise;
    sendJson(res, 200, data);
  } catch (error) {
    const status = error instanceof TranscriptError ? error.status : 500;
    const code = error instanceof TranscriptError ? error.code : 'INTERNAL';
    if (!(error instanceof TranscriptError)) {
      console.error('[transcript]', error);
    } else {
      console.warn(`[transcript] ${code}: ${error.message}`);
    }
    sendJson(res, status, {
      error: {
        code,
        message:
          error instanceof TranscriptError
            ? error.message
            : 'Erro inesperado ao montar a transcrição.',
        details: error instanceof TranscriptError ? error.details : null,
      },
    });
  }
}

const server = http.createServer(async (req, res) => {
  const started = Date.now();
  res.on('finish', () => {
    console.log(`${req.method} ${req.url} ${res.statusCode} ${Date.now() - started}ms`);
  });
  try {
    const url = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
    if (
      url.pathname === '/api/coach' ||
      url.pathname === '/api/recommend' ||
      url.pathname === '/api/resolve' ||
      url.pathname === '/api/tts'
    ) {
      if (req.method !== 'POST') {
        sendJson(res, 405, {
          error: { code: 'METHOD_NOT_ALLOWED', message: 'Use POST para esta API.' },
        });
        return;
      }
      if (url.pathname === '/api/coach') await handleCoach(req, res);
      else if (url.pathname === '/api/recommend') await handleRecommend(req, res);
      else if (url.pathname === '/api/tts') await handleTts(req, res);
      else await handleResolve(req, res);
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      sendJson(res, 405, {
        error: { code: 'METHOD_NOT_ALLOWED', message: 'Método não permitido.' },
      });
      return;
    }
    if (url.pathname === '/api/health') {
      sendJson(res, 200, {
        ok: true,
        node: process.version,
        uptime: Math.round(process.uptime()),
      });
      return;
    }
    if (url.pathname === '/api/ai') {
      sendJson(res, 200, aiStatus());
      return;
    }
    if (url.pathname === '/api/define') {
      await handleDefine(req, res, url);
      return;
    }
    if (url.pathname === '/api/transcript') {
      await handleTranscript(url, res);
      return;
    }
    if (url.pathname.startsWith('/api/')) {
      sendJson(res, 404, {
        error: { code: 'NOT_FOUND', message: 'Rota de API desconhecida.' },
      });
      return;
    }
    await serveStatic(req, res, url.pathname);
  } catch (error) {
    console.error('[server]', error);
    if (!res.headersSent) {
      sendJson(res, 500, {
        error: { code: 'INTERNAL', message: 'Erro inesperado no servidor.' },
      });
    } else {
      res.end();
    }
  }
});

function openBrowser(url) {
  const command =
    process.platform === 'win32'
      ? ['cmd', ['/c', 'start', '', url]]
      : process.platform === 'darwin'
        ? ['open', [url]]
        : ['xdg-open', [url]];
  try {
    const child = spawn(command[0], command[1], {
      detached: true,
      stdio: 'ignore',
    });
    child.unref();
  } catch {
    // Opening a browser is a convenience, never a requirement.
  }
}

const args = parseArgs(process.argv.slice(2));
server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error(
      `A porta ${args.port} já está em uso. Rode com --port 4318 ou feche o outro processo.`,
    );
  } else {
    console.error('Falha ao iniciar o servidor:', error);
  }
  process.exitCode = 1;
});
server.listen(args.port, '127.0.0.1', () => {
  const url = `http://127.0.0.1:${args.port}`;
  console.log('');
  console.log('  Echo Lab  ·  ditado e shadowing com YouTube');
  console.log(`  ${url}`);
  console.log('  Ctrl+C para encerrar');
  console.log('');
  if (args.open) openBrowser(url);
  if (ttsConfig().enabled) {
    void warmTts(ttsConfig());
  }
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 1500).unref();
  });
}
