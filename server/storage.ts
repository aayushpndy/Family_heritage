import { db } from "./db";
import {
  familyMembers,
  type InsertFamilyMember,
  type FamilyMember
} from "@shared/schema";
import { eq } from "drizzle-orm";

export interface IStorage {
  getMembers(): Promise<FamilyMember[]>;
  getMember(id: number): Promise<FamilyMember | undefined>;
  createMember(member: InsertFamilyMember): Promise<FamilyMember>;
  updateMember(id: number, member: Partial<InsertFamilyMember>): Promise<FamilyMember>;
  deleteMember(id: number): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getMembers(): Promise<FamilyMember[]> {
    return await db.select().from(familyMembers);
  }

  async getMember(id: number): Promise<FamilyMember | undefined> {
    const [member] = await db.select().from(familyMembers).where(eq(familyMembers.id, id));
    return member;
  }

  async createMember(insertMember: InsertFamilyMember): Promise<FamilyMember> {
    const [member] = await db.insert(familyMembers).values(insertMember).returning();
    return member;
  }

  async updateMember(id: number, updates: Partial<InsertFamilyMember>): Promise<FamilyMember> {
    const [updated] = await db
      .update(familyMembers)
      .set(updates)
      .where(eq(familyMembers.id, id))
      .returning();
    return updated;
  }

  async deleteMember(id: number): Promise<void> {
    await db.delete(familyMembers).where(eq(familyMembers.id, id));
  }
}

export const storage = new DatabaseStorage();
