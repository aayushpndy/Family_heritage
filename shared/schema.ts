import { pgTable, text, serial, timestamp, date, integer, json, primaryKey, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const session = pgTable("session", {
  sid: text("sid").notNull().primaryKey(),
  sess: json("sess").notNull(),
  expire: timestamp("expire").notNull(),
}, (table) => [
  index("IDX_session_expire").on(table.expire),
]);

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: serial("id").primaryKey(),
  email: text("email").notNull(),
  otp: text("otp").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

export const familyMembers = pgTable("family_members", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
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
  marriageDate: date("marriage_date"),
  
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertFamilyMemberSchema = createInsertSchema(familyMembers).omit({ 
  id: true, 
  userId: true,
  createdAt: true 
});

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type FamilyMember = typeof familyMembers.$inferSelect;
export type InsertFamilyMember = z.infer<typeof insertFamilyMemberSchema>;

// Request types
export type CreateMemberRequest = InsertFamilyMember;
export type UpdateMemberRequest = Partial<InsertFamilyMember>;

// Response types
export type FamilyMemberResponse = FamilyMember;
export type UserResponse = Omit<User, 'passwordHash'>;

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
