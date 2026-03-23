import express from 'express';
import http from 'http';
import { WebSocketServer } from 'ws';
import path from 'path';
import { config } from './config.js';
import { handleWsConnection } from './ws-handler.js';
import { handleHttpInvoke } from './http-handler.js';
import { handleGenerate } from './generate-handler.js';

const app = express();

// CORS for development
app.use((_req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  if (_req.method === 'OPTIONS') { res.sendStatus(204); return; }
  next();
});

// JSON body parser
app.use(express.json());

// Serve sandbox preview files
app.use('/preview', express.static(config.sandboxDir));

// Serve frontend dist (no cache for HTML to avoid stale JS)
const distDir = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../../dist');
app.use(express.static(distDir, {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.html')) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    }
  },
}));

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', model: config.claudeModel });
});

// SSE-based agent invoke (fallback when WebSocket is blocked)
app.post('/api/invoke', handleHttpInvoke);

// One-shot generate: calls CLI stickman-game skill, streams phased output
app.post('/api/generate', handleGenerate);

// SPA fallback
app.get('*', (_req, res) => {
  res.sendFile(path.join(distDir, 'index.html'));
});

const server = http.createServer(app);

// WebSocket server
const wss = new WebSocketServer({ server, path: '/ws' });
wss.on('connection', handleWsConnection);

server.listen(config.port, '0.0.0.0', () => {
  console.log(`[Server] 后端服务已启动: http://localhost:${config.port}`);
  console.log(`[Server] WebSocket: ws://localhost:${config.port}/ws`);
  console.log(`[Server] 预览服务: http://localhost:${config.port}/preview/`);
  console.log(`[Server] 模型: ${config.claudeModel}`);
  console.log(`[Server] API Base: ${config.anthropicBaseUrl || 'https://api.anthropic.com'}`);
});

// Also listen on 5173 for production when main port is not 5173
if (config.port !== 5173) {
  try {
    const server2 = http.createServer(app);
    const wss2 = new WebSocketServer({ noServer: true });
    wss2.on('connection', handleWsConnection);
    server2.on('upgrade', (req, socket, head) => {
      if (req.url === '/ws') {
        wss2.handleUpgrade(req, socket, head, (ws) => wss2.emit('connection', ws, req));
      }
    });
    server2.on('error', (err: NodeJS.ErrnoException) => {
      if (err.code === 'EADDRINUSE') {
        console.log(`[Server] 5173 端口已被占用（开发模式），跳过`);
      } else {
        console.error(`[Server] 5173 端口监听失败:`, err.message);
      }
    });
    server2.listen(5173, '0.0.0.0', () => {
      console.log(`[Server] 同时监听 5173 端口`);
    });
  } catch {
    console.log(`[Server] 5173 备用端口启动失败，跳过`);
  }
}
