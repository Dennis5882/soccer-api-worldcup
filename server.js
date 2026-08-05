// Electron 앱에서 사용하는 로컬 Express 서버.
// api/*.js는 Vercel 서버리스 핸들러(req,res) 형태 그대로라 별도 어댑터 없이 마운트한다.
const express = require('express');
const path = require('path');

const connect = require('./api/connect');
const generate = require('./api/generate');
const analyze = require('./api/analyze');
const geo = require('./api/geo');

function createServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));
  app.use(express.static(__dirname));

  app.all('/api/connect', connect);
  app.all('/api/generate', generate);
  app.all('/api/analyze', analyze);
  app.all('/api/geo', geo);

  return app;
}

module.exports = createServer;
