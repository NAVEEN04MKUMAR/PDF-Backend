# PDF Toolkit REST API

An Express REST API for everyday PDF tasks: merge, split, reorder, annotate, erase, redact, encrypt/decrypt and convert to DOCX. Generated files are stored locally or, optionally, on Cloudinary. It also includes a small file-based version-control module (repositories, commits, branches) and a Socket.IO channel for a collaborative editor frontend.

![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-4-010101?logo=socket.io&logoColor=white)

## Overview

This is the backend for the React (Vite) PDF tools app in [PDF-Frontend](https://github.com/NAVEEN04MKUMAR/PDF-Frontend). The client uploads a PDF with `multipart/form-data`. The API processes it in memory with [pdf-lib](https://pdf-lib.js.org/) or [pdf.js](https://mozilla.github.io/pdf.js/), stores the result and returns a `downloadUrl` the client can open. By default the result is saved in a server-side outputs folder and served by `GET /api/download/:filename`; if Cloudinary credentials are configured it is uploaded to Cloudinary instead and `downloadUrl` is the Cloudinary URL.

The project helped me practise building a REST API: file uploads, binary file processing, input validation, error handling and safe file serving.

## Quick start (clone and run)

**Prerequisites:** [Node.js](https://nodejs.org/) 18 or newer (`engines` in `package.json`; tested with Node 24 / npm 11). No database is needed. A [Cloudinary](https://cloudinary.com/) account is optional.

```bash
git clone https://github.com/NAVEEN04MKUMAR/PDF-Backend.git
cd PDF-Backend
```

Create the `.env` file (optional - every variable has a default):

```bash
cp .env.example .env          # macOS / Linux / Git Bash
```

```powershell
Copy-Item .env.example .env   # Windows PowerShell
```

| Variable | Required? | Notes |
| --- | --- | --- |
| `PORT` | no | Defaults to `5002` |
| `CLIENT_ORIGIN` | no | Defaults to `http://localhost:5173` (the Vite dev server of the frontend) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | optional | From the Cloudinary dashboard; leave empty to keep generated files on the server |

Install and start:

```bash
npm install
npm start
```

The console prints `PDF toolkit API listening on http://localhost:5002`. Check it:

```bash
curl http://localhost:5002/api/health
# {"status":"ok","storage":"local","uptime":...}
curl -F "pdf=@a.pdf" -F "pdf=@b.pdf" http://localhost:5002/api/merge-pdf
# {"message":"Merged 2 PDFs successfully.", ..., "downloadUrl":"http://localhost:5002/api/download/merged_....pdf"}
```

**Run it together with the frontend** ([PDF-Frontend](https://github.com/NAVEEN04MKUMAR/PDF-Frontend)):

1. Start this backend first (`npm start`, port 5002).
2. In a second terminal, clone PDF-Frontend, run `npm install`, copy its `.env.example` to `.env` (it contains `VITE_API_URL=http://localhost:5002`) and run `npm run dev`.
3. Open `http://localhost:5173`. For example, the Repositories page calls `GET /api/get-repo` and shows "No repositories yet." on a fresh install.

The backend's `CLIENT_ORIGIN` and the frontend's `VITE_API_URL` are what link the two; both defaults already match.

**Troubleshooting**

- `Error: listen EADDRINUSE: address already in use :::5002` - another process uses port 5002. Stop it or set `PORT` in `.env` (and update the frontend's `VITE_API_URL` to match).
- The browser shows a CORS error - the frontend runs on an origin that is not in `CLIENT_ORIGIN` (for example Vite moved to port 5174 because 5173 was busy). Add that origin, comma-separated, and restart.
- `Only PDF files are allowed.` - the file must have a `.pdf` extension and a PDF content type.
- `413` responses - the file is larger than `MAX_UPLOAD_MB` (default 10).
- `downloadUrl` points to the wrong host behind a proxy - set `PUBLIC_BASE_URL`.

For full details see [Getting started](#getting-started).

## Features

- **Merge** 2 to 10 PDFs into one document.
- **Split** a PDF into one file per page.
- **Reorder** pages, or pick a subset of them, using a list of page indexes.
- **Annotate**: add a line of text to the last page.
- **Rewrite**: cover an area of the last page with a white box and write new text over it.
- **Erase**: cover an area of the last page with a white box. The text is hidden visually but stays in the file underneath.
- **Redact**: extract the text and replace the chosen terms, plus any amount that follows them, with `[REDACTED]`. The result is a new text-only PDF, so the original layout is not kept.
- **Convert to DOCX**: extract the text into a Word document with one paragraph per line. Images and layout are not kept.
- **Encrypt**: encrypt the whole file with AES-256-CBC. The key and IV are returned once and never stored on the server.
- **Decrypt**: decrypt a file produced by the encrypt endpoint, either uploaded again or referenced by the `downloadUrl` the encrypt call returned. Only this API's own download links and the configured Cloudinary account are accepted as `fileUrl`, so the endpoint cannot be used to make requests to arbitrary hosts (SSRF).
- **Optional Cloudinary storage**: set `CLOUDINARY_*` variables and every tool uploads its output to Cloudinary; leave them empty and files stay on the server.
- **Download**: `GET /api/download/:filename` serves generated files. File names are validated, so a request cannot reach files outside the outputs folder.
- **Mini version control**: create, list and delete repositories, track file snapshots, commit files to the active branch, and create, switch and delete branches.
- **Real-time messages**: Socket.IO sends new clients the shared starting text and broadcasts chat messages to all clients.

## Tech stack

| Area | Technology |
| --- | --- |
| Runtime / framework | Node.js, Express 4 |
| PDF editing | pdf-lib |
| Text extraction | pdfjs-dist (legacy build for Node) |
| DOCX generation | docx |
| Uploads | multer 2 (disk storage, file-type filters, size limits) |
| File storage | local disk, or Cloudinary (optional) |
| Real time | Socket.IO 4 |
| Config | dotenv |

## Project structure

```
.
├── server.js            # creates the HTTP server, attaches Socket.IO, starts listening
├── app.js               # Express app: CORS, body parsers, routes, error handling
├── websocket.js         # Socket.IO events
├── config/index.js      # all configuration read from environment variables
├── routes/
│   ├── pdfRoutes.js     # PDF tools + download route
│   └── vcsRoutes.js     # version-control routes
├── controllers/
│   ├── pdf/             # one controller per PDF tool
│   └── vcs/             # repositories, commits, branches
├── middleware/
│   ├── upload.js        # multer config (PDF-only and source-file uploaders)
│   └── errorHandler.js  # 404 + central error handler
├── utils/               # storage (local / Cloudinary), validation, PDF helpers, version-control store
└── storage/             # created at runtime and gitignored (uploads, outputs, vcs data)
```

## API reference

Base URL: `http://localhost:5002/api`. None of the endpoints require authentication; the API is meant for local use.

### PDF tools

All of them take `multipart/form-data` (except the JSON form of `/decrypt-pdf`). On success they return JSON with `message`, `filename`, `downloadUrl` and `storage` (`local` or `cloudinary`).

| Method | Path | Body (form fields) | Description |
| --- | --- | --- | --- |
| POST | `/merge-pdf` | `pdf` (2 to 10 files) | Merge PDFs in upload order |
| POST | `/splitpdf` | `file` | Split into single pages; returns a `files[]` array |
| POST | `/reorder-pdf` | `file`, `order` (JSON array of 0-based indexes, e.g. `[2,0,1]`) | Build a PDF from the given page order |
| POST | `/annotation-text-pdf` | `file`, `annotationtext`, optional `x`, `y`, `fontSize` | Add text to the last page |
| POST | `/rewrite-pdf` | `file`, `annotationtext`, optional `x`, `y`, `width`, `height`, `fontSize` | Cover an area and write new text over it |
| POST | `/erase-pdf` | `file`, optional `x`, `y`, `width`, `height` | Cover an area with white |
| POST | `/redaction-pdf` | `file`, `redactionitems` (JSON array of terms) | Text-only PDF with the terms redacted |
| POST | `/converttodocx` | `file` | Extract the text into a `.docx` file |
| POST | `/encrypt-pdf` | `file` | AES-256-CBC encrypted `.pdf.enc` file; returns `keyHex` and `ivHex` |
| POST | `/decrypt-pdf` | form `file` (the `.pdf.enc`), `keyHex`, `ivHex` - or JSON `{ fileUrl, keyHex, ivHex }` | Decrypt a file from `/encrypt-pdf`; returns the PDF's `downloadUrl` |
| POST | `/upload` | `file` | Save a PDF on the server and return its stored name |
| GET | `/download/:filename` | none | Download a generated file |

Coordinates are in PDF points, measured from the bottom-left corner of the page. Only `.pdf` files are accepted, up to `MAX_UPLOAD_MB` each.

Besides `/decrypt-pdf`, an encrypted file can also be decrypted offline:

```bash
openssl enc -d -aes-256-cbc -K <keyHex> -iv <ivHex> -in file.pdf.enc -out file.pdf
```

### Version control

Repository and branch names may only contain letters, digits, `_` and `-`.

| Method | Path | Body | Description |
| --- | --- | --- | --- |
| POST | `/create-repo` | JSON `{ reponame, description }` | Create a repository (`409` if it already exists) |
| GET | `/get-repo` | none | List repositories with their metadata |
| DELETE | `/delete-repo/:reponame` | none | Delete a repository |
| POST | `/file-upload` | form `file` | Store a snapshot of a file under its SHA-1 content hash |
| POST | `/file-commit` | form `file`, optional `message` | Commit a file to the active branch |
| GET | `/file-commit-history` | optional `?branch=name` | List commits, oldest first |
| POST | `/branch-create` | JSON `{ branchname }` | Create a branch from the active branch |
| POST | `/branch-change` | JSON `{ branchname }` | Switch the active branch |
| GET | `/getbranches` | none | List branches and the active branch |
| POST | `/branch-delete` | JSON `{ branchname }` | Delete a branch (the active branch cannot be deleted) |

The version-control endpoints accept `.html`, `.htm`, `.css`, `.js`, `.jsx`, `.ts`, `.tsx`, `.json`, `.md` and `.txt` files of up to 1 MB.

### Other

| Method | Path | Description |
| --- | --- | --- |
| GET | `/health` | Health check |

### Errors

Errors return JSON in the form `{ "message": "..." }` with the matching status code: `400` for invalid input or a file that is not a valid PDF, `404` when something is not found, `409` for a conflict, `413` when a file is too large, `422` when a PDF has no extractable text, and `500` for unexpected errors.

### Socket.IO events

| Direction | Event | Payload |
| --- | --- | --- |
| server → client | `receive-initial-text` | `{ text }`, sent when a client connects |
| client → server | `sendmessage` | any message |
| server → all clients | `received message` | the message that was sent |

## Getting started

### Prerequisites

- Node.js 18 or newer (tested on Node 24)
- npm

### Install and run

```bash
git clone https://github.com/NAVEEN04MKUMAR/PDF-Backend.git
cd PDF-Backend
npm install
cp .env.example .env      # optional; every variable has a default
npm run dev               # auto-restart with nodemon
# or
npm start
```

Example request:

```bash
curl -F "pdf=@a.pdf" -F "pdf=@b.pdf" http://localhost:5002/api/merge-pdf
```

### Environment variables

| Name | Description | Default / example |
| --- | --- | --- |
| `PORT` | HTTP and Socket.IO port | `5002` |
| `CLIENT_ORIGIN` | Allowed browser origin(s), comma-separated; `*` allows any origin (`CORS_ORIGIN` is still accepted) | `http://localhost:5173,https://your-frontend.example.com` |
| `PUBLIC_BASE_URL` | Base URL used in download links, for use behind a proxy | the request host |
| `MAX_UPLOAD_MB` | Maximum PDF upload size | `10` |
| `STORAGE_DIR` | Folder for uploads, outputs and version-control data | `./storage` (OS temp folder on Vercel) |
| `CLOUDINARY_CLOUD_NAME` | Optional. Cloudinary cloud name | `your-cloud-name` |
| `CLOUDINARY_API_KEY` | Optional. Cloudinary API key | `your-api-key` |
| `CLOUDINARY_API_SECRET` | Optional. Cloudinary API secret | `your-api-secret` |
| `CLOUDINARY_FOLDER` | Optional. Folder for generated files in Cloudinary | `pdf-toolkit` |

No database is required. Cloudinary is used only when all three `CLOUDINARY_*` credentials are set.

### Deploying (serverless notes)

This repository does not include a `vercel.json`. `app.js` exports the Express app, so it can be wrapped by a serverless function (for example on Vercel), but keep these limits in mind:

- The filesystem is read-only except the temp folder. When the `VERCEL` variable is present the API stores files under the OS temp folder, which is wiped between invocations, so local `downloadUrl`s and version-control data do not persist. Configure Cloudinary so generated files survive.
- Request bodies are limited (about 4.5 MB on Vercel), which caps the upload size below `MAX_UPLOAD_MB`.
- Socket.IO needs a long-running server; it does not work on serverless functions. For the full feature set, run `npm start` on a host with a persistent process (for example Render or a VM).

## What I learned

- Organising an Express app into routes, controllers, middleware and config, with one error handler so every request gets exactly one response.
- Working with binary files in Node: multer disk storage, `Buffer`s, and editing PDFs with pdf-lib (copying pages, drawing text and shapes, embedding fonts).
- Extracting text with pdf.js and generating Word documents with `docx`.
- Using Node's `crypto` module for symmetric encryption and decryption (AES-256-CBC, random key and IV).
- Uploading generated files to Cloudinary with streams, and keeping the cloud storage optional behind environment variables.
- Preventing server-side request forgery: a URL parameter is only fetched when it points to an allowed host.
- Common security problems and how to fix them: command injection from `exec` with user input, path traversal through file names, unsafe upload names, and prototype pollution through object keys.
- Real-time communication with Socket.IO.

## Optimization ideas

**Performance**
- `POST /splitpdf` saves or uploads one page at a time in a `for` loop; with Cloudinary enabled the uploads could run in parallel with a small concurrency limit (for example 3-4 at once).
- Every tool reads the whole upload into memory and runs pdf-lib / pdf.js on the main thread, so one large PDF blocks other requests and Socket.IO. Moving that work to a worker pool (for example `piscina`) would keep the server responsive.
- Serve `GET /api/download/:filename` with `Cache-Control` headers, since generated file names are unique and never change.

**Security**
- Add `helmet` for standard security headers and `express-rate-limit` on the upload routes, because every tool is unauthenticated and does CPU-heavy work.
- Cap the page count per request: splitting a very large PDF writes one output file per page.

**Code quality**
- Add Supertest tests that post small generated PDFs (like the `a.pdf` / `b.pdf` merge above) to each route, plus ESLint and Prettier.
- Validate request bodies (`order`, `redactionitems`, coordinates) with one shared schema library such as zod or joi instead of hand-written checks.

**DevOps**
- A GitHub Actions workflow running `npm ci`, lint and the tests on every push.
- A `Dockerfile` (the `storage/` folder as a volume) so the API, including Socket.IO, can run on Render or Railway with a persistent process.

## Possible improvements

- Add automated tests with Jest and Supertest, and a CI workflow.
- Let users choose the page for annotate, erase and rewrite (they always use the last page now), and redact in place instead of producing a text-only PDF.
- Add authentication and per-user storage, and delete old generated files on a schedule.
- Save version-control data in a database, or write JSON files atomically, so that concurrent requests are handled safely.
- Make the route names consistent (for example `/pdf/merge` and `/pdf/split`) once the frontend is updated.
