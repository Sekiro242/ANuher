import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertUserSchema, insertMessageSchema } from "@shared/schema";
import { z } from "zod";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import multer from "multer";
import path from "path";
import fs from "fs";
import express from "express";
import { Server as SocketIOServer } from "socket.io";

const JWT_SECRET = process.env.JWT_SECRET || "super_secret_jwt_key_123";

// Setup Multer for uploads
const uploadDir = path.join(process.cwd(), "data", "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storageMulter = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage: storageMulter });

// Middleware to verify JWT
const verifyToken = (req: Request, res: Response, next: NextFunction) => {
  const token = req.headers['authorization']?.split(' ')[1]; // Bearer <token>

  if (!token) {
    return res.status(401).json({ message: "No token provided" });
  }

  jwt.verify(token, JWT_SECRET, (err: any, decoded: any) => {
    if (err) {
      console.log(`[Auth] Failed token verification`);
      return res.status(401).json({ message: "Unauthorized" });
    }
    console.log(`[Auth] User verified: ${decoded.username} (ID: ${decoded.id})`);
    (req as any).userId = decoded.id;
    next();
  });
};

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  // Serve uploaded files
  app.use('/uploads', express.static(uploadDir));

  // --- Auth Routes ---

  app.post("/api/auth/register", async (req, res) => {
    try {
      const data = insertUserSchema.parse(req.body);
      const existing = await storage.getUserByUsername(data.username);
      if (existing) {
        return res.status(400).json({ message: "Username already exists" });
      }

      const hashedPassword = await bcrypt.hash(data.password, 10);
      const user = await storage.createUser({ ...data, password: hashedPassword });

      const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: "24h" });
      res.status(201).json({ token, user });
    } catch (e) {
      res.status(400).json({ message: "Invalid input" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { username, password } = req.body;
      const user = await storage.getUserByUsername(username);
      if (!user) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const valid = await bcrypt.compare(password, user.password);
      if (!valid) {
        return res.status(401).json({ message: "Invalid credentials" });
      }

      const token = jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: "24h" });
      res.status(200).json({ token, user });
    } catch (e) {
      res.status(400).json({ message: "Invalid input" });
    }
  });

  app.get("/api/auth/me", verifyToken, async (req: Request, res: Response) => {
    const userId = (req as any).userId;
    const user = await storage.getUser(userId);
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  });

  app.patch("/api/users/me/avatar", verifyToken, async (req, res) => {
    const userId = (req as any).userId;
    const { avatarUrl } = req.body;

    if (!avatarUrl) {
      return res.status(400).json({ message: "Avatar URL is required" });
    }

    try {
      const user = await storage.updateUserAvatar(userId, avatarUrl);
      res.json(user);
    } catch (err) {
      console.error(`[API] Error updating avatar for userId ${userId}:`, err);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  app.get("/api/users", verifyToken, async (req, res) => {
    const userId = (req as any).userId;
    console.log(`[API] Fetching users for userId: ${userId}`);
    try {
      const users = await storage.getUsersWithLastMessage(userId);
      console.log(`[API] Returning ${users.length} users for userId: ${userId}`);
      res.json(users);
    } catch (err) {
      console.error(`[API] Error fetching users for userId ${userId}:`, err);
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // --- Message Routes ---

  app.get("/api/messages/:friendId", verifyToken, async (req, res) => {
    const userId = (req as any).userId;
    const friendIdStr = Array.isArray(req.params.friendId) ? req.params.friendId[0] : req.params.friendId;
    const friendId = parseInt(friendIdStr);

    if (isNaN(friendId)) return res.status(400).json({ message: "Invalid friend ID" });

    const messages = await storage.getMessages(userId, friendId);
    res.json(messages);
  });

  // --- Upload Route ---

  app.post("/api/upload", verifyToken, upload.single('image'), (req, res) => {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }
    // Return relative URL
    res.json({ url: `/uploads/${req.file.filename}` });
  });

  // --- Socket.IO ---

  const io = new SocketIOServer(httpServer, {
    path: "/socket.io",
    cors: {
      origin: "*", // Allow all for now, or restrict in prod
    }
  });

  // Socket Auth Middleware
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error("Authentication error"));

    jwt.verify(token, JWT_SECRET, (err: any, decoded: any) => {
      if (err) return next(new Error("Authentication error"));
      (socket as any).userId = decoded.id;
      next();
    });
  });

  io.on("connection", (socket) => {
    const userId = (socket as any).userId;
    console.log(`[Socket] User connected: ${userId}`);

    // Join user's own room
    const roomName = `user_${userId}`;
    socket.join(roomName);
    console.log(`[Socket] User ${userId} joined room: ${roomName}`);

    socket.on("send_message", async (data) => {
      try {
        const receiverId = Number(data.receiverId);
        const { content, imageUrl, replyToId } = data;
        console.log(`[Socket] Message from ${userId} to ${receiverId}: ${content?.substring(0, 20)}...`);

        // Save to DB
        const message = await storage.createMessage({
          senderId: Number(userId),
          receiverId: receiverId,
          content: content || null,
          imageUrl: imageUrl || null,
          replyToId: replyToId || null,
          createdAt: new Date(),
        });

        console.log(`[Socket] Message saved to DB (ID: ${message.id})`);

        // Emit to receiver
        const receiverRoom = `user_${receiverId}`;
        io.to(receiverRoom).emit("receive_message", message);
        console.log(`[Socket] Emitted to receiver room: ${receiverRoom}`);

        // Emit back to sender
        const senderRoom = `user_${userId}`;
        io.to(senderRoom).emit("receive_message", message);
        console.log(`[Socket] Emitted back to sender room: ${senderRoom}`);

      } catch (e) {
        console.error("[Socket] Error sending message:", e);
      }
    });

    socket.on("typing_start", (data) => {
      const receiverId = Number(data.receiverId);
      console.log(`[Socket] ${userId} is typing to ${receiverId}`);
      io.to(`user_${receiverId}`).emit("typing_status", { senderId: Number(userId), isTyping: true });
    });

    socket.on("typing_stop", (data) => {
      const receiverId = Number(data.receiverId);
      console.log(`[Socket] ${userId} stopped typing to ${receiverId}`);
      io.to(`user_${receiverId}`).emit("typing_status", { senderId: Number(userId), isTyping: false });
    });

    socket.on("disconnect", () => {
      console.log(`[Socket] User disconnected: ${userId}`);
    });
  });

  return httpServer;
}
