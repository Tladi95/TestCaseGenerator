#!/usr/bin/env node

import fs from 'fs';
import path from 'path';
import chalk from 'chalk';

class EnglishToDSLConverter {
  constructor() {
    this.patterns = {
      goto: /^go to (.+)$/i,
      fill: /^fill (.+) with (.+)$/i,
      click: /^click (.+)$/i,
      assertTextPresent: /^(.+) should be visible$/i,
      assertTextNotPresent: /^(.+) should not be visible$/i,
      assertUrlEquals: /^url should equal (.+)$/i,
      assertUrlNotEquals: /^url should not equal (.+)$/i,
      assertUrlEndsWith: /^url should end with (.+)$/i,
      assertUrlNotEndsWith: /^url should not end with (.+)$/i,
      assertElementVisible: /^element (.+) should be visible$/i,
      assertElementNotVisible: /^element (.+) should not be visible$/i,
    };
  }

  parseInstruction(instruction) {
    const trimmed = instruction.trim();
    
    // Goto patterns
    const gotoMatch = trimmed.match(this.patterns.goto);
    if (gotoMatch) {
      return {
        action: 'goto',
        locator: { type: 'url', value: gotoMatch[1] }
      };
    }

    // Fill patterns
    const fillMatch = trimmed.match(this.patterns.fill);
    if (fillMatch) {
      return {
        action: 'fill',
        locator: { type: 'label', value: fillMatch[1] },
        text: fillMatch[2]
      };
    }

    // Click patterns
    const clickMatch = trimmed.match(this.patterns.click);
    if (clickMatch) {
      return {
        action: 'click',
        locator: { type: 'text', value: clickMatch[1] }
      };
    }

    // Assertion patterns
    const textPresentMatch = trimmed.match(this.patterns.assertTextPresent);
    if (textPresentMatch) {
      return {
        action: 'assert',
        assertion: {
          type: 'text_present',
          value: textPresentMatch[1]
        }
      };
    }

    const textNotPresentMatch = trimmed.match(this.patterns.assertTextNotPresent);
    if (textNotPresentMatch) {
      return {
        action: 'assert',
        assertion: {
          type: 'text_not_present',
          value: textNotPresentMatch[1]
        }
      };
    }

    const urlEqualsMatch = trimmed.match(this.patterns.assertUrlEquals);
    if (urlEqualsMatch) {
      return {
        action: 'assert',
        assertion: {
          type: 'url_equals',
          value: urlEqualsMatch[1]
        }
      };
    }

    const urlNotEqualsMatch = trimmed.match(this.patterns.assertUrlNotEquals);
    if (urlNotEqualsMatch) {
      return {
        action: 'assert',
        assertion: {
          type: 'url_not_equals',
          value: urlNotEqualsMatch[1]
        }
      };
    }

    const urlEndsWithMatch = trimmed.match(this.patterns.assertUrlEndsWith);
    if (urlEndsWithMatch) {
      return {
        action: 'assert',
        assertion: {
          type: 'url_ends_with',
          value: urlEndsWithMatch[1]
        }
      };
    }

    const urlNotEndsWithMatch = trimmed.match(this.patterns.assertUrlNotEndsWith);
    if (urlNotEndsWithMatch) {
      return {
        action: 'assert',
        assertion: {
          type: 'url_not_ends_with',
          value: urlNotEndsWithMatch[1]
        }
      };
    }

    const elementVisibleMatch = trimmed.match(this.patterns.assertElementVisible);
    if (elementVisibleMatch) {
      return {
        action: 'assert',
        assertion: {
          type: 'element_visible',
          value: elementVisibleMatch[1]
        }
      };
    }

    const elementNotVisibleMatch = trimmed.match(this.patterns.assertElementNotVisible);
    if (elementNotVisibleMatch) {
      return {
        action: 'assert',
        assertion: {
          type: 'element_not_visible',
          value: elementNotVisibleMatch[1]
        }
      };
    }

    throw new Error(`Could not parse instruction: "${instruction}"`);
  }

  extractBaseUrl(steps) {
    const gotoStep = steps.find(step => step.action === 'goto');
    if (gotoStep) {
      try {
        const url = new URL(gotoStep.locator.value);
        return `${url.protocol}//${url.host}`;
      } catch (e) {
        return '';
      }
    }
    return '';
  }

  generateTestName(baseUrl) {
    if (baseUrl) {
      try {
        const url = new URL(baseUrl);
        return `${url.hostname.replace('.', '_')}_test`;
      } catch (e) {
        return 'my_test';
      }
    }
    return 'my_test';
  }

  convert(instructions) {
    console.log(chalk.blue('🔄 Converting instructions to JSON DSL...'));

    const lines = instructions.split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0);

    if (lines.length === 0) {
      throw new Error('No instructions provided');
    }

    const steps = [];
    const errors = [];

    for (let i = 0; i < lines.length; i++) {
      try {
        const step = this.parseInstruction(lines[i]);
        steps.push(step);
        console.log(chalk.green(`✅ Parsed: ${lines[i]}`));
      } catch (error) {
        errors.push(`Line ${i + 1}: ${error.message}`);
        console.log(chalk.red(`❌ Failed: ${lines[i]} - ${error.message}`));
      }
    }

    if (errors.length > 0) {
      throw new Error(`Conversion failed:\n${errors.join('\n')}`);
    }

    // Validate that there's at least one assertion
    const hasAssertion = steps.some(step => step.action === 'assert');
    if (!hasAssertion) {
      throw new Error('Test must contain at least one assertion');
    }

    const baseUrl = this.extractBaseUrl(steps);
    const testName = this.generateTestName(baseUrl);

    const testDSL = {
      meta: {
        name: testName,
        baseUrl: baseUrl
      },
      steps: steps
    };

    return testDSL;
  }

  async saveTest(testDSL, outputPath) {
    const testsDir = path.dirname(outputPath);
    if (!fs.existsSync(testsDir)) {
      fs.mkdirSync(testsDir, { recursive: true });
    }

    const jsonContent = JSON.stringify(testDSL, null, 2);
    fs.writeFileSync(outputPath, jsonContent, 'utf8');
    
    console.log(chalk.green(`💾 Test saved to: ${outputPath}`));
    return outputPath;
  }
}

// Export the class for use as a module
export { EnglishToDSLConverter };

// CLI execution only when run directly
async function main() {
  if (process.argv.length < 3) {
    console.log(chalk.yellow('📝 Usage: node convert.js "<instructions>" [output-file]'));
    console.log(chalk.gray('Example: node convert.js "Go to https://example.com\\nClick Login" tests/my_test.json'));
    process.exit(1);
  }

  const instructions = process.argv[2];
  const outputFile = process.argv[3] || 'tests/my_test.json';

  try {
    const converter = new EnglishToDSLConverter();
    const testDSL = converter.convert(instructions);
    await converter.saveTest(testDSL, outputFile);
    
    console.log(chalk.blue('\n🎉 Conversion completed successfully!'));
    console.log(chalk.cyan(`📋 Test name: ${testDSL.meta.name}`));
    console.log(chalk.cyan(`🌐 Base URL: ${testDSL.meta.baseUrl || 'None'}`));
    console.log(chalk.cyan(`⚡ Steps: ${testDSL.steps.length}`));
    console.log(chalk.gray(`\n🚀 Run test with: node run_dsl.js ${outputFile}`));
    
  } catch (error) {
    console.log(chalk.red(`\n💥 Conversion failed: ${error.message}`));
    process.exit(1);
  }
}

// Only run main() if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
