const { PDFDocument } = require('pdf-lib');
const HttpError = require('../../utils/httpError');
const { loadPdf } = require('../../utils/pdf');
const { saveOutput, downloadUrl } = require('../../utils/storage');

/**
 * POST /api/merge-pdf
 * Merges 2-10 PDFs (form field "pdf", in upload order) into one document.
 */
const merge = async (req, res) => {
  const files = req.files || [];
  if (files.length < 2) {
    throw new HttpError(400, 'Upload at least two PDFs in the "pdf" form field.');
  }

  const merged = await PDFDocument.create();
  for (const file of files) {
    const source = await loadPdf(file.path);
    const pages = await merged.copyPages(source, source.getPageIndices());
    pages.forEach((page) => merged.addPage(page));
  }

  const filename = await saveOutput(await merged.save(), 'merged');
  const url = downloadUrl(req, filename);
  res.status(200).json({
    message: `Merged ${files.length} PDFs successfully.`,
    filename,
    downloadUrl: url,
    mergedpdfurl: url, // kept for older clients
  });
};

module.exports = { merge };
