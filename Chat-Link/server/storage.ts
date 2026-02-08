import { users, messages, type User, type InsertUser, type Message, type InsertMessage } from "@shared/schema";
import { db } from "./db";
import { eq, or, and, asc } from "drizzle-orm";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getAllUsers(): Promise<User[]>;
  getUsersWithLastMessage(userId: number): Promise<(User & { lastMessageAt: Date | null })[]>;
  updateUserAvatar(userId: number, avatarUrl: string): Promise<User>;

  getMessages(user1Id: number, user2Id: number): Promise<Message[]>;
  createMessage(message: InsertMessage): Promise<Message>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser as any).returning();
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  async getUsersWithLastMessage(userIdIn: number | string): Promise<(User & { lastMessageAt: Date | null, streak?: number })[]> {
    const userId = Number(userIdIn);
    console.log(`[Storage] Getting users for userId (cast): ${userId}`);
    try {
      const usersList = await db.select().from(users);
      console.log(`[Storage] Found ${usersList.length} users in DB`);

      const result: (User & { lastMessageAt: Date | null, streak?: number })[] = [];

      for (const user of usersList) {
        if (Number(user.id) === userId) continue;

        try {
          const msgs = await db.select()
            .from(messages)
            .where(
              or(
                and(eq(messages.senderId, userId), eq(messages.receiverId, user.id)),
                and(eq(messages.senderId, user.id), eq(messages.receiverId, userId))
              )
            );

          let lastMessageAt: Date | null = null;
          if (msgs.length > 0) {
            const lastMsg = msgs.reduce((a, b) => {
              const timeA = a.createdAt instanceof Date ? a.createdAt.getTime() : Number(a.createdAt);
              const timeB = b.createdAt instanceof Date ? b.createdAt.getTime() : Number(b.createdAt);
              return timeA > timeB ? a : b;
            });

            // If it's a number and < 10^12, it's likely seconds
            const rawTime = lastMsg.createdAt instanceof Date ? lastMsg.createdAt.getTime() : Number(lastMsg.createdAt);
            const ts = rawTime < 1000000000000 ? rawTime * 1000 : rawTime;
            lastMessageAt = new Date(ts);
          }

          const isActiveRecently = lastMessageAt && (Date.now() - lastMessageAt.getTime() < 24 * 60 * 60 * 1000);

          result.push({
            ...user,
            lastMessageAt,
            streak: isActiveRecently ? 1 : 0 // Basic streak logic: 1 if active in last 24h
          });
        } catch (msgErr) {
          result.push({ ...user, lastMessageAt: null });
        }
      }

      return result.sort((a, b) => {
        const timeA = a.lastMessageAt ? a.lastMessageAt.getTime() : 0;
        const timeB = b.lastMessageAt ? b.lastMessageAt.getTime() : 0;
        return timeB - timeA;
      });
    } catch (err) {
      console.error("[Storage] Error in getUsersWithLastMessage:", err);
      throw err;
    }
  }

  async getMessages(user1Id: number, user2Id: number): Promise<Message[]> {
    return await db.select()
      .from(messages)
      .where(
        or(
          and(eq(messages.senderId, user1Id), eq(messages.receiverId, user2Id)),
          and(eq(messages.senderId, user2Id), eq(messages.receiverId, user1Id))
        )
      )
      .orderBy(asc(messages.createdAt));
  }

  async createMessage(insertMessage: InsertMessage): Promise<Message> {
    const [message] = await db.insert(messages).values(insertMessage as any).returning();
    return message;
  }

  async updateUserAvatar(userId: number, avatarUrl: string): Promise<User> {
    const [user] = await db.update(users)
      .set({ avatar: avatarUrl })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }
}

export const storage = new DatabaseStorage();
