# TeamUp – Frontend Client (React + Vite)

This is the React.js frontend for **TeamUp – Find Your Project Teammates**, integrated with the Express + MongoDB backend in `../server`.

---

## Technology Stack

- **React 18** + **Vite**
- **React Router DOM** for client-side routing and protected routes
- **Axios** with request/response interceptors for JWT authentication
- **Lucide React** for icons
- **React Context API** for global authentication and toast notifications
- **Modular CSS** (`global.css`, `auth.css`, `dashboard.css`, `projects.css`)

---

## Setup & Installation

### 1. Install Dependencies
```bash
cd client
npm install
```

### 2. Configure Environment Variables
Create a `.env` file in `client/` (see `.env.example`):

```env
VITE_API_URL=http://localhost:5000/api
```

Make sure the backend `server/.env` has `CLIENT_URL=http://localhost:5173` so CORS permits requests from the Vite dev server.

### 3. Run in Development
Start the backend first (`cd server && npm run dev`), then start the frontend:

```bash
cd client
npm run dev
```

The frontend runs at `http://localhost:5173`.

### 4. Production Build & Preview
```bash
npm run build
npm run preview
```

---

## Implemented Pages

- **Landing (`/`)** — Hero, How It Works, Features, and quick links to Explore/Register
- **Login (`/login`) & Register (`/register`)** — JWT auth with client-side validation & skill chips
- **Dashboard (`/dashboard`)** — Live user project/application statistics and recent projects
- **Explore Projects (`/explore`)** — Debounced search (title & skills), category pills, status filter, pagination
- **Create Project (`/projects/create`)** — Validated form with multi-skill tags
- **Project Details (`/projects/:id`)** — Full overview, team capacity, Request to Join modal, creator Edit/Delete actions
- **My Projects (`/my-projects`)** — Manage projects created by the logged-in user
- **Manage Requests (`/projects/:projectId/requests`)** — Creator review queue with Accept/Reject confirmation & auto-close capacity sync
- **My Applications (`/my-applications`)** — Track submitted join requests (`Pending`, `Accepted`, `Rejected`)
- **Profile (`/profile`)** — View account info, skills, bio, and sign out
