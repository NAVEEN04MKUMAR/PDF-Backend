const express = require('express');
const cors = require('cors');
const config = require('./config');
const pdfRoutes = require('./routes/pdfRoutes');
const vcsRoutes = require('./routes/vcsRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { ensureStorageDirs } = require('./utils/storage');

ensureStorageDirs();

const app = express();

app.use(
  cors({
    origin: config.corsOrigins,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    credentials: true,
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.json({ name: 'PDF toolkit REST API', status: 'ok', health: '/api/health' });
});
app.get('/api/health', (req, res) => res.json({ status: 'ok', uptime: process.uptime() }));

app.use('/api', pdfRoutes);
app.use('/api', vcsRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
