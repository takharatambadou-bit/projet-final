import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { createProxyMiddleware } from 'http-proxy-middleware';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 8080;

// URL du backend injectée via ConfigMap (résolution DNS interne du Service K8s)
// ex: http://backend-service:3001
const BACKEND_URL = process.env.BACKEND_URL || 'http://backend-service:3001';

// Health check dédié au frontend, utilisé par les probes Kubernetes
app.get('/healthz', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Toute requête /api/* est transmise au backend via son Service Kubernetes
// (jamais d'appel direct à une IP de pod).
app.use(
  '/api',
  createProxyMiddleware({
    target: BACKEND_URL,
    changeOrigin: true,
    pathRewrite: { '^/api': '/api' }
  })
);

// Fichiers statiques générés par "vite build"
app.use(express.static(path.join(__dirname, 'dist')));

// Fallback SPA
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'dist', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Frontend server listening on port ${PORT}, proxying /api -> ${BACKEND_URL}`);
});
