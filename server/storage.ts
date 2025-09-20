import { type User, type InsertUser, type Test, type InsertTest, type TestRun, type InsertTestRun } from "@shared/schema";
import { randomUUID } from "crypto";

// modify the interface with any CRUD methods
// you might need

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Test methods
  getAllTests(): Promise<Test[]>;
  getTest(id: string): Promise<Test | undefined>;
  createTest(test: InsertTest): Promise<Test>;
  updateTest(id: string, test: Partial<InsertTest>): Promise<Test | undefined>;
  deleteTest(id: string): Promise<boolean>;
  
  // Test run methods
  getAllTestRuns(): Promise<TestRun[]>;
  getTestRunsByTestId(testId: string): Promise<TestRun[]>;
  getTestRun(id: string): Promise<TestRun | undefined>;
  createTestRun(testRun: InsertTestRun): Promise<TestRun>;
  updateTestRun(id: string, testRun: Partial<InsertTestRun>): Promise<TestRun | undefined>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private tests: Map<string, Test>;
  private testRuns: Map<string, TestRun>;

  constructor() {
    this.users = new Map();
    this.tests = new Map();
    this.testRuns = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  // Test methods
  async getAllTests(): Promise<Test[]> {
    return Array.from(this.tests.values());
  }

  async getTest(id: string): Promise<Test | undefined> {
    return this.tests.get(id);
  }

  async createTest(insertTest: InsertTest): Promise<Test> {
    const id = randomUUID();
    const now = new Date();
    const test: Test = { 
      ...insertTest, 
      id, 
      baseUrl: insertTest.baseUrl || null,
      createdAt: now, 
      updatedAt: now 
    };
    this.tests.set(id, test);
    return test;
  }

  async updateTest(id: string, updateData: Partial<InsertTest>): Promise<Test | undefined> {
    const existing = this.tests.get(id);
    if (!existing) return undefined;
    
    const updated: Test = { 
      ...existing, 
      ...updateData, 
      updatedAt: new Date() 
    };
    this.tests.set(id, updated);
    return updated;
  }

  async deleteTest(id: string): Promise<boolean> {
    return this.tests.delete(id);
  }

  // Test run methods
  async getAllTestRuns(): Promise<TestRun[]> {
    return Array.from(this.testRuns.values()).sort((a, b) => 
      new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime()
    );
  }

  async getTestRunsByTestId(testId: string): Promise<TestRun[]> {
    return Array.from(this.testRuns.values())
      .filter(run => run.testId === testId)
      .sort((a, b) => new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime());
  }

  async getTestRun(id: string): Promise<TestRun | undefined> {
    return this.testRuns.get(id);
  }

  async createTestRun(insertTestRun: InsertTestRun): Promise<TestRun> {
    const id = randomUUID();
    const testRun: TestRun = { 
      ...insertTestRun, 
      id, 
      testId: insertTestRun.testId || null,
      results: insertTestRun.results || null,
      screenshots: insertTestRun.screenshots || null,
      duration: insertTestRun.duration || null,
      createdAt: new Date() 
    };
    this.testRuns.set(id, testRun);
    return testRun;
  }

  async updateTestRun(id: string, updateData: Partial<InsertTestRun>): Promise<TestRun | undefined> {
    const existing = this.testRuns.get(id);
    if (!existing) return undefined;
    
    const updated: TestRun = { ...existing, ...updateData };
    this.testRuns.set(id, updated);
    return updated;
  }
}

export const storage = new MemStorage();
