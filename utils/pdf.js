const fs = require('fs');
const { PDFDocument, StandardFonts, rgb } = require('pdf-lib');
const HttpError = require('./httpError');

async function loadPdf(filePath) {
  const bytes = await fs.promises.readFile(filePath);
  try {
    return await PDFDocument.load(bytes);
  } catch {
    throw new HttpError(400, 'The uploaded file is not a valid PDF.');
  }
}

/**
 * The standard PDF fonts only support WinAnsi characters; replace common
 * typographic characters and drop anything else that cannot be encoded.
 */
function toWinAnsi(text) {
  return String(text)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '*')
    .replace(/\u2026/g, '...')
    .replace(/\t/g, '    ')
    .replace(/[^\n\x20-\x7E\xA0-\xFF]/g, '?');
}

function wrapLine(line, font, fontSize, maxWidth) {
  const words = line.split(/ +/);
  const lines = [];
  let current = '';
  words.forEach((word) => {
    const candidate = current ? `${current} ${word}` : word;
    if (current && font.widthOfTextAtSize(candidate, fontSize) > maxWidth) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  });
  lines.push(current);
  return lines;
}

/** Renders plain text into a new PDF, wrapping lines and adding pages as needed. */
async function textToPdf(text, { fontSize = 12, margin = 50 } = {}) {
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const lineHeight = fontSize * 1.4;

  let page = pdfDoc.addPage();
  const { width, height } = page.getSize();
  const maxWidth = width - margin * 2;
  let y = height - margin;

  const lines = toWinAnsi(text)
    .split('\n')
    .flatMap((line) => wrapLine(line, font, fontSize, maxWidth));

  lines.forEach((line) => {
    if (y < margin) {
      page = pdfDoc.addPage();
      y = height - margin;
    }
    if (line) page.drawText(line, { x: margin, y, size: fontSize, font, color: rgb(0, 0, 0) });
    y -= lineHeight;
  });

  return pdfDoc;
}

module.exports = { loadPdf, toWinAnsi, textToPdf };
