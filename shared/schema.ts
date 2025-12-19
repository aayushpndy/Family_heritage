import { pgTable, text, serial, timestamp, date, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const familyMembers = pgTable("family_members", {
  id: serial("id").primaryKey(),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  gender: text("gender").notNull(), // 'male', 'female', 'other'
  birthDate: date("birth_date"),
  deathDate: date("death_date"),
  photoUrl: text("photo_url"),
  description: text("description"),
  
  // Relations
  fatherId: integer("father_id"),
  motherId: integer("mother_id"),
  spouseId: integer("spouse_id"),
  
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertFamilyMemberSchema = createInsertSchema(familyMembers).omit({ 
  id: true, 
  createdAt: true 
});

export type FamilyMember = typeof familyMembers.$inferSelect;
export type InsertFamilyMember = z.infer<typeof insertFamilyMemberSchema>;

// Request types
export type CreateMemberRequest = InsertFamilyMember;
export type UpdateMemberRequest = Partial<InsertFamilyMember>;

// Response types
export type FamilyMemberResponse = FamilyMember;

// For the graph visualization, we might need a specific structure
export interface GraphNode {
  id: string;
  type: string;
  data: FamilyMember;
  position: { x: number; y: number };
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  label?: string;
  type?: string;
}
