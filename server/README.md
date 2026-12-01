# TeamUp – Find Your Project Teammates (Backend API)

A clean, modular MERN stack backend for **TeamUp**, featuring JWT authentication, project discovery, join-request management, **Nodemailer SMTP email delivery**, **authorized Project Workspaces**, **GitHub App repository collaboration**, **Socket.IO real-time team chat**, **secure Multer file sharing**, and **persistent real-time notifications**.

---

## Technology Stack

- **Runtime:** Node.js (ES Modules)
- **Framework:** Express.js + Node `http.Server`
- **Database:** MongoDB + Mongoose ODM
- **Real-time:** Socket.IO (`socket.io`) with JWT handshake authentication
- **File Uploads:** Multer (`multer`) with local storage outside Express static directories
- **Authentication:** JSON Web Tokens (`jsonwebtoken`) + `bcryptjs`
- **Validation:** Zod (`zod`)
- **Email:** Nodemailer (`nodemailer`) via SMTP
- **GitHub Integration:** GitHub App OAuth + GitHub REST API (`AES-256-GCM` encrypted tokens at rest)
- **Security:** `helmet`, `cors`, `express-rate-limit`, `dotenv`

---

## Folder Structure

```text
server/
  config/
    db.js                     # MongoDB connection
    mail.js                   # Nodemailer transporter, TLS/Gmail support & SMTP diagnostics
  controllers/
    authController.js         # Register, login, /me, /profile
    chatController.js         # Paginated chat message history
    fileController.js         # Upload, list, secure download & delete project files
    githubController.js       # GitHub App OAuth connect, callback, status, disconnect
    notificationController.js # Notification list, unread count, mark read/all read
    projectController.js      # Project CRUD, search, filter, pagination
    requestController.js      # Join requests, accept/reject, email & notifications
    workspaceController.js    # Authorized workspace, GitHub invite & refresh
  middleware/
    authMiddleware.js         # JWT Bearer token verification
    errorMiddleware.js        # 404 & centralized error handling
    uploadMiddleware.js       # Multer validation (10 MB max, extension + MIME allowlist)
    workspaceAuthMiddleware.js# Restricts workspace/chat/files to creator & accepted members
  models/
    ChatMessage.js            # Project chat messages indexed by (project, createdAt)
    GitHubInvitation.js       # Tracks GitHub collaborator invitation status
    JoinRequest.js            # Join requests with unique (project, applicant) index
    Notification.js           # Persistent notifications indexed by recipient
    Project.js                # Project details + optional GitHub repo metadata
    ProjectFile.js            # Shared file metadata (storagePath never exposed to clients)
    User.js                   # Student profile + GitHub username + encrypted GitHub token
  routes/
    authRoutes.js
    githubRoutes.js
    notificationRoutes.js
    projectRoutes.js
    requestRoutes.js
  services/
    emailService.js           # HTML email templates & notification triggers
    githubService.js          # GitHub App OAuth & REST API client
    notificationService.js    # Persists notifications in MongoDB & emits Socket.IO events
    storageService.js         # Local uploads/ abstraction & path-traversal protection
  sockets/
    index.js                  # Shared HTTP Socket.IO server + JWT handshake auth
    chatSocket.js             # chat:join, chat:send with MongoDB membership verification
    notificationSocket.js     # Joins user:<userId> personal room
  scripts/
    seed.js                   # Seeds sample users, projects, and requests
    testEmail.js              # Verifies SMTP connection and sends a real test email
  uploads/                    # Local file storage (gitignored, never statically served)
  utils/
    crypto.js                 # AES-256-GCM encryption for GitHub tokens
    generateToken.js          # 1-day JWT helper
    githubRepoParser.js       # Parses & validates github.com URLs
    githubState.js            # Signed single-use CSRF state for GitHub OAuth
    sendEmail.js              # Safe email sender returning Email Sent/Failed/SMTP Not Configured
  validators/
    authValidator.js
    githubValidator.js
    projectValidator.js
    requestValidator.js
  .env.example
  .gitignore
  package.json
  postman_collection.json
  README.md
  server.js
```

---

## Environment Variables & SMTP Setup

Copy `.env.example` to `.env`:

```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/teamup
JWT_SECRET=your_long_random_jwt_secret
CLIENT_URL=http://localhost:5173

# SMTP (e.g., Gmail App Password: smtp.gmail.com, port 587, SMTP_SECURE=false)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_16_char_app_password
EMAIL_FROM=TeamUp <your_email@gmail.com>
APP_URL=http://localhost:5173
TEST_EMAIL_TO=recipient@example.com

# Optional GitHub App (for automatic collaborator invites)
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
GITHUB_CALLBACK_URL=http://localhost:5000/api/github/callback
GITHUB_TOKEN_ENCRYPTION_KEY=
```

### Testing SMTP Email Delivery
Run the built-in SMTP verification and test-email script:
```bash
npm run test:email
# Or specify a recipient directly:
npm run test:email -- recipient@example.com
```
- Diagnoses missing env variables, invalid credentials (`EAUTH`), timeouts, unreachable hosts, and port/TLS mismatches without logging `SMTP_PASS`.
- Join request APIs return an explicit `emailStatus` (`"Email Sent"`, `"Email Failed"`, or `"SMTP Not Configured"`). Email failures never crash the server or roll back saved MongoDB data.

---

## Socket.IO Architecture & Events

Socket.IO attaches to the same Express HTTP server (`http.createServer(app)`) in `server.js` and authenticates every connection via JWT (`socket.handshake.auth.token` or `Authorization: Bearer <token>`).

- **Personal Notification Room:** `user:<userId>` (joined automatically on connect)
  - Server → Client: `notification:new` (`{ notification }`)
- **Project Chat Room:** `project:<projectId>` (verified in MongoDB against `Project.creator` or `Accepted` `JoinRequest` on both `chat:join` and every `chat:send`)
  - Client → Server: `chat:join` (`{ projectId }`)
  - Client → Server: `chat:send` (`{ projectId, message }`) — max 2000 chars, non-empty, sender always derived from verified JWT
  - Server → Client: `chat:connected`, `chat:message`, `chat:error`

---

## File Sharing Storage & Security

Uploaded files are saved under `server/uploads/<projectId>/<uuid>.<ext>`:
- `uploads/` is **not** served via `express.static` and is excluded from Git.
- Files are validated by both extension and MIME type (`PDF`, `DOC`, `DOCX`, `PPT`, `PPTX`, `XLS`, `XLSX`, `TXT`, `PNG`, `JPG`, `JPEG`, `WEBP`), max **10 MB**.
- Downloads stream through `GET /api/projects/:projectId/files/:fileId/download` after verifying workspace membership and resolving paths safely inside `UPLOADS_ROOT`.
- Storage logic is isolated in `services/storageService.js` so Amazon S3 or Cloudinary can be swapped in later.

---

## New & Updated API Endpoints

- **Chat History:**
  - `GET /api/projects/:projectId/messages?page=1&limit=30` *(Creator or Accepted Member)*
- **File Sharing:**
  - `POST /api/projects/:projectId/files` *(Creator or Accepted Member, multipart `file`)*
  - `GET /api/projects/:projectId/files` *(Creator or Accepted Member)*
  - `GET /api/projects/:projectId/files/:fileId/download` *(Creator or Accepted Member)*
  - `DELETE /api/projects/:projectId/files/:fileId` *(Uploader or Creator)*
- **Notifications:**
  - `GET /api/notifications?page=1&limit=15` *(Authenticated user)*
  - `GET /api/notifications/unread-count` *(Authenticated user)*
  - `PATCH /api/notifications/:id/read` *(Recipient only)*
  - `PATCH /api/notifications/read-all` *(Authenticated user)*

---

## Running & Testing

```bash
cd TeamUp/server
npm install
npm run seed        # Optional sample data
npm run test:email  # Verify SMTP connectivity & send test email
npm run dev         # Start Express + Socket.IO server on port 5000
```
