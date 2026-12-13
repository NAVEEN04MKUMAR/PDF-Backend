const { PDFDocument } = require('pdf-lib');
const { loadPdf } = require('../../utils/pdf');
const { requireFile } = require('../../utils/validate');
const { saveOutput, downloadUrl } = require('../../utils/storage');

/** POST /api/splitpdf - splits a PDF into one file per page. */
const split = async (req, res) => {
  const file = requireFile(req);
  const source = await loadPdf(file.path);

  const files = [];
  for (let i = 0; i < source.getPageCount(); i += 1) {
    const pagePdf = await PDFDocument.create();
    const [page] = await pagePdf.copyPages(source, [i]);
    pagePdf.addPage(page);
    const filename = await saveOutput(await pagePdf.save(), `page-${i + 1}`);
    files.push({ page: i + 1, filename, downloadUrl: downloadUrl(req, filename) });
  }

  res.status(200).json({ message: `PDF split into ${files.length} file(s).`, files });
};

module.exports = { split };
