const { PDFDocument } = require('pdf-lib');
const HttpError = require('../../utils/httpError');
const { loadPdf } = require('../../utils/pdf');
const { requireFile, parseJsonArray } = require('../../utils/validate');
const { saveOutput, downloadUrl } = require('../../utils/storage');

/**
 * POST /api/reorder-pdf
 * Builds a new PDF from the given page order.
 * Form fields: file, order - JSON array of zero-based page indexes, e.g. "[2,0,1]".
 */
const reorder = async (req, res) => {
  const file = requireFile(req);
  const order = parseJsonArray(req.body.order, 'order');
  if (order.length === 0) throw new HttpError(400, '"order" must contain at least one page index.');

  const source = await loadPdf(file.path);
  const pageCount = source.getPageCount();
  const invalid = order.find((index) => !Number.isInteger(index) || index < 0 || index >= pageCount);
  if (invalid !== undefined) {
    throw new HttpError(400, `Invalid page index ${JSON.stringify(invalid)}; the PDF has ${pageCount} page(s) (0-${pageCount - 1}).`);
  }

  const reordered = await PDFDocument.create();
  const pages = await reordered.copyPages(source, order);
  pages.forEach((page) => reordered.addPage(page));

  const filename = await saveOutput(await reordered.save(), 'reordered');
  res.status(200).json({
    message: 'PDF reordered successfully.',
    filename,
    downloadUrl: downloadUrl(req, filename),
  });
};

module.exports = { reorder };
