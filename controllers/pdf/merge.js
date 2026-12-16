const { PDFDocument } = require('pdf-lib');
const HttpError = require('../../utils/httpError');
const { loadPdf } = require('../../utils/pdf');
const { storeOutput } = require('../../utils/storage');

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

  const output = await storeOutput(req, await merged.save(), 'merged');
  res.status(200).json({
    message: `Merged ${files.length} PDFs successfully.`,
    ...output,
    mergedpdfurl: output.downloadUrl, // kept for older clients
  });
};

module.exports = { merge };
