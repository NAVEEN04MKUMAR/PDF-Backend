const express = require('express');
const asyncHandler = require('../utils/asyncHandler');
const { sourceFileUpload } = require('../middleware/upload');
const { createRepository, listRepositories, deleteRepository } = require('../controllers/vcs/repositories');
const { trackFile, commitFile, getCommitHistory } = require('../controllers/vcs/commits');
const { createBranch, changeBranch, listBranches, deleteBranch } = require('../controllers/vcs/branches');

const router = express.Router();

// Repositories
router.post('/create-repo', asyncHandler(createRepository));
router.get('/get-repo', asyncHandler(listRepositories));
router.delete('/delete-repo/:reponame', asyncHandler(deleteRepository));

// Tracking and commits
router.post('/file-upload', sourceFileUpload.single('file'), asyncHandler(trackFile));
router.post('/file-commit', sourceFileUpload.single('file'), asyncHandler(commitFile));
router.get('/file-commit-history', asyncHandler(getCommitHistory));

// Branches
router.post('/branch-create', asyncHandler(createBranch));
router.post('/branch-change', asyncHandler(changeBranch));
router.get('/getbranches', asyncHandler(listBranches));
router.post('/branch-delete', asyncHandler(deleteBranch));

module.exports = router;
