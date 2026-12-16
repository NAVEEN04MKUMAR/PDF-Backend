const os = require('os');
const path = require('path');

require('dotenv').config();

// Serverless platforms such as Vercel only allow writes under the OS temp directory.
const defaultStorageDir = process.env.VERCEL
  ? path.join(os.tmpdir(), 'pdf-toolkit')
  : path.join(__dirname, '..', 'storage');
const storageDir = path.resolve(process.env.STORAGE_DIR || defaultStorageDir);

const splitList = (value) =>
  String(value || '')
    .split(',')
    .map((item) => item.trim().replace(/\/+$/, ''))
    .filter(Boolean);

const config = {
  port: Number(process.env.PORT) || 5002,
  // Comma-separated list of allowed browser origins ("*" allows any origin).
  // CORS_ORIGIN is still accepted for backwards compatibility.
  corsOrigins: splitList(process.env.CLIENT_ORIGIN || process.env.CORS_ORIGIN || 'http://localhost:5173'),
  // Optional public URL used to build download links (e.g. behind a proxy).
  publicBaseUrl: (process.env.PUBLIC_BASE_URL || '').replace(/\/+$/, ''),
  maxUploadBytes: (Number(process.env.MAX_UPLOAD_MB) || 10) * 1024 * 1024,
  paths: {
    storage: storageDir,
    uploads: path.join(storageDir, 'uploads'),
    outputs: path.join(storageDir, 'outputs'),
    vcs: path.join(storageDir, 'vcs'),
  },
  // Optional: when all three credentials are set, generated files are uploaded to
  // Cloudinary and the API returns the Cloudinary URL instead of a local download link.
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_FOLDER || 'pdf-toolkit',
  },
};

module.exports = config;
