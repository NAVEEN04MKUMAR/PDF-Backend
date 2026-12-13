const { rgb, StandardFonts } = require('pdf-lib');
const { loadPdf, toWinAnsi } = require('../../utils/pdf');
const { requireFile, requireText, optionalNumber } = require('../../utils/validate');
const { saveOutput, downloadUrl } = require('../../utils/storage');

/**
 * POST /api/rewrite-pdf
 * Covers an area of the last page with a white box and writes new text on top.
 * Form fields: file, annotationtext, optional x / y / width / height / fontSize.
 */
const rewrite = async (req, res) => {
  const file = requireFile(req);
  const text = toWinAnsi(requireText(req.body.annotationtext, 'annotationtext'));
  const x = optionalNumber(req.body.x, 'x', 67);
  const y = optionalNumber(req.body.y, 'y', 680);
  const fontSize = optionalNumber(req.body.fontSize, 'fontSize', 13, { min: 4, max: 72 });

  const pdfDoc = await loadPdf(file.path);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const lastPage = pdfDoc.getPages().pop();

  const textWidth = font.widthOfTextAtSize(text, fontSize);
  const width = optionalNumber(req.body.width, 'width', Math.max(200, textWidth + 4));
  const height = optionalNumber(req.body.height, 'height', fontSize + 3);

  lastPage.drawRectangle({ x, y: y - 3, width, height, color: rgb(1, 1, 1) });
  lastPage.drawText(text, { x, y, size: fontSize, font, color: rgb(0, 0, 0) });

  const filename = await saveOutput(await pdfDoc.save(), 'rewritten');
  res.status(200).json({
    message: 'PDF rewritten successfully.',
    filename,
    downloadUrl: downloadUrl(req, filename),
  });
};

module.exports = { rewrite };
