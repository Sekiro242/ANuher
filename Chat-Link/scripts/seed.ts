import { db } from "../server/db";
import { users, messages } from "@shared/schema";
import bcrypt from "bcryptjs";

async function run() {
  console.log("Seeding database with Saif and Ahmed...");
  try {
    const existing = await db.select().from(users);
    const hasSaif = existing.some(u => u.username === "Saif");
    const hasAhmed = existing.some(u => u.username === "Ahmed");

    if (!hasSaif || !hasAhmed) {
      const hashed = await bcrypt.hash("password123", 10);
      
      let saifId, ahmedId;

      if (!hasSaif) {
        const [u1] = await db.insert(users).values({
          username: "Saif",
          password: hashed,
          avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Saif"
        }).returning();
        saifId = u1.id;
      } else {
        saifId = existing.find(u => u.username === "Saif")!.id;
      }
      
      if (!hasAhmed) {
        const [u2] = await db.insert(users).values({
          username: "Ahmed",
          password: hashed,
          avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Ahmed"
        }).returning();
        ahmedId = u2.id;
      } else {
        ahmedId = existing.find(u => u.username === "Ahmed")!.id;
      }

      // Add a test message between them if none exist
      const existingMsgs = await db.select().from(messages);
      if (existingMsgs.length === 0) {
        await db.insert(messages).values([
          { senderId: saifId, receiverId: ahmedId, content: "Hey Ahmed! It's Saif.", createdAt: new Date() },
          { senderId: ahmedId, receiverId: saifId, content: "Yo Saif! Working now?", createdAt: new Date() },
        ]);
      }
      console.log("Seeding complete!");
    } else {
      console.log("Saif and Ahmed already exist.");
    }
  } catch (e) {
    console.error("Seeding failed:", e);
  }
}

run().catch(console.error);
