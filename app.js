const express = require('express');
const cors = require('cors');
const config = require('./config');
const pdfRoutes = require('./routes/pdfRoutes');
const vcsRoutes = require('./routes/vcsRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const { ensureStorageDirs } = require('./utils/storage');
const { isCloudinaryEnabled } = require('./utils/cloudinary');

ensureStorageDirs();

const app = express();

app.use(
  cors({
    // CLIENT_ORIGIN="*" allows any origin; otherwise only the listed origins.
    origin: config.corsOrigins.includes('*') ? true : config.corsOrigins,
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
app.get('/api/health', (req, res) =>
  res.json({ status: 'ok', storage: isCloudinaryEnabled ? 'cloudinary' : 'local', uptime: process.uptime() }),
);

app.use('/api', pdfRoutes);
app.use('/api', vcsRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
