const fs = require('fs');
const crypto = require('crypto');
const { requireFile } = require('../../utils/validate');
const { saveOutput, downloadUrl } = require('../../utils/storage');

const ALGORITHM = 'aes-256-cbc';

/**
 * POST /api/encrypt-pdf
 * Encrypts the whole PDF file with AES-256-CBC using a freshly generated key and IV.
 *
 * The key is NOT stored on the server: it is returned once in the response and the
 * client is responsible for keeping it. The output is an encrypted binary (.pdf.enc),
 * not a password-protected PDF. It can be decrypted with, for example:
 *   openssl enc -d -aes-256-cbc -K <keyHex> -iv <ivHex> -in file.pdf.enc -out file.pdf
 */
const encrypt = async (req, res) => {
  const file = requireFile(req);
  const key = crypto.randomBytes(32);
  const iv = crypto.randomBytes(16);

  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const plain = await fs.promises.readFile(file.path);
  const encrypted = Buffer.concat([cipher.update(plain), cipher.final()]);

  const filename = await saveOutput(encrypted, 'encrypted', '.pdf.enc');
  res.status(200).json({
    message: 'PDF encrypted successfully. Store the key and IV - they are not kept on the server.',
    filename,
    downloadUrl: downloadUrl(req, filename),
    algorithm: ALGORITHM,
    keyHex: key.toString('hex'),
    ivHex: iv.toString('hex'),
  });
};

module.exports = { encrypt };
