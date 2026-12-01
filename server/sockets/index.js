import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { registerChatSocket } from "./chatSocket.js";
import { registerNotificationSocket } from "./notificationSocket.js";
import { setNotificationIo } from "../services/notificationService.js";

/**
 * Initialize Socket.IO on the shared Express HTTP server with JWT authentication.
 */
export const initSocketServer = (httpServer, allowedOrigins) => {
  const io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new Error("Not allowed by Socket.IO CORS"));
      },
      credentials: true,
    },
  });

  // Authenticate every Socket.IO connection using JWT
  io.use(async (socket, next) => {
    try {
      const authToken = socket.handshake.auth?.token;
      const headerAuth = socket.handshake.headers?.authorization;
      const bearerToken =
        headerAuth && headerAuth.startsWith("Bearer ")
          ? headerAuth.split(" ")[1]
          : null;

      const token = authToken || bearerToken;
      if (!token) {
        return next(new Error("Authentication error: Missing JWT token"));
      }

      if (!process.env.JWT_SECRET) {
        return next(new Error("Server configuration error"));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select(
        "-password -githubAccessTokenEncrypted"
      );

      if (!user) {
        return next(new Error("Authentication error: User not found"));
      }

      socket.user = user;
      socket.userId = user._id.toString();
      next();
    } catch (error) {
      if (error.name === "TokenExpiredError") {
        return next(new Error("Authentication error: Token expired"));
      }
      return next(new Error("Authentication error: Invalid token"));
    }
  });

  setNotificationIo(io);

  io.on("connection", (socket) => {
    registerNotificationSocket(io, socket);
    registerChatSocket(io, socket);
  });

  return io;
};
