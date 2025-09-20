import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { testDSLSchema } from "@shared/schema";
import { z } from "zod";
import fs from 'fs';
import path from 'path';

export async function registerRoutes(app: Express): Promise<Server> {
  // Get all tests
  app.get("/api/tests", async (req, res) => {
    try {
      const tests = await storage.getAllTests();
      res.json(tests);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch tests" });
    }
  });

  // Get a specific test
  app.get("/api/tests/:id", async (req, res) => {
    try {
      const test = await storage.getTest(req.params.id);
      if (!test) {
        return res.status(404).json({ message: "Test not found" });
      }
      res.json(test);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch test" });
    }
  });

  // Create a new test
  app.post("/api/tests", async (req, res) => {
    try {
      const validatedTest = testDSLSchema.parse(req.body);
      const test = await storage.createTest({
        name: validatedTest.meta.name,
        baseUrl: validatedTest.meta.baseUrl || null,
        steps: validatedTest.steps,
      });
      res.status(201).json(test);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid test format", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to create test" });
    }
  });

  // Update a test
  app.put("/api/tests/:id", async (req, res) => {
    try {
      const validatedTest = testDSLSchema.parse(req.body);
      const test = await storage.updateTest(req.params.id, {
        name: validatedTest.meta.name,
        baseUrl: validatedTest.meta.baseUrl || null,
        steps: validatedTest.steps,
      });
      if (!test) {
        return res.status(404).json({ message: "Test not found" });
      }
      res.json(test);
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid test format", errors: error.errors });
      }
      res.status(500).json({ message: "Failed to update test" });
    }
  });

  // Delete a test
  app.delete("/api/tests/:id", async (req, res) => {
    try {
      const deleted = await storage.deleteTest(req.params.id);
      if (!deleted) {
        return res.status(404).json({ message: "Test not found" });
      }
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete test" });
    }
  });

  // Convert plain English to DSL
  app.post("/api/convert", async (req, res) => {
    try {
      const { instructions } = req.body;
      if (!instructions || typeof instructions !== 'string') {
        return res.status(400).json({ message: "Instructions are required" });
      }

      // Import the converter logic
      const { EnglishToDSLConverter } = await import('../convert.js');
      const converter = new EnglishToDSLConverter();
      const testDSL = converter.convert(instructions);
      
      res.json(testDSL);
    } catch (error) {
      res.status(400).json({ message: error instanceof Error ? error.message : 'Conversion failed' });
    }
  });

  // Get test runs
  app.get("/api/test-runs", async (req, res) => {
    try {
      const testRuns = await storage.getAllTestRuns();
      res.json(testRuns);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch test runs" });
    }
  });

  // Get test runs for a specific test
  app.get("/api/tests/:id/runs", async (req, res) => {
    try {
      const testRuns = await storage.getTestRunsByTestId(req.params.id);
      res.json(testRuns);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch test runs" });
    }
  });

  // Run a test
  app.post("/api/tests/:id/run", async (req, res) => {
    try {
      const test = await storage.getTest(req.params.id);
      if (!test) {
        return res.status(404).json({ message: "Test not found" });
      }

      // Create a test run record
      const testRun = await storage.createTestRun({
        testId: req.params.id,
        status: 'running',
        results: null,
        screenshots: null,
        duration: null,
      });

      // Send immediate response
      res.json({ testRunId: testRun.id, status: 'running' });

      // Run test asynchronously
      runTestAsync(test, testRun.id);
    } catch (error) {
      res.status(500).json({ message: "Failed to start test run" });
    }
  });

  // Get test run status
  app.get("/api/test-runs/:id", async (req, res) => {
    try {
      const testRun = await storage.getTestRun(req.params.id);
      if (!testRun) {
        return res.status(404).json({ message: "Test run not found" });
      }
      res.json(testRun);
    } catch (error) {
      res.status(500).json({ message: "Failed to fetch test run" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

// Async test runner
async function runTestAsync(test: any, testRunId: string) {
  const startTime = Date.now();
  
  try {
    // Create temporary test file
    const testDSL = {
      meta: {
        name: test.name,
        baseUrl: test.baseUrl || undefined,
      },
      steps: test.steps,
    };

    const tempDir = './temp';
    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    const tempFile = path.join(tempDir, `${test.id}.json`);
    fs.writeFileSync(tempFile, JSON.stringify(testDSL, null, 2));

    // Import and run the test
    const { PlaywrightDSLRunner } = await import('../run_dsl.js');
    const runner = new PlaywrightDSLRunner();
    
    await runner.runTest(tempFile);
    
    const duration = ((Date.now() - startTime) / 1000).toFixed(1) + 's';
    
    await storage.updateTestRun(testRunId, {
      status: 'passed',
      results: { message: 'Test completed successfully' },
      duration,
    });

    // Cleanup temp file
    fs.unlinkSync(tempFile);

  } catch (error) {
    const duration = ((Date.now() - startTime) / 1000).toFixed(1) + 's';
    
    await storage.updateTestRun(testRunId, {
      status: 'failed',
      results: { error: error instanceof Error ? error.message : 'Test execution failed' },
      duration,
    });
  }
}
