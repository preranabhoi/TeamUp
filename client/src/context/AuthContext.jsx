import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { TOKEN_STORAGE_KEY, USER_STORAGE_KEY } from "../services/api";
import { authService } from "../services/authService";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = sessionStorage.getItem(USER_STORAGE_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() =>
    sessionStorage.getItem(TOKEN_STORAGE_KEY)
  );
  const [loading, setLoading] = useState(() =>
    Boolean(sessionStorage.getItem(TOKEN_STORAGE_KEY))
  );
  const [sessionExpired, setSessionExpired] = useState(false);

  const clearSession = useCallback(() => {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(USER_STORAGE_KEY);
    setToken(null);
    setUser(null);
  }, []);

  // Synchronize auth state with GET /api/auth/me on initial load
  const fetchCurrentUser = useCallback(async () => {
    const storedToken = sessionStorage.getItem(TOKEN_STORAGE_KEY);
    if (!storedToken) {
      setLoading(false);
      return;
    }

    try {
      const data = await authService.getMe();
      setUser(data.user);
      sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(data.user));
      setSessionExpired(false);
    } catch {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  // Listen for 401 responses intercepted by Axios
  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession();
      setSessionExpired(true);
    };

    window.addEventListener("teamup:unauthorized", handleUnauthorized);
    return () => {
      window.removeEventListener("teamup:unauthorized", handleUnauthorized);
    };
  }, [clearSession]);

  const persistAuth = (authToken, authUser) => {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, authToken);
    sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(authUser));
    setToken(authToken);
    setUser(authUser);
    setSessionExpired(false);
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    sessionStorage.setItem(USER_STORAGE_KEY, JSON.stringify(updatedUser));
  };

  const login = async (credentials) => {
    const data = await authService.login(credentials);
    persistAuth(data.token, data.user);
    return data;
  };

  const register = async (payload) => {
    const data = await authService.register(payload);
    persistAuth(data.token, data.user);
    return data;
  };

  const logout = () => {
    clearSession();
    setSessionExpired(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(token && user),
        sessionExpired,
        setSessionExpired,
        login,
        register,
        logout,
        updateUser,
        refreshUser: fetchCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
