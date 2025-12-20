import { db } from "./db";
import {
  familyMembers,
  users,
  type InsertFamilyMember,
  type FamilyMember,
  type User,
} from "@shared/schema";
import { eq, and } from "drizzle-orm";
import bcrypt from "bcryptjs";

export interface IStorage {
  // User methods
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserById(id: number): Promise<User | undefined>;
  createUser(email: string, passwordHash: string): Promise<User>;
  
  // Member methods (user-scoped)
  getMembers(userId: number): Promise<FamilyMember[]>;
  getMember(id: number, userId: number): Promise<FamilyMember | undefined>;
  createMember(userId: number, member: InsertFamilyMember): Promise<FamilyMember>;
  updateMember(id: number, userId: number, member: Partial<InsertFamilyMember>): Promise<FamilyMember>;
  deleteMember(id: number, userId: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user;
  }

  async getUserById(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async createUser(email: string, passwordHash: string): Promise<User> {
    const [user] = await db.insert(users).values({ email, passwordHash }).returning();
    return user;
  }

  async getMembers(userId: number): Promise<FamilyMember[]> {
    return await db.select().from(familyMembers).where(eq(familyMembers.userId, userId));
  }

  async getMember(id: number, userId: number): Promise<FamilyMember | undefined> {
    const [member] = await db
      .select()
      .from(familyMembers)
      .where(and(eq(familyMembers.id, id), eq(familyMembers.userId, userId)));
    return member;
  }

  async createMember(userId: number, insertMember: InsertFamilyMember): Promise<FamilyMember> {
    const [member] = await db
      .insert(familyMembers)
      .values({ ...insertMember, userId })
      .returning();
    return member;
  }

  async updateMember(id: number, userId: number, updates: Partial<InsertFamilyMember>): Promise<FamilyMember> {
    const [updated] = await db
      .update(familyMembers)
      .set(updates)
      .where(and(eq(familyMembers.id, id), eq(familyMembers.userId, userId)))
      .returning();
    return updated;
  }

  async deleteMember(id: number, userId: number): Promise<void> {
    await db
      .delete(familyMembers)
      .where(and(eq(familyMembers.id, id), eq(familyMembers.userId, userId)));
  }
}

export const storage = new DatabaseStorage();

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
