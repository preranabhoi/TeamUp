# TeamUp – Find Your Project Teammates (Backend API)

A clean, modular MERN stack backend for **TeamUp**, a student collaboration platform where students can register, publish project ideas, explore and search projects by title or required skills, filter by category, submit join requests, manage applications, and receive email notifications.

---

## Technology Stack

- **Runtime:** Node.js (ES Modules)
- **Framework:** Express.js
- **Database:** MongoDB (MongoDB Atlas or local MongoDB) with Mongoose ODM
- **Authentication:** JSON Web Tokens (`jsonwebtoken`) + `bcryptjs` password hashing
- **Validation:** Zod (`zod`)
- **Email:** Nodemailer (`nodemailer`) via SMTP
- **Security & Middleware:** `helmet`, `cors`, `express-rate-limit`, `dotenv`

---

## Folder Structure

```text
server/
  config/
    db.js                  # MongoDB connection setup
    mail.js                # Nodemailer SMTP transporter configuration
  controllers/
    authController.js      # Register, login, and current-user profile
    projectController.js   # Project CRUD, search, filter, and pagination
    requestController.js   # Join requests, review, capacity & auto-close logic
  middleware/
    authMiddleware.js      # JWT Bearer token verification
    errorMiddleware.js     # 404 handler and centralized error handler
  models/
    User.js                # Student account schema + bcrypt password hashing
    Project.js             # Project schema + categories and status enum
    JoinRequest.js         # Join request schema + unique (project, applicant) index
  routes/
    authRoutes.js          # /api/auth routes + rate limiting
    projectRoutes.js       # /api/projects routes
    requestRoutes.js       # /api/requests routes
  services/
    emailService.js        # HTML email templates & notification triggers
  utils/
    generateToken.js       # JWT creation helper (1d expiration)
    sendEmail.js           # Safe email sender (logs warning if SMTP missing)
  validators/
    authValidator.js       # Zod schemas for register & login
    projectValidator.js    # Zod schemas for create & update project
    requestValidator.js    # Zod schemas for join request & status updates
  scripts/
    seed.js                # Seeds sample users, 6 projects, and join requests
  .env.example             # Environment variable template
  .gitignore
  package.json
  postman_collection.json  # Importable Postman collection
  README.md
  server.js                # Express app entry point
```

---

## Installation & Setup

### 1. Prerequisites
- Node.js v18+ (tested on Node v24)
- A MongoDB Atlas cluster URI (or local MongoDB instance)
- Optional: SMTP credentials (e.g., Mailtrap, Gmail App Password, or Ethereal) for email notifications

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
```

> **Note on Email:** If `SMTP_HOST`, `SMTP_USER`, or `SMTP_PASS` are omitted, the backend logs a development warning and skips sending emails without failing any API requests.

### 4. Seed Sample Data (Optional)
Populate the database with 4 sample students, 6 projects across all categories, and sample join requests:

```bash
npm run seed
```

Sample accounts created by the seed script (all share password `Password123!`):
- `aarav@teamup.dev`
- `maya@teamup.dev`
- `rohan@teamup.dev`
- `priya@teamup.dev`

### 5. Start the Backend
Development mode (auto-reload with `node --watch`):
```bash
npm run dev
```

Production mode:
```bash
npm start
```

Verify the server is running:
`GET http://localhost:5000/api/health`

---

## Database Structure

### 1. `User`
- `name` (String, required)
- `email` (String, required, unique, lowercase)
- `password` (String, required, hashed with bcryptjs, `select: false`)
- `skills` (Array of Strings)
- `bio` (String, optional)
- `createdAt`, `updatedAt` (Timestamps)

### 2. `Project`
- `title` (String, required)
- `description` (String, required)
- `category` (Enum: `Technology`, `Business`, `Design`, `Research`, `Social Impact`, `Other`)
- `requiredSkills` (Array of Strings)
- `creator` (ObjectId ref `User`, required)
- `teamSize` (Number, required, min `2` — includes the creator)
- `status` (Enum: `Open`, `Closed`, default `Open`)
- `createdAt`, `updatedAt` (Timestamps)

### 3. `JoinRequest`
- `project` (ObjectId ref `Project`, required)
- `applicant` (ObjectId ref `User`, required)
- `message` (String, required)
- `status` (Enum: `Pending`, `Accepted`, `Rejected`, default `Pending`)
- `createdAt`, `updatedAt` (Timestamps)
- **Compound Unique Index:** `{ project: 1, applicant: 1 }` prevents duplicate applications to the same project.

---

## Authentication Instructions

Protected endpoints require a JWT passed in the `Authorization` header:

```text
Authorization: Bearer <your_jwt_token>
```

Tokens are issued upon `POST /api/auth/register` and `POST /api/auth/login` with a `1d` (1 day) expiration. The backend always derives the acting user from the verified JWT—never from a user ID sent in the request body.

---

## API Endpoint Documentation

### Health Check

#### `GET /api/health`
Response (`200`):
```json
{
  "success": true,
  "message": "TeamUp backend API is running",
  "timestamp": "2026-12-01T12:00:00.000Z"
}
```

---

### Authentication (`/api/auth`)

#### `POST /api/auth/register` *(Rate limited)*
Request body:
```json
{
  "name": "Aarav Sharma",
  "email": "aarav@example.com",
  "password": "Password123!",
  "skills": ["React", "Node.js"],
  "bio": "Full-stack student developer"
}
```
Response (`201`):
```json
{
  "success": true,
  "message": "User registered successfully",
  "token": "<jwt_token>",
  "user": {
    "_id": "674c...",
    "name": "Aarav Sharma",
    "email": "aarav@example.com",
    "skills": ["React", "Node.js"],
    "bio": "Full-stack student developer",
    "createdAt": "2026-12-01T12:00:00.000Z"
  }
}
```

#### `POST /api/auth/login` *(Rate limited)*
Request body:
```json
{
  "email": "aarav@example.com",
  "password": "Password123!"
}
```
Response (`200`): Returns `{ success, message, token, user }`.

#### `GET /api/auth/me` *(Protected)*
Response (`200`):
```json
{
  "success": true,
  "user": {
    "_id": "674c...",
    "name": "Aarav Sharma",
    "email": "aarav@example.com",
    "skills": ["React", "Node.js"],
    "bio": "Full-stack student developer"
  }
}
```

---

### Projects (`/api/projects`)

#### `POST /api/projects` *(Protected)*
Request body:
```json
{
  "title": "CampusRide",
  "description": "Student carpooling app for daily university commutes.",
  "category": "Technology",
  "requiredSkills": ["React", "Node.js", "MongoDB"],
  "teamSize": 3
}
```
Response (`201`): Returns `{ success, message, project }`.

#### `GET /api/projects` *(Public)*
Query parameters:
- `search` — Matches project `title` or `requiredSkills` (case-insensitive)
- `category` — Exact category filter (`Technology`, `Business`, `Design`, `Research`, `Social Impact`, `Other`)
- `status` — `Open` or `Closed`
- `page` — Page number (default `1`)
- `limit` — Results per page (default `10`, max `50`)

Example: `GET /api/projects?search=react&category=Technology&page=1&limit=10`

Response (`200`):
```json
{
  "success": true,
  "projects": [ ... ],
  "pagination": {
    "total": 1,
    "page": 1,
    "limit": 10,
    "totalPages": 1
  }
}
```

#### `GET /api/projects/:id` *(Public)*
Response (`200`): Returns project details including `creator` (without password), `currentTeamSize`, and `availableSpots`.

#### `PUT /api/projects/:id` *(Protected — Creator only)*
Request body (any updatable fields):
```json
{
  "title": "CampusRide v2",
  "teamSize": 4
}
```
Response (`200`): Returns `{ success, message, project }`.

#### `DELETE /api/projects/:id` *(Protected — Creator only)*
- Blocked with `400` if the project already has `Accepted` team members.
- Removes pending/rejected applications before deleting the project.

---

### Join Requests (`/api/requests`) — *All Protected*

#### `POST /api/requests`
Submit an application to an `Open` project. Sends Email 1 to the creator if SMTP is configured.
Request body:
```json
{
  "projectId": "674c...",
  "message": "I have experience with React and would love to help build the UI."
}
```
Response (`201`): Returns `{ success, message, request }`.

#### `GET /api/requests/mine`
Returns all join requests submitted by the authenticated student, including populated `project` and `project.creator`.

#### `GET /api/requests/project/:projectId` *(Creator only)*
Returns all applications for the project with applicant `name`, `email`, `skills`, `bio`, `message`, and `status`.

#### `PATCH /api/requests/:requestId/status` *(Creator only)*
Accept or reject a `Pending` request.
- Counts `1 (creator) + accepted requests` against `project.teamSize`.
- Rejects acceptance with `400` if the project is already at capacity.
- Automatically sets project `status` to `"Closed"` when the team reaches `teamSize`.
- Sends Email 2 (Accepted) or Email 3 (Rejected) to the applicant.

Request body:
```json
{
  "status": "Accepted"
}
```
Response (`200`):
```json
{
  "success": true,
  "message": "Application accepted successfully",
  "request": { ... },
  "projectStatus": "Open"
}
```

---

## Testing Guide

1. **Postman:** Import `postman_collection.json` into Postman. Run **Register Student** or **Login Student**, copy the returned `token` into the collection `token` variable, and execute the requests in order.
2. **Automated End-to-End Verification:** Start the server (`npm run dev`) with MongoDB running, then run the full API workflow checks (registration, login, search/filters, duplicate prevention, authorization checks, capacity auto-close, and email hooks).
