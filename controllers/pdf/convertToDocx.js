const fs = require('fs');
const { Document, Packer, Paragraph, TextRun } = require('docx');
const HttpError = require('../../utils/httpError');
const { extractText } = require('../../utils/pdfText');
const { requireFile } = require('../../utils/validate');
const { saveOutput, downloadUrl } = require('../../utils/storage');

/** Splits extracted PDF text into lines, collapsing extra whitespace inside each line. */
function textToLines(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
}

/**
 * POST /api/converttodocx
 * Extracts the text of a PDF and writes it to a .docx file (one paragraph per line).
 * Images and layout are not preserved.
 */
const convertToDocx = async (req, res) => {
  const file = requireFile(req);

  const text = await extractText(await fs.promises.readFile(file.path));
  const lines = textToLines(text);
  if (lines.length === 0) {
    throw new HttpError(422, 'No extractable text found (the PDF may be scanned images).');
  }

  const doc = new Document({
    sections: [{ children: lines.map((line) => new Paragraph({ children: [new TextRun(line)] })) }],
  });

  const filename = await saveOutput(await Packer.toBuffer(doc), 'converted', '.docx');
  res.status(200).json({
    message: 'PDF converted to DOCX successfully.',
    paragraphs: lines.length,
    filename,
    downloadUrl: downloadUrl(req, filename),
  });
};

module.exports = { convertToDocx, textToLines };
