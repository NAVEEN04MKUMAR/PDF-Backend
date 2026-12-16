const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { pdfUpload, encryptedUpload } = require('../middleware/upload');
const { uploadFile } = require('../controllers/pdf/upload');
const { downloadFile } = require('../controllers/pdf/download');
const { annotateText } = require('../controllers/pdf/annotateText');
const { convertToDocx } = require('../controllers/pdf/convertToDocx');
const { encrypt } = require('../controllers/pdf/encrypt');
const { decrypt } = require('../controllers/pdf/decrypt');
const { erase } = require('../controllers/pdf/erase');
const { merge } = require('../controllers/pdf/merge');
const { redact } = require('../controllers/pdf/redact');
const { reorder } = require('../controllers/pdf/reorder');
const { rewrite } = require('../controllers/pdf/rewrite');
const { split } = require('../controllers/pdf/split');

const router = express.Router();
const single = pdfUpload.single('file');

// Route paths are kept as-is for compatibility with the existing frontend.
router.post('/upload', single, asyncHandler(uploadFile, { keepUploads: true }));
router.post('/annotation-text-pdf', single, asyncHandler(annotateText));
router.post('/converttodocx', single, asyncHandler(convertToDocx));
router.post('/encrypt-pdf', single, asyncHandler(encrypt));
// multipart (file + keyHex + ivHex) or JSON ({ fileUrl, keyHex, ivHex })
router.post('/decrypt-pdf', encryptedUpload.single('file'), asyncHandler(decrypt));
router.post('/erase-pdf', single, asyncHandler(erase));
router.post('/merge-pdf', pdfUpload.array('pdf', 10), asyncHandler(merge));
router.post('/redaction-pdf', single, asyncHandler(redact));
router.post('/reorder-pdf', single, asyncHandler(reorder));
router.post('/rewrite-pdf', single, asyncHandler(rewrite));
router.post('/splitpdf', single, asyncHandler(split));

router.get('/download/:filename', asyncHandler(downloadFile));

module.exports = router;
