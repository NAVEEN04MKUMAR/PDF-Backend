const { rgb, StandardFonts } = require('pdf-lib');
const { loadPdf, toWinAnsi } = require('../../utils/pdf');
const { requireFile, requireText, optionalNumber } = require('../../utils/validate');
const { saveOutput, downloadUrl } = require('../../utils/storage');

/**
 * POST /api/annotation-text-pdf
 * Adds a line of text to the last page of the PDF.
 * Form fields: file, annotationtext, optional x / y / fontSize (PDF points).
 */
const annotateText = async (req, res) => {
  const file = requireFile(req);
  const text = toWinAnsi(requireText(req.body.annotationtext, 'annotationtext'));
  const x = optionalNumber(req.body.x, 'x', 100);
  const y = optionalNumber(req.body.y, 'y', 88);
  const fontSize = optionalNumber(req.body.fontSize, 'fontSize', 12, { min: 4, max: 72 });

  const pdfDoc = await loadPdf(file.path);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const lastPage = pdfDoc.getPages().pop();

  lastPage.drawText(text, { x, y, size: fontSize, font, color: rgb(0, 0, 0) });

  const filename = await saveOutput(await pdfDoc.save(), 'annotated');
  res.status(200).json({
    message: 'Annotation added successfully.',
    filename,
    downloadUrl: downloadUrl(req, filename),
  });
};

module.exports = { annotateText };
