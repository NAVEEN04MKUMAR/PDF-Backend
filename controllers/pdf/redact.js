const fs = require('fs');
const HttpError = require('../../utils/httpError');
const { textToPdf } = require('../../utils/pdf');
const { extractText } = require('../../utils/pdfText');
const { requireFile, parseJsonArray } = require('../../utils/validate');
const { saveOutput, downloadUrl } = require('../../utils/storage');

const escapeRegExp = (value) => value.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&');

/**
 * Replaces every occurrence of each term - plus an optional ":" and the
 * amount/number that follows it (e.g. "Salary: $5,000") - with [REDACTED].
 */
function redactText(text, terms) {
  let count = 0;
  const redacted = terms.reduce((current, term) => {
    const regex = new RegExp(`${escapeRegExp(term)}[ \\t]*:?[ \\t$0-9,.]*`, 'gi');
    return current.replace(regex, () => {
      count += 1;
      return '[REDACTED] ';
    });
  }, text);
  return { redacted, count };
}

/**
 * POST /api/redaction-pdf
 * Extracts the PDF text, redacts the given terms and returns a new text-only PDF.
 * Form fields: file, redactionitems - JSON array of terms, e.g. '["Salary","Account"]'.
 */
const redact = async (req, res) => {
  const file = requireFile(req);
  const terms = parseJsonArray(req.body.redactionitems, 'redactionitems')
    .filter((item) => typeof item === 'string' && item.trim())
    .map((item) => item.trim());
  if (terms.length === 0) throw new HttpError(400, '"redactionitems" must contain at least one term.');

  const text = await extractText(await fs.promises.readFile(file.path));
  const { redacted, count } = redactText(text, terms);
  const pdfDoc = await textToPdf(redacted);

  const filename = await saveOutput(await pdfDoc.save(), 'redacted');
  res.status(200).json({
    message: `Redacted ${count} occurrence(s).`,
    redactions: count,
    filename,
    downloadUrl: downloadUrl(req, filename),
  });
};

module.exports = { redact, redactText };
