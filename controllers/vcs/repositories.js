const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const HttpError = require('../../utils/httpError');
const { requireText } = require('../../utils/validate');
const { REPOS_DIR, isValidName, readJson, writeJson } = require('../../utils/vcsStore');

const NAME_RULE = 'Repository name may only contain letters, digits, "_" and "-" (max 64 characters).';

/** POST /api/create-repo - body: { reponame, description } */
const createRepository = async (req, res) => {
  const { reponame } = req.body || {};
  if (!isValidName(reponame)) throw new HttpError(400, NAME_RULE);
  const description = requireText(req.body.description, 'description');

  const repoPath = path.join(REPOS_DIR, reponame);
  await fsp.mkdir(REPOS_DIR, { recursive: true });
  try {
    await fsp.mkdir(repoPath); // fails with EEXIST if the repository already exists
  } catch (err) {
    if (err.code === 'EEXIST') throw new HttpError(409, `Repository "${reponame}" already exists.`);
    throw err;
  }

  const repository = { name: reponame, description, createdAt: new Date().toISOString() };
  await writeJson(path.join(repoPath, 'repo.json'), repository);

  res.status(201).json({ message: `Repository ${reponame} created successfully.`, repository });
};

/** GET /api/get-repo - lists repositories with their metadata. */
const listRepositories = async (req, res) => {
  let entries = [];
  try {
    entries = await fsp.readdir(REPOS_DIR, { withFileTypes: true });
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }

  const repositories = await Promise.all(
    entries
      .filter((entry) => entry.isDirectory() && isValidName(entry.name))
      .map(async (entry) => {
        const meta = await readJson(path.join(REPOS_DIR, entry.name, 'repo.json'), {});
        return { name: entry.name, description: meta.description || '', createdAt: meta.createdAt || null };
      }),
  );

  res.status(200).json({ repositories });
};

/** DELETE /api/delete-repo/:reponame */
const deleteRepository = async (req, res) => {
  const { reponame } = req.params;
  if (!isValidName(reponame)) throw new HttpError(400, NAME_RULE);

  const repoPath = path.join(REPOS_DIR, reponame);
  if (!fs.existsSync(repoPath)) throw new HttpError(404, `Repository "${reponame}" not found.`);

  await fsp.rm(repoPath, { recursive: true, force: true });
  res.status(200).json({ message: `Repository ${reponame} deleted successfully.` });
};

module.exports = { createRepository, listRepositories, deleteRepository };
