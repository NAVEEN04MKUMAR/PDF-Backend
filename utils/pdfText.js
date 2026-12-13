const HttpError = require('./httpError');

let pdfjsPromise;
// pdfjs-dist is published as an ES module; load it lazily from CommonJS.
const loadPdfjs = () => {
  pdfjsPromise = pdfjsPromise || import('pdfjs-dist/legacy/build/pdf.mjs');
  return pdfjsPromise;
};

/** Extracts plain text from a PDF buffer, one line per text line, pages separated by a blank line. */
async function extractText(buffer) {
  const pdfjs = await loadPdfjs();
  let doc;
  try {
    doc = await pdfjs.getDocument({ data: new Uint8Array(buffer), isEvalSupported: false, verbosity: 0 })
      .promise;
  } catch {
    throw new HttpError(400, 'The uploaded file is not a valid PDF.');
  }

  try {
    const pages = [];
    for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber += 1) {
      const page = await doc.getPage(pageNumber);
      const { items } = await page.getTextContent();
      pages.push(items.map((item) => (item.str || '') + (item.hasEOL ? '\n' : '')).join(''));
    }
    return pages.join('\n\n');
  } finally {
    await doc.destroy();
  }
}

module.exports = { extractText };
