const path = require('path');

require('dotenv').config();

const storageDir = path.resolve(process.env.STORAGE_DIR || path.join(__dirname, '..', 'storage'));

const config = {
  port: Number(process.env.PORT) || 5002,
  // Comma-separated list of allowed browser origins.
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  // Optional public URL used to build download links (e.g. behind a proxy).
  publicBaseUrl: (process.env.PUBLIC_BASE_URL || '').replace(/\/+$/, ''),
  maxUploadBytes: (Number(process.env.MAX_UPLOAD_MB) || 10) * 1024 * 1024,
  paths: {
    storage: storageDir,
    uploads: path.join(storageDir, 'uploads'),
    outputs: path.join(storageDir, 'outputs'),
    vcs: path.join(storageDir, 'vcs'),
  },
};

module.exports = config;
