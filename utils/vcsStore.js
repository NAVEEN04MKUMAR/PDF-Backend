/**
 * File-based storage for the mini version-control module.
 *
 * storage/vcs/
 *   repositories/<name>/repo.json   repository metadata
 *   objects/<sha1><ext>             tracked file snapshots (content-addressed)
 *   commits/<hash>/<file>           committed file snapshots
 *   commit-history.json             array of commits
 *   branches.json                   { branches: { name: { currentcommit, history } }, activebranch }
 */
const fs = require('fs');
const fsp = fs.promises;
const path = require('path');
const config = require('../config');

const VCS_DIR = config.paths.vcs;
const REPOS_DIR = path.join(VCS_DIR, 'repositories');
const OBJECTS_DIR = path.join(VCS_DIR, 'objects');
const COMMITS_DIR = path.join(VCS_DIR, 'commits');
const HISTORY_FILE = path.join(VCS_DIR, 'commit-history.json');
const BRANCHES_FILE = path.join(VCS_DIR, 'branches.json');

// Repository and branch names: letters, digits, "_" and "-" only.
const NAME_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const RESERVED_NAMES = ['__proto__', 'constructor', 'prototype'];
const isValidName = (name) =>
  typeof name === 'string' && NAME_PATTERN.test(name) && !RESERVED_NAMES.includes(name);

const hasBranch = (data, name) => Object.prototype.hasOwnProperty.call(data.branches, name);

async function readJson(file, fallback) {
  try {
    return JSON.parse(await fsp.readFile(file, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return fallback;
    throw err;
  }
}

async function writeJson(file, data) {
  await fsp.mkdir(path.dirname(file), { recursive: true });
  await fsp.writeFile(file, JSON.stringify(data, null, 2), 'utf8');
}

async function loadCommitHistory() {
  const history = await readJson(HISTORY_FILE, []);
  return Array.isArray(history) ? history : [];
}

const saveCommitHistory = (history) => writeJson(HISTORY_FILE, history);

const defaultBranches = () => ({
  branches: { main: { currentcommit: null, history: [] } },
  activebranch: 'main',
});

async function loadBranches() {
  const data = await readJson(BRANCHES_FILE, null);
  const valid =
    data && data.branches && typeof data.branches === 'object' && hasBranch(data, data.activebranch);
  return valid ? data : defaultBranches();
}

const saveBranches = (data) => writeJson(BRANCHES_FILE, data);

module.exports = {
  REPOS_DIR,
  OBJECTS_DIR,
  COMMITS_DIR,
  isValidName,
  hasBranch,
  readJson,
  writeJson,
  loadCommitHistory,
  saveCommitHistory,
  loadBranches,
  saveBranches,
};
