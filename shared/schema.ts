import { sql } from "drizzle-orm";
import { pgTable, text, varchar, json, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const tests = pgTable("tests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  baseUrl: text("base_url"),
  steps: json("steps").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const testRuns = pgTable("test_runs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  testId: varchar("test_id").references(() => tests.id),
  status: text("status").notNull(), // 'running', 'passed', 'failed'
  results: json("results"),
  screenshots: json("screenshots"),
  duration: text("duration"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
});

export const insertTestSchema = createInsertSchema(tests).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertTestRunSchema = createInsertSchema(testRuns).omit({
  id: true,
  createdAt: true,
});

// JSON DSL Schema
export const locatorSchema = z.object({
  type: z.enum(['label', 'text', 'selector', 'url']),
  value: z.string(),
});

export const assertionSchema = z.object({
  type: z.enum([
    'url_equals', 'url_ends_with', 'url_not_equals', 'url_not_ends_with',
    'text_present', 'text_not_present',
    'element_visible', 'element_not_visible'
  ]),
  value: z.string(),
});

export const stepSchema = z.object({
  action: z.enum(['goto', 'fill', 'click', 'assert']),
  locator: locatorSchema.optional(),
  text: z.string().optional(),
  assertion: assertionSchema.optional(),
});

export const testDSLSchema = z.object({
  meta: z.object({
    name: z.string(),
    baseUrl: z.string().optional(),
  }),
  steps: z.array(stepSchema).min(1),
});

// Types
export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertTest = z.infer<typeof insertTestSchema>;
export type Test = typeof tests.$inferSelect;
export type InsertTestRun = z.infer<typeof insertTestRunSchema>;
export type TestRun = typeof testRuns.$inferSelect;
export type TestDSL = z.infer<typeof testDSLSchema>;
export type TestStep = z.infer<typeof stepSchema>;
export type Locator = z.infer<typeof locatorSchema>;
export type Assertion = z.infer<typeof assertionSchema>;
