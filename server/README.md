# TeamUp – Find Your Project Teammates (Backend API)

A clean, modular MERN stack backend for **TeamUp**, a student collaboration platform featuring JWT authentication, project discovery, join-request management, email notifications, **authorized Project Workspaces**, and **GitHub App repository collaboration**.

---

## Technology Stack

- **Runtime:** Node.js (ES Modules)
- **Framework:** Express.js
- **Database:** MongoDB (MongoDB Atlas or local MongoDB) with Mongoose ODM
- **Authentication:** JSON Web Tokens (`jsonwebtoken`) + `bcryptjs` password hashing
- **Validation:** Zod (`zod`)
- **Email:** Nodemailer (`nodemailer`) via SMTP
- **GitHub Integration:** GitHub App OAuth + GitHub REST API (`AES-256-GCM` encrypted tokens at rest via `node:crypto`)
- **Security & Middleware:** `helmet`, `cors`, `express-rate-limit`, `dotenv`

---

## Folder Structure

```text
server/
  config/
    db.js                     # MongoDB connection setup
    mail.js                   # Nodemailer SMTP transporter configuration
  controllers/
    authController.js         # Register, login, profile (/me, /profile)
    githubController.js       # GitHub App OAuth connect, callback, status, disconnect
    projectController.js      # Project CRUD, search, filter, pagination (omits private repo URLs)
    requestController.js      # Join requests, review, capacity & auto-close logic
    workspaceController.js    # Authorized workspace, GitHub invite, refresh & manual fallback
  middleware/
    authMiddleware.js         # JWT Bearer token verification
    errorMiddleware.js        # 404 handler and centralized error handler
    workspaceAuthMiddleware.js# Restricts workspace access to creator + accepted members
  models/
    User.js                   # Student profile + GitHub username + encrypted GitHub token
    Project.js                # Project schema + optional GitHub repo metadata
    JoinRequest.js            # Join request schema + unique (project, applicant) index
    GitHubInvitation.js       # Tracks GitHub collaborator invitation status per project+member
  routes/
    authRoutes.js             # /api/auth routes + rate limiting
    githubRoutes.js           # /api/github OAuth & status routes
    projectRoutes.js          # /api/projects + workspace & GitHub invite routes
    requestRoutes.js          # /api/requests routes
  services/
    emailService.js           # HTML email templates & notification triggers
    githubService.js          # GitHub App OAuth & REST API client
  utils/
    crypto.js                 # AES-256-GCM encryption/decryption for GitHub tokens
    generateToken.js          # JWT creation helper (1d expiration)
    githubRepoParser.js       # Validates github.com URLs and extracts owner/repo
    githubState.js            # Signed single-use CSRF state for GitHub OAuth
    sendEmail.js              # Safe email sender (logs warning if SMTP missing)
  validators/
    authValidator.js          # Zod schemas for register, login & profile update
    githubValidator.js        # Zod schemas for GitHub collaborator invites & status refresh
    projectValidator.js       # Zod schemas for create & update project
    requestValidator.js       # Zod schemas for join request & status updates
  scripts/
    seed.js                   # Seeds sample users, 6 projects, and join requests
  .env.example                # Environment variable template
  .gitignore
  package.json
  postman_collection.json     # Importable Postman collection
  README.md
  server.js                   # Express app entry point
```

---

## Installation & Setup

### 1. Prerequisites
- Node.js v18+ (tested on Node v24)
- MongoDB Atlas URI (or local MongoDB instance)
- Optional: SMTP credentials for email notifications
- Optional: GitHub App credentials for automatic GitHub collaborator invitations

### 2. Install Dependencies
```bash
cd server
npm install
```

### 3. Configure Environment Variables
Copy `.env.example` to `.env` and fill in your values:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_jwt_secret
CLIENT_URL=http://localhost:5173
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_smtp_username
SMTP_PASS=your_smtp_password
EMAIL_FROM=TeamUp <no-reply@teamup.local>
APP_URL=http://localhost:5173
GITHUB_CLIENT_ID=
GITHUB_CLIENT_SECRET=
GITHUB_CALLBACK_URL=http://localhost:5000/api/github/callback
GITHUB_TOKEN_ENCRYPTION_KEY=
```

> **Note:** If SMTP or GitHub App variables are left blank, TeamUp continues to work normally and automatically switches GitHub invitations to the **Manual Action Required** fallback workflow.

### 4. GitHub App Setup Instructions (Optional Automatic Invites)
1. Go to **GitHub → Settings → Developer settings → GitHub Apps → New GitHub App**.
2. Set **Callback URL** to `http://localhost:5000/api/github/callback` (matching `GITHUB_CALLBACK_URL`).
3. Enable **Request user authorization (OAuth) during installation** if desired.
4. Under **Repository permissions**, grant:
   - **Administration:** `Read and write` *(required to invite collaborators via `PUT /repos/{owner}/{repo}/collaborators/{username}`)*
   - **Metadata:** `Read-only`
5. Generate a **Client Secret**, copy the **Client ID** and **Client Secret** into `server/.env`.
6. Generate a 32-byte hex key for `GITHUB_TOKEN_ENCRYPTION_KEY`, e.g.:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```

### 5. Seed & Start the Backend
```bash
npm run seed   # Optional: seeds 4 students, 6 projects, and 2 join requests
npm run dev    # Auto-reload with node --watch server.js
npm start      # Standard production start
```

Sample seeded accounts (all share password `Password123!`):
- `aarav@teamup.dev` (`@aarav-sharma`)
- `maya@teamup.dev` (`@maya-patel`)
- `rohan@teamup.dev` (`@rohan-verma`)
- `priya@teamup.dev` (`@priya-nair`)

---

## Database Structure

- **User**: `name`, `email`, `password` (`select: false`), `skills`, `bio`, `githubUsername`, `githubConnected`, `githubConnectedAt`, `githubAccessTokenEncrypted` (`select: false`), timestamps.
- **Project**: `title`, `description`, `category`, `requiredSkills`, `creator`, `teamSize`, `status` (`Open` | `Closed`), `githubRepoUrl`, `githubRepoOwner`, `githubRepoName`, timestamps.
- **JoinRequest**: `project`, `applicant`, `message`, `status` (`Pending` | `Accepted` | `Rejected`), compound unique index `(project, applicant)`, timestamps.
- **GitHubInvitation**: `project`, `member`, `invitedBy`, `githubUsername`, `invitationId`, `invitationStatus` (`Not Invited` | `Invitation Pending` | `Already Collaborator` | `Invitation Accepted` | `Invitation Failed` | `Manual Action Required`), `lastError`, `invitedAt`, compound unique index `(project, member)`, timestamps.

---

## API Endpoint Documentation

### Health & Auth
- `GET /api/health` — Public health check
- `POST /api/auth/register` — Register student (accepts optional `githubUsername`)
- `POST /api/auth/login` — Log in & receive 1-day JWT
- `GET /api/auth/me` *(Protected)* — Current user profile
- `PUT /api/auth/profile` *(Protected)* — Update `name`, `skills`, `bio`, and `githubUsername`

### Projects & Workspaces
- `GET /api/projects` *(Public)* — Search (`title`, `requiredSkills`), filter (`category`, `status`), paginate (`page`, `limit`). **Omits** `githubRepoUrl`, `githubRepoOwner`, and `githubRepoName`.
- `GET /api/projects/:id` *(Public)* — Public project details. **Omits** private workspace repository fields.
- `POST /api/projects` *(Protected)* — Create project (supports optional `githubRepoUrl` on `github.com`).
- `PUT /api/projects/:id` *(Protected — Creator only)* — Update project details including `githubRepoUrl`.
- `DELETE /api/projects/:id` *(Protected — Creator only)* — Delete project (blocked if accepted members exist).
- `GET /api/projects/:projectId/workspace` *(Protected — Creator or Accepted Member only)* — Returns workspace project details, creator, teamMembers, `githubRepoUrl`, `currentUserRole` (`creator` | `member`), GitHub connection status, and member invitation status.

### GitHub OAuth & Collaboration
- `GET /api/github/connect` *(Protected)* — Generates signed CSRF state and returns `{ authorizeUrl }` for GitHub App user authorization.
- `GET /api/github/callback` — Verifies CSRF state, exchanges code for token, stores AES-256-GCM encrypted token, and redirects back to frontend.
- `GET /api/github/status` *(Protected)* — Returns `{ configured, githubConnected, githubUsername, githubConnectedAt }`.
- `DELETE /api/github/disconnect` *(Protected)* — Clears stored GitHub connection and encrypted token.
- `POST /api/projects/:projectId/github/invite` *(Protected — Creator only)* — Invites an `Accepted` TeamUp member to the project's GitHub repository (`PUT /repos/{owner}/{repo}/collaborators/{username}` with `push` access) or records `Manual Action Required` when GitHub App is not configured.
- `POST /api/projects/:projectId/github/refresh` *(Protected — Creator or Accepted Member)* — Refreshes collaborator acceptance status from GitHub REST API.

### Join Requests (`/api/requests` — *All Protected*)
- `POST /api/requests` — Apply to an `Open` project (+ Email 1)
- `GET /api/requests/mine` — View logged-in student's applications
- `GET /api/requests/project/:projectId` *(Creator only)* — View project applicants
- `PATCH /api/requests/:requestId/status` *(Creator only)* — Accept/Reject request, enforce team capacity, auto-close when full (+ Email 2/3)
