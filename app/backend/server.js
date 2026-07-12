const express = require('express');

const app = express();
const PORT = process.env.PORT || 3001;
const APP_ENV = process.env.APP_ENV || 'production';
// Exemple de donnée sensible injectée via un Secret Kubernetes (jamais en dur dans l'image)
const API_TOKEN = process.env.API_TOKEN || null;

app.use(express.json());

// Endpoint fonctionnel : renvoie une liste d'items en JSON
app.get('/api/items', (req, res) => {
  res.json({
    items: [
      { id: 1, name: 'Kubernetes' },
      { id: 2, name: 'Docker' },
      { id: 3, name: 'Node.js' },
      { id: 4, name: 'React' }
    ],
    env: APP_ENV
  });
});

// Endpoint de bienvenue
app.get('/api/hello', (req, res) => {
  res.json({ message: 'Hello from the backend API!' });
});

// Endpoint de health check utilisé par les probes Kubernetes
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.listen(PORT, () => {
  console.log(`Backend API listening on port ${PORT} (env=${APP_ENV})`);
  console.log(`API_TOKEN loaded from Secret: ${API_TOKEN ? 'yes' : 'no'}`);
});
