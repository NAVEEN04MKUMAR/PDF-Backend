const { removeUploadedFiles } = require('./storage');

/**
 * Wraps an async controller so rejected promises reach the error middleware.
 * By default the request's temporary upload(s) are deleted once it finishes.
 */
const asyncHandler = (handler, { keepUploads = false } = {}) => async (req, res, next) => {
  try {
    await handler(req, res);
  } catch (err) {
    next(err);
  } finally {
    if (!keepUploads) await removeUploadedFiles(req);
  }
};

module.exports = asyncHandler;
