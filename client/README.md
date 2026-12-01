# TeamUp – Frontend Client (React + Vite)

This is the React.js frontend for **TeamUp – Find Your Project Teammates**, integrated with the Express + MongoDB + Socket.IO backend in `../server`.

---

## Technology Stack

- **React 18** + **Vite**
- **React Router DOM** for public and protected routes
- **Axios** with JWT request/response interceptors and multipart file upload progress
- **Socket.IO Client (`socket.io-client`)** for real-time project chat and live notifications
- **Lucide React** for icons
- **React Context API** (`AuthContext`, `ToastContext`, `SocketContext`, `NotificationContext`)

---

## Setup & Installation

### 1. Install Dependencies
```bash
cd client
npm install
```

### 2. Configure Environment Variables
Create `client/.env` (see `.env.example`):

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

Make sure `server/.env` includes `CLIENT_URL=http://localhost:5173`. Never store JWT, SMTP, or GitHub secrets in frontend environment variables.

### 3. Run in Development & Production
Start the backend (`cd server && npm run dev`), then start the frontend:

```bash
cd client
npm run dev      # Dev server at http://localhost:5173
npm run build    # Production bundle in dist/
npm run preview  # Preview production bundle
```

---

## Collaboration Features

- **Project Workspace (`/projects/:projectId/workspace`):** Restricted to project creators and accepted members with 5 tabs:
  1. **Overview** — Description, required skills, creator info, team members, capacity progress, and status
  2. **Team Members** — Member profiles, skills, GitHub usernames, and roles
  3. **GitHub Repository** — Linked repository details, collaborator invitations, status refresh, and manual fallback
  4. **Chat** — Real-time Socket.IO team messaging (`ChatWindow`, `ChatHeader`, `ChatMessage`, `ChatInput`) with connection status, chronological history pagination, and auto-scroll
  5. **Files** — Secure upload (`FileUpload` with 10 MB / extension validation & progress bar), list (`FileList`, `FileCard`), authenticated download, and creator/uploader deletion
- **In-App Notifications:** Live `NotificationBell` & `NotificationDropdown` in the `Navbar` plus a full paginated `/notifications` page backed by MongoDB and Socket.IO `notification:new` events.
