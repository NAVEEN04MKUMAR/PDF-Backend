const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const crypto = require('crypto');
const HttpError = require('../../utils/httpError');
const { requireFile } = require('../../utils/validate');
const { sanitizeFilename } = require('../../utils/storage');
const {
  OBJECTS_DIR,
  COMMITS_DIR,
  loadCommitHistory,
  saveCommitHistory,
  loadBranches,
  saveBranches,
} = require('../../utils/vcsStore');

/**
 * POST /api/file-upload - tracks a file: stores a snapshot named after the
 * SHA-1 of its content (identical content is stored only once).
 */
const trackFile = async (req, res) => {
  const file = requireFile(req);
  const content = await fsp.readFile(file.path);
  const filehash = crypto.createHash('sha1').update(content).digest('hex');
  const ext = path.extname(file.originalname).toLowerCase();

  await fsp.mkdir(OBJECTS_DIR, { recursive: true });
  const snapshotPath = path.join(OBJECTS_DIR, `${filehash}${ext}`);
  const alreadyTracked = fs.existsSync(snapshotPath);
  if (!alreadyTracked) await fsp.writeFile(snapshotPath, content);

  res.status(alreadyTracked ? 200 : 201).json({
    message: alreadyTracked ? 'File content already tracked.' : 'File tracked successfully.',
    filehash,
  });
};

/**
 * POST /api/file-commit - commits a file snapshot to the active branch.
 * Form fields: file, optional message.
 */
const commitFile = async (req, res) => {
  const file = requireFile(req);
  const message = typeof req.body.message === 'string' && req.body.message.trim()
    ? req.body.message.trim().slice(0, 200)
    : 'No commit message provided';

  const commithash = crypto.randomBytes(20).toString('hex');
  const storedName = sanitizeFilename(file.originalname);
  const commitDir = path.join(COMMITS_DIR, commithash);
  await fsp.mkdir(commitDir, { recursive: true });
  await fsp.copyFile(file.path, path.join(commitDir, storedName));

  const branchData = await loadBranches();
  const branch = branchData.branches[branchData.activebranch];
  const commit = {
    hash: commithash,
    message,
    file: storedName,
    branch: branchData.activebranch,
    parent: branch.currentcommit || null,
    timestamp: new Date().toISOString(),
  };

  branch.currentcommit = commithash;
  branch.history = [...(branch.history || []), commithash];

  const history = await loadCommitHistory();
  history.push(commit);
  await saveCommitHistory(history);
  await saveBranches(branchData);

  res.status(201).json({ message: `Commit ${commithash} created successfully.`, commithash, commit });
};

/** GET /api/file-commit-history - all commits, oldest first. Optional ?branch=name filter. */
const getCommitHistory = async (req, res) => {
  const history = await loadCommitHistory();
  const { branch } = req.query;
  if (branch !== undefined && typeof branch !== 'string') throw new HttpError(400, 'Invalid branch filter.');
  res.status(200).json(branch ? history.filter((commit) => commit.branch === branch) : history);
};

module.exports = { trackFile, commitFile, getCommitHistory };
