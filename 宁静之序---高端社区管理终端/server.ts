import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import { fileURLToPath } from 'url';
import http from 'http';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3001;
  const JAVA_BACKEND = 'http://localhost:3000';

  app.use(express.json());

  // --- PROXY API REQUESTS TO JAVA BACKEND ---
  app.use('/api', (req, res) => {
    const url = `${JAVA_BACKEND}${req.originalUrl}`;
    console.log(`[Proxy] ${req.method} ${url}`);

    const proxyReq = http.request(url, {
      method: req.method,
      headers: {
        'Content-Type': 'application/json',
        'Origin': `http://localhost:${PORT}`
      }
    }, (proxyRes) => {
      let data = '';
      proxyRes.on('data', chunk => data += chunk);
      proxyRes.on('end', () => {
        try {
          // 尝试解析 JSON，如果失败则返回原始数据
          const parsed = data ? JSON.parse(data) : {};
          res.status(proxyRes.statusCode || 200).json(parsed);
        } catch (e) {
          // 如果不是 JSON，直接返回文本
          res.status(proxyRes.statusCode || 200).send(data);
        }
      });
    });

    proxyReq.on('error', (err) => {
      console.error('[Proxy Error]', err.message);
      res.status(503).json({ message: '后端服务不可用: ' + err.message });
    });

    if (req.body && Object.keys(req.body).length > 0) {
      proxyReq.write(JSON.stringify(req.body));
    }
    proxyReq.end();
  });

  // --- VITE MIDDLEWARE ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Backend Ready] Node server running at http://localhost:${PORT}`);
    console.log(`[API Proxy] Forwarding /api/* to Java backend at ${JAVA_BACKEND}`);
  });
}

startServer();
