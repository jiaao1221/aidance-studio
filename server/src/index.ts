import express from 'express';
import http from 'http';
import { WebSocketServer } from 'ws';
import path from 'path';
import { config } from './config.js';
import { handleWsConnection } from './ws-handler.js';

const app = express();

// CORS for development
app.use((_req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Headers', '*');
  next();
});

// Serve sandbox preview files
app.use('/preview', express.static(config.sandboxDir));

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', model: config.claudeModel });
});

const server = http.createServer(app);

// WebSocket server
const wss = new WebSocketServer({ server, path: '/ws' });
wss.on('connection', handleWsConnection);

server.listen(config.port, () => {
  console.log(`[Server] 后端服务已启动: http://localhost:${config.port}`);
  console.log(`[Server] WebSocket: ws://localhost:${config.port}/ws`);
  console.log(`[Server] 预览服务: http://localhost:${config.port}/preview/`);
  console.log(`[Server] 模型: ${config.claudeModel}`);
  console.log(`[Server] API Base: ${config.anthropicBaseUrl || 'https://api.anthropic.com'}`);
});
