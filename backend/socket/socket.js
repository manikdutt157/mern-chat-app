import "../config/env.js";
import { Server } from "socket.io";
import http from "http";
import express from "express";
import jwt from "jsonwebtoken";
import User from "../models/user.model.js";

const app = express();
const server = http.createServer(app);
const CLIENT_URL = process.env.CLIENT_URL || "http://localhost:3000";

const io = new Server(server, {
  path: "/api/socket.io",
  cors: {
    origin: CLIENT_URL,
    credentials: true,
    methods: ["GET", "POST"],
  },
});

const userSocketMap = Object.create(null); // { userId: socketId }

export const getRecieverSocketId = (recieverId) => userSocketMap[recieverId];

const parseCookies = (cookieHeader = "") => {
  const cookies = Object.create(null);
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    try {
      cookies[key] = decodeURIComponent(value);
    } catch {
      cookies[key] = value;
    }
  }
  return cookies;
};

io.use(async (socket, next) => {
  try {
    if (!process.env.JWT_SECRET) {
      return next(new Error("Unauthorized"));
    }

    const cookies = parseCookies(socket.handshake.headers.cookie);
    const token = cookies.jwt;
    if (!token) {
      return next(new Error("Unauthorized"));
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return next(new Error("Unauthorized"));
    }

    if (!decoded?.userId) {
      return next(new Error("Unauthorized"));
    }

    const user = await User.exists({ _id: decoded.userId });
    if (!user) {
      return next(new Error("Unauthorized"));
    }

    socket.data.userId = String(decoded.userId);
    return next();
  } catch (error) {
    console.error("Socket auth error:", error.message);
    return next(new Error("Unauthorized"));
  }
});

io.on("connection", (socket) => {
  const userId = socket.data.userId;
  userSocketMap[userId] = socket.id;
  io.emit("getOnlineUsers", Object.keys(userSocketMap));

  socket.on("disconnect", () => {
    if (userSocketMap[userId] === socket.id) {
      delete userSocketMap[userId];
    }
    io.emit("getOnlineUsers", Object.keys(userSocketMap));
  });
});

export { app, io, server };
