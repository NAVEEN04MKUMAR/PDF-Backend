const HttpError = require('../../utils/httpError');
const { isValidName, hasBranch, loadBranches, saveBranches } = require('../../utils/vcsStore');

function requireBranchName(body) {
  const name = body && body.branchname;
  if (!isValidName(name)) {
    throw new HttpError(400, '"branchname" is required and may only contain letters, digits, "_" and "-".');
  }
  return name;
}

/** POST /api/branch-create - body: { branchname }. Branches off the active branch. */
const createBranch = async (req, res) => {
  const name = requireBranchName(req.body);
  const data = await loadBranches();
  if (hasBranch(data, name)) throw new HttpError(409, `Branch "${name}" already exists.`);

  const source = data.branches[data.activebranch];
  data.branches[name] = { currentcommit: source.currentcommit, history: [...(source.history || [])] };
  await saveBranches(data);

  res.status(201).json({
    message: `Branch ${name} created from ${data.activebranch}.`,
    currentcommit: source.currentcommit,
  });
};

/** POST /api/branch-change - body: { branchname }. Switches the active branch. */
const changeBranch = async (req, res) => {
  const name = requireBranchName(req.body);
  const data = await loadBranches();
  if (!hasBranch(data, name)) throw new HttpError(404, `Branch "${name}" does not exist.`);

  data.activebranch = name;
  await saveBranches(data);
  res.status(200).json({ message: `Switched to branch ${name}.`, activebranch: name });
};

/** GET /api/getbranches */
const listBranches = async (req, res) => {
  const data = await loadBranches();
  res.status(200).json({ branches: Object.keys(data.branches), activebranch: data.activebranch });
};

/** POST /api/branch-delete - body: { branchname }. The active branch cannot be deleted. */
const deleteBranch = async (req, res) => {
  const name = requireBranchName(req.body);
  const data = await loadBranches();
  if (!hasBranch(data, name)) throw new HttpError(404, `Branch "${name}" does not exist.`);
  if (name === data.activebranch) throw new HttpError(409, `Cannot delete the active branch "${name}".`);

  delete data.branches[name];
  await saveBranches(data);
  res.status(200).json({ message: `Branch ${name} deleted.` });
};

module.exports = { createBranch, changeBranch, listBranches, deleteBranch };
