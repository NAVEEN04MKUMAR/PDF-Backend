const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const config = require('../config');
const HttpError = require('../utils/httpError');
const { ensureStorageDirs } = require('../utils/storage');

ensureStorageDirs();

// Files are stored under a server-generated name; the client name is never used on disk.
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, config.paths.uploads),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
  },
});

const PDF_MIME_TYPES = ['application/pdf', 'application/x-pdf'];

const pdfFilter = (req, file, cb) => {
  const isPdf =
    path.extname(file.originalname).toLowerCase() === '.pdf' && PDF_MIME_TYPES.includes(file.mimetype);
  cb(isPdf ? null : new HttpError(400, 'Only PDF files are allowed.'), isPdf);
};

// Files produced by /api/encrypt-pdf (.pdf.enc); the browser usually sends them as octet-stream.
const ENCRYPTED_EXTENSIONS = ['.enc', '.pdf'];

const encryptedFilter = (req, file, cb) => {
  const allowed = ENCRYPTED_EXTENSIONS.includes(path.extname(file.originalname).toLowerCase());
  cb(allowed ? null : new HttpError(400, 'Upload the .pdf.enc file returned by /api/encrypt-pdf.'), allowed);
};

// Text/source files accepted by the mini version-control endpoints.
const SOURCE_EXTENSIONS = ['.html', '.htm', '.css', '.js', '.jsx', '.ts', '.tsx', '.json', '.md', '.txt'];

const sourceFilter = (req, file, cb) => {
  const allowed = SOURCE_EXTENSIONS.includes(path.extname(file.originalname).toLowerCase());
  cb(
    allowed ? null : new HttpError(400, `Only these file types are allowed: ${SOURCE_EXTENSIONS.join(', ')}`),
    allowed,
  );
};

const pdfUpload = multer({ storage, fileFilter: pdfFilter, limits: { fileSize: config.maxUploadBytes } });

// AES-CBC adds at most one 16-byte block of padding.
const encryptedUpload = multer({
  storage,
  fileFilter: encryptedFilter,
  limits: { fileSize: config.maxUploadBytes + 16 },
});

const sourceFileUpload = multer({ storage, fileFilter: sourceFilter, limits: { fileSize: 1024 * 1024 } });

module.exports = { pdfUpload, encryptedUpload, sourceFileUpload, SOURCE_EXTENSIONS };
