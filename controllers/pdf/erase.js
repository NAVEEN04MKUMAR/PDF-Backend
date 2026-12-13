const { rgb } = require('pdf-lib');
const { loadPdf } = require('../../utils/pdf');
const { requireFile, optionalNumber } = require('../../utils/validate');
const { saveOutput, downloadUrl } = require('../../utils/storage');

/**
 * POST /api/erase-pdf
 * Visually erases an area of the last page by painting a white rectangle over it.
 * Form fields: file, optional x / y / width / height (PDF points).
 */
const erase = async (req, res) => {
  const file = requireFile(req);
  const x = optionalNumber(req.body.x, 'x', 78);
  const y = optionalNumber(req.body.y, 'y', 680);
  const width = optionalNumber(req.body.width, 'width', 200);
  const height = optionalNumber(req.body.height, 'height', 20);

  const pdfDoc = await loadPdf(file.path);
  pdfDoc.getPages().pop().drawRectangle({ x, y, width, height, color: rgb(1, 1, 1) });

  const filename = await saveOutput(await pdfDoc.save(), 'erased');
  res.status(200).json({
    message: 'Area erased successfully.',
    filename,
    downloadUrl: downloadUrl(req, filename),
  });
};

module.exports = { erase };
