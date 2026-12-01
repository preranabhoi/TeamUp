import { createContext, useContext, useEffect, useState } from "react";
import { useAuth } from "./AuthContext";
import { createSocketClient } from "../services/socket";

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { token, isAuthenticated } = useAuth();
  const [socket, setSocket] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState("disconnected");

  useEffect(() => {
    if (!isAuthenticated || !token) {
      setSocket(null);
      setConnectionStatus("disconnected");
      return;
    }

    setConnectionStatus("connecting");
    const client = createSocketClient(token);

    client.on("connect", () => {
      setConnectionStatus("connected");
    });

    client.on("disconnect", () => {
      setConnectionStatus("disconnected");
    });

    client.io.on("reconnect_attempt", () => {
      setConnectionStatus("connecting");
    });

    client.on("connect_error", (err) => {
      setConnectionStatus("disconnected");
      if (
        err?.message?.toLowerCase().includes("token expired") ||
        err?.message?.toLowerCase().includes("invalid token")
      ) {
        window.dispatchEvent(new CustomEvent("teamup:unauthorized"));
      }
    });

    setSocket(client);

    return () => {
      client.disconnect();
      setSocket(null);
      setConnectionStatus("disconnected");
    };
  }, [isAuthenticated, token]);

  return (
    <SocketContext.Provider value={{ socket, connectionStatus }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error("useSocket must be used within a SocketProvider");
  }
  return context;
};
