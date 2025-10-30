#!/usr/bin/env node

import { chromium } from 'playwright';
import chalk from 'chalk';
import fs from 'fs';
import path from 'path';

class PlaywrightDSLRunner {
  constructor() {
    this.browser = null;
    this.page = null;
    this.screenshotDir = './screenshots';
  }

  async ensureScreenshotDir() {
    if (!fs.existsSync(this.screenshotDir)) {
      fs.mkdirSync(this.screenshotDir, { recursive: true });
    }
  }

  async init() {
    this.browser = await chromium.launch();
    this.page = await this.browser.newPage();
    await this.ensureScreenshotDir();
  }

  async close() {
    if (this.browser) {
      await this.browser.close();
    }
  }

  async takeScreenshot(testName, stepIndex) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `${testName}_step_${stepIndex}_${timestamp}.png`;
    const filepath = path.join(this.screenshotDir, filename);
    await this.page.screenshot({ path: filepath });
    return filepath;
  }

  getLocator(locator) {
    switch (locator.type) {
      case 'label':
        return this.page.locator(
          `label:has-text("${locator.value}") + input, input[placeholder*="${locator.value}"], input[aria-label*="${locator.value}"]`
        ).first();
      case 'text':
        return this.page.locator(`text="${locator.value}"`);
      case 'selector':
        return this.page.locator(locator.value);
      case 'url':
        return null; // Special case for goto
      default:
        throw new Error(`Unknown locator type: ${locator.type}`);
    }
  }

  async executeAction(step, stepIndex, testName) {
    try {
      switch (step.action) {
        case 'goto':
          await this.page.goto(step.locator.value);
          console.log(chalk.green(`✅ Navigated to ${step.locator.value}`));
          break;
        case 'fill':
          await this.getLocator(step.locator).fill(step.text);
          console.log(chalk.green(`✅ Filled ${step.locator.value} with "${step.text}"`));
          break;
        case 'click':
          await this.getLocator(step.locator).click();
          console.log(chalk.green(`✅ Clicked ${step.locator.value}`));
          break;
        case 'assert':
          await this.executeAssertion(step.assertion);
          break;
        default:
          throw new Error(`Unknown action: ${step.action}`);
      }
    } catch (error) {
      const screenshotPath = await this.takeScreenshot(testName, stepIndex);
      console.log(chalk.red(`❌ Step ${stepIndex + 1} failed: ${error.message}`));
      console.log(chalk.yellow(`📸 Screenshot saved: ${screenshotPath}`));
      throw error;
    }
  }

  async executeAssertion(assertion) {
    switch (assertion.type) {
      case 'url_equals':
        if (this.page.url() !== assertion.value) throw new Error(`URL assertion failed. Expected: ${assertion.value}`);
        console.log(chalk.green(`✅ URL equals ${assertion.value}`));
        break;
      case 'url_ends_with':
        if (!this.page.url().endsWith(assertion.value)) throw new Error(`URL should end with: ${assertion.value}`);
        console.log(chalk.green(`✅ URL ends with ${assertion.value}`));
        break;
      case 'text_present':
        if ((await this.page.locator(`text="${assertion.value}"`).count()) === 0)
          throw new Error(`Text "${assertion.value}" not found`);
        console.log(chalk.green(`✅ Text "${assertion.value}" is present`));
        break;
      case 'text_not_present':
        if ((await this.page.locator(`text="${assertion.value}"`).count()) > 0)
          throw new Error(`Text "${assertion.value}" should not be present`);
        console.log(chalk.green(`✅ Text "${assertion.value}" is not present`));
        break;
      case 'element_visible':
        await this.page.locator(assertion.value).waitFor({ state: 'visible', timeout: 5000 });
        console.log(chalk.green(`✅ Element "${assertion.value}" is visible`));
        break;
      case 'element_not_visible':
        if (await this.page.locator(assertion.value).isVisible().catch(() => false))
          throw new Error(`Element "${assertion.value}" should not be visible`);
        console.log(chalk.green(`✅ Element "${assertion.value}" is not visible`));
        break;
      default:
        throw new Error(`Unknown assertion type: ${assertion.type}`);
    }
  }

  validateTestStructure(testData) {
    if (!testData.meta || !testData.meta.name || !testData.steps)
      throw new Error('Invalid test structure. Must have meta.name and steps array');
    if (!testData.steps.some(step => step.action === 'assert'))
      throw new Error('Test must have at least one assertion step');
    return true;
  }

  async runTest(testFilePath) {
    console.log(chalk.blue(`\n🚀 Running test: ${testFilePath}`));
    console.log(chalk.gray('='.repeat(50)));

    try {
      const testData = JSON.parse(await fs.promises.readFile(testFilePath, 'utf8'));
      this.validateTestStructure(testData);
      await this.init();
      console.log(chalk.cyan(`\n📋 Test: ${testData.meta.name}`));
      if (testData.meta.baseUrl) console.log(chalk.cyan(`🌐 Base URL: ${testData.meta.baseUrl}`));

      for (let i = 0; i < testData.steps.length; i++) {
        console.log(chalk.yellow(`\n⚡ Step ${i + 1}: ${testData.steps[i].action.toUpperCase()}`));
        await this.executeAction(testData.steps[i], i, testData.meta.name);
      }

      console.log(chalk.green(`\n🎉 Test "${testData.meta.name}" completed successfully!`));
      console.log(chalk.gray('='.repeat(50)));
    } catch (error) {
      console.log(chalk.red(`\n💥 Test failed: ${error.message}`));
      console.log(chalk.gray('='.repeat(50)));
      process.exit(1);
    } finally {
      await this.close();
    }
  }
}

export { PlaywrightDSLRunner };

// --------------------
// CLI Execution
// --------------------
if (import.meta.url === `file://${process.argv[1]}`) {
  if (process.argv.length < 3) {
    console.log(chalk.red('❌ Usage: node run_dsl.js <test-file.json>'));
    process.exit(1);
  }

  const testFile = process.argv[2];
  try {
    await fs.promises.access(testFile);
  } catch {
    console.log(chalk.red(`❌ Test file not found: ${testFile}`));
    process.exit(1);
  }

  const runner = new PlaywrightDSLRunner();
  await runner.runTest(testFile);
}
