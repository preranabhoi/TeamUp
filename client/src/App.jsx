import { useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import { SocketProvider } from "./context/SocketContext";
import { NotificationProvider } from "./context/NotificationContext";
import Navbar from "./components/Navbar";
import Sidebar from "./components/Sidebar";
import { ProtectedRoute, PublicOnlyRoute } from "./components/ProtectedRoute";

import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import ExploreProjects from "./pages/ExploreProjects";
import ProjectDetails from "./pages/ProjectDetails";
import CreateProject from "./pages/CreateProject";
import MyProjects from "./pages/MyProjects";
import ManageRequests from "./pages/ManageRequests";
import MyApplications from "./pages/MyApplications";
import ProjectWorkspace from "./pages/ProjectWorkspace";
import Notifications from "./pages/Notifications";
import Profile from "./pages/Profile";
import NotFound from "./pages/NotFound";

const AppLayout = ({ children, useSidebar = true }) => {
  const { isAuthenticated } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const showSidebar = isAuthenticated && useSidebar;

  return (
    <div className="app-shell">
      <Navbar onToggleSidebar={() => setSidebarOpen((open) => !open)} />

      <div className="app-body">
        {showSidebar && (
          <Sidebar
            isOpen={sidebarOpen}
            onClose={() => setSidebarOpen(false)}
          />
        )}
        <main className={showSidebar ? "main-content" : "public-content"}>
          {children}
        </main>
      </div>
    </div>
  );
};

const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route
        path="/"
        element={
          <AppLayout useSidebar={false}>
            <Landing />
          </AppLayout>
        }
      />
      <Route
        path="/login"
        element={
          <PublicOnlyRoute>
            <AppLayout useSidebar={false}>
              <Login />
            </AppLayout>
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/register"
        element={
          <PublicOnlyRoute>
            <AppLayout useSidebar={false}>
              <Register />
            </AppLayout>
          </PublicOnlyRoute>
        }
      />
      <Route
        path="/explore"
        element={
          <AppLayout>
            <ExploreProjects />
          </AppLayout>
        }
      />
      <Route
        path="/projects/:id"
        element={
          <AppLayout>
            <ProjectDetails />
          </AppLayout>
        }
      />

      {/* Protected Routes */}
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <AppLayout>
              <Dashboard />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/projects/create"
        element={
          <ProtectedRoute>
            <AppLayout>
              <CreateProject />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-projects"
        element={
          <ProtectedRoute>
            <AppLayout>
              <MyProjects />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/projects/:projectId/requests"
        element={
          <ProtectedRoute>
            <AppLayout>
              <ManageRequests />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/projects/:projectId/workspace"
        element={
          <ProtectedRoute>
            <AppLayout>
              <ProjectWorkspace />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-applications"
        element={
          <ProtectedRoute>
            <AppLayout>
              <MyApplications />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/notifications"
        element={
          <ProtectedRoute>
            <AppLayout>
              <Notifications />
            </AppLayout>
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <AppLayout>
              <Profile />
            </AppLayout>
          </ProtectedRoute>
        }
      />

      {/* Fallback 404 */}
      <Route
        path="*"
        element={
          <AppLayout useSidebar={false}>
            <NotFound />
          </AppLayout>
        }
      />
    </Routes>
  );
};

const App = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <SocketProvider>
            <NotificationProvider>
              <AppRoutes />
            </NotificationProvider>
          </SocketProvider>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
