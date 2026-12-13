const fs = require('fs');
const HttpError = require('../../utils/httpError');
const { resolveOutputFile } = require('../../utils/storage');

/** GET /api/download/:filename - serves a generated file from the outputs directory. */
const downloadFile = async (req, res) => {
  const { filename } = req.params;
  const filePath = resolveOutputFile(filename);
  if (!filePath) throw new HttpError(400, 'Invalid file name.');

  try {
    await fs.promises.access(filePath, fs.constants.R_OK);
  } catch {
    throw new HttpError(404, 'File not found.');
  }

  await new Promise((resolve, reject) => {
    res.download(filePath, filename, (err) => (err ? reject(err) : resolve()));
  });
};

module.exports = { downloadFile };
