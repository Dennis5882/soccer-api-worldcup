// Local Express server used by the Electron app.
// api/*.js are Vercel-style (req, res) handlers, so they mount here without an adapter.
const express = require('express');
const path = require('path');

const connect = require('./api/connect');
const generate = require('./api/generate');
const analyze = require('./api/analyze');
const geo = require('./api/geo');

function createServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  // Serve only the app's own front-end files, not the whole project folder.
  app.use('/css', express.static(path.join(__dirname, 'css')));
  app.use('/js', express.static(path.join(__dirname, 'js')));
  app.get(['/', '/index.html'], (req, res) => res.sendFile(path.join(__dirname, 'index.html')));
  app.get('/advance.html', (req, res) => res.sendFile(path.join(__dirname, 'advance.html')));

  app.all('/api/connect', connect);
  app.all('/api/generate', generate);
  app.all('/api/analyze', analyze);
  app.all('/api/geo', geo);

  return app;
}

module.exports = createServer;
