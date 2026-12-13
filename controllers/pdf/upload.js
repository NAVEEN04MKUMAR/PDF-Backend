const { requireFile } = require('../../utils/validate');

/** POST /api/upload - stores a PDF on the server and returns its stored name. */
const uploadFile = async (req, res) => {
  const file = requireFile(req);
  res.status(201).json({ message: 'File uploaded successfully.', filename: file.filename, size: file.size });
};

module.exports = { uploadFile };
