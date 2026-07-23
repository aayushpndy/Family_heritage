import { db } from "./db";
import {
  familyMembers,
  users,
  passwordResetTokens,
  type InsertFamilyMember,
  type FamilyMember,
  type User,
} from "@shared/schema";
import { eq, and, gt } from "drizzle-orm";
import bcrypt from "bcryptjs";

export interface IStorage {
  // User methods
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserById(id: number): Promise<User | undefined>;
  createUser(email: string, passwordHash: string): Promise<User>;
  updateUserPassword(userId: number, passwordHash: string): Promise<void>;
  
  // Password reset methods
  createPasswordReset(email: string, otp: string): Promise<void>;
  verifyOtp(email: string, otp: string): Promise<boolean>;
  deletePasswordReset(email: string): Promise<void>;
  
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

  async updateUserPassword(userId: number, passwordHash: string): Promise<void> {
    await db.update(users).set({ passwordHash }).where(eq(users.id, userId));
  }

  async createPasswordReset(email: string, otp: string): Promise<void> {
    // Delete any existing tokens for this email
    await db.delete(passwordResetTokens).where(eq(passwordResetTokens.email, email));
    
    // Create new token with 15 minute expiry
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await db.insert(passwordResetTokens).values({ email, otp, expiresAt });
  }

  async verifyOtp(email: string, otp: string): Promise<boolean> {
    const [token] = await db
      .select()
      .from(passwordResetTokens)
      .where(and(
        eq(passwordResetTokens.email, email),
        eq(passwordResetTokens.otp, otp),
        gt(passwordResetTokens.expiresAt, new Date())
      ));
    
    return !!token;
  }

  async deletePasswordReset(email: string): Promise<void> {
    await db.delete(passwordResetTokens).where(eq(passwordResetTokens.email, email));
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

  /**
   * Internal helper: set a member's spouseId directly (used for bidirectional spouse sync).
   * This is scoped to the authenticated user's own family members.
   */
  async setSpouseId(memberId: number, spouseId: number | null, userId: number): Promise<void> {
    await db
      .update(familyMembers)
      .set({ spouseId })
      .where(and(eq(familyMembers.id, memberId), eq(familyMembers.userId, userId)));
  }
}

export const storage = new DatabaseStorage();

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
