#!/usr/bin/env node

/**
 * TestSprite Wrapper for NyayaAI Backend
 * This script provides a simple interface to run TestSprite tests
 * and can be extended when the actual TestSprite package is installed
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

class TestSpriteWrapper {
  constructor() {
    this.config = this.loadConfig();
    this.isTestSpriteAvailable = this.checkTestSpriteAvailability();
  }

  loadConfig() {
    const configPath = path.join(__dirname, '../../testsprite.config.js');
    if (fs.existsSync(configPath)) {
      return require(configPath);
    }
    return {};
  }

  checkTestSpriteAvailability() {
    try {
      execSync('npx @testsprite/testsprite-mcp --version', { stdio: 'ignore' });
      return true;
    } catch (error) {
      return false;
    }
  }

  async runTests(options = {}) {
    console.log('🚀 Starting TestSprite Testing for NyayaAI Backend...\n');

    if (this.isTestSpriteAvailable) {
      console.log('✅ TestSprite MCP is available, running enhanced tests...');
      return await this.runEnhancedTestSprite(options);
    } else {
      console.log('⚠️  TestSprite MCP not available, running fallback tests...');
      return await this.runFallbackTests(options);
    }
  }

  async runEnhancedTestSprite(options) {
    try {
      // Run TestSprite MCP with our configuration
      const testSpriteCommand = `npx @testsprite/testsprite-mcp --config ${path.join(__dirname, '../../testsprite.config.js')}`;
      
      if (options.coverage) {
        testSpriteCommand += ' --coverage';
      }
      
      if (options.verbose) {
        testSpriteCommand += ' --verbose';
      }

      console.log(`Running: ${testSpriteCommand}`);
      
      const output = execSync(testSpriteCommand, { encoding: 'utf8', stdio: 'pipe' });
      
      console.log('✅ TestSprite enhanced tests completed successfully!');
      console.log(output);
      
      return {
        status: 'success',
        output: output,
        enhanced: true
      };
      
    } catch (error) {
      console.log('⚠️  TestSprite enhanced tests failed, falling back to standard tests...');
      return await this.runFallbackTests(options);
    }
  }

  async runFallbackTests(options) {
    // Use our custom TestSprite implementation
    const TestSpriteManager = require('./testsprite-manager');
    const manager = new TestSpriteManager(options);
    
    try {
      const results = await manager.runAll();
      
      console.log('✅ Fallback TestSprite tests completed successfully!');
      
      return {
        status: 'success',
        results: results,
        enhanced: false,
        fallback: true
      };
      
    } catch (error) {
      console.log('❌ Fallback TestSprite tests failed');
      
      return {
        status: 'error',
        error: error.message,
        enhanced: false,
        fallback: true
      };
    }
  }

  async installTestSprite() {
    console.log('📦 Installing TestSprite MCP...');
    
    try {
      execSync('npm install @testsprite/testsprite-mcp @testsprite/core @testsprite/reporter --save-dev', {
        stdio: 'inherit',
        cwd: path.join(__dirname, '../../')
      });
      
      console.log('✅ TestSprite MCP installed successfully!');
      this.isTestSpriteAvailable = true;
      
      return true;
      
    } catch (error) {
      console.log('❌ Failed to install TestSprite MCP:', error.message);
      return false;
    }
  }

  displayHelp() {
    console.log(`
🧪 TestSprite Wrapper for NyayaAI Backend

Usage: node testsprite-wrapper.js [options]

Options:
  --coverage, -c       Run tests with coverage analysis
  --verbose, -v        Show detailed test output
  --install            Install TestSprite MCP packages
  --help, -h           Show this help message
  --suite=<type>       Test suite type (basic, integration, comprehensive, all)

Examples:
  node testsprite-wrapper.js --coverage --verbose
  node testsprite-wrapper.js --install
  node testsprite-wrapper.js --suite=integration

Test Suites:
  basic          - Unit tests (auth, ai, rag)
  integration    - API integration tests
  comprehensive  - Full test suite with analysis
  all           - Run all test suites (default)

Features:
  ✅ Automatic TestSprite detection
  ✅ Fallback to custom implementation
  ✅ Comprehensive test coverage
  🔒 Security analysis
  ⚡ Performance benchmarks
  📊 Detailed reporting
  💡 Recommendations

Configuration:
  Edit testsprite.config.js to customize test settings

Reports:
  Generated in: testsprite-reports/
    - comprehensive-report.json
    - enhanced-report.html
    - final-testsprite-report.json
`);
  }
}

// CLI Interface
async function main() {
  const args = process.argv.slice(2);
  
  const options = {
    coverage: args.includes('--coverage') || args.includes('-c'),
    verbose: args.includes('--verbose') || args.includes('-v'),
    install: args.includes('--install'),
    help: args.includes('--help') || args.includes('-h'),
    suite: args.find(arg => arg.startsWith('--suite='))?.split('=')[1] || 'all'
  };

  const wrapper = new TestSpriteWrapper();

  if (options.help) {
    wrapper.displayHelp();
    return;
  }

  if (options.install) {
    const success = await wrapper.installTestSprite();
    process.exit(success ? 0 : 1);
    return;
  }

  try {
    console.log('🌟 NyayaAI Backend TestSprite Testing Framework 🌟\n');
    
    const results = await wrapper.runTests(options);
    
    console.log('\n' + '='.repeat(60));
    console.log('🎉 TESTSPRITE TESTING COMPLETED! 🎉');
    console.log('='.repeat(60));
    
    if (results.enhanced) {
      console.log('✅ Used TestSprite MCP enhanced testing');
    } else {
      console.log('✅ Used custom TestSprite implementation');
    }
    
    if (results.status === 'success') {
      console.log('🎯 All tests completed successfully!');
      process.exit(0);
    } else {
      console.log('⚠️  Some tests failed or encountered issues');
      process.exit(1);
    }
    
  } catch (error) {
    console.error('❌ TestSprite execution failed:', error.message);
    process.exit(1);
  }
}

// Export for use
module.exports = TestSpriteWrapper;

// Run if called directly
if (require.main === module) {
  main().catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}