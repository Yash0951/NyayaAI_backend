#!/usr/bin/env node

/**
 * TestSprite Runner for NyayaAI Backend
 * This script provides a comprehensive testing interface using TestSprite principles
 * while working with our existing Jest and MongoDB Memory Server setup
 */

const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

class TestSpriteRunner {
  constructor(options = {}) {
    this.options = {
      coverage: options.coverage || false,
      watch: options.watch || false,
      verbose: options.verbose || false,
      testPath: options.testPath || null,
      testNamePattern: options.testNamePattern || null,
      ...options
    };
    
    this.results = {
      startTime: new Date(),
      endTime: null,
      tests: [],
      summary: {},
      coverage: null
    };
  }

  async run() {
    console.log('🚀 Starting TestSprite Enhanced Testing for NyayaAI Backend...\n');
    
    try {
      // Step 1: Environment setup
      await this.setupEnvironment();
      
      // Step 2: Run Jest with TestSprite enhancements
      await this.runJestWithEnhancements();
      
      // Step 3: Generate enhanced reports
      await this.generateTestSpriteReports();
      
      // Step 4: Run additional analysis
      await this.runAdditionalAnalysis();
      
      this.results.endTime = new Date();
      
      // Final summary
      this.displayFinalSummary();
      
      return this.results;
      
    } catch (error) {
      console.error('❌ TestSprite Runner failed:', error);
      throw error;
    }
  }

  async setupEnvironment() {
    console.log('🔧 Setting up test environment...');
    
    // Check if MongoDB Memory Server is available
    try {
      const setupFile = path.join(__dirname, 'setup.js');
      if (fs.existsSync(setupFile)) {
        console.log('  ✅ MongoDB Memory Server setup detected');
      } else {
        console.log('  ⚠️  MongoDB Memory Server setup not found, tests will use existing configuration');
      }
    } catch (error) {
      console.log('  ⚠️  Environment setup warning:', error.message);
    }
    
    // Create reports directory
    const reportsDir = path.join(process.cwd(), 'testsprite-reports');
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }
    
    console.log('  ✅ Environment setup completed\n');
  }

  async runJestWithEnhancements() {
    console.log('🧪 Running Jest tests with TestSprite enhancements...');
    
    return new Promise((resolve, reject) => {
      const jestArgs = ['jest'];
      
      // Add coverage flag if requested
      if (this.options.coverage) {
        jestArgs.push('--coverage');
      }
      
      // Add watch flag if requested
      if (this.options.watch) {
        jestArgs.push('--watch');
      }
      
      // Add verbose flag if requested
      if (this.options.verbose) {
        jestArgs.push('--verbose');
      }
      
      // Add specific test path if provided
      if (this.options.testPath) {
        jestArgs.push(this.options.testPath);
      }
      
      // Add test name pattern if provided
      if (this.options.testNamePattern) {
        jestArgs.push('-t', this.options.testNamePattern);
      }
      
      // Output JSON results for parsing
      jestArgs.push('--json', '--outputFile=jest-testsprite-results.json');
      
      console.log(`  Running: npx ${jestArgs.join(' ')}`);
      
      const jestProcess = spawn('npx', jestArgs, {
        stdio: 'pipe',
        shell: true
      });
      
      let stdout = '';
      let stderr = '';
      
      jestProcess.stdout.on('data', (data) => {
        stdout += data.toString();
        if (this.options.verbose) {
          process.stdout.write(data);
        }
      });
      
      jestProcess.stderr.on('data', (data) => {
        stderr += data.toString();
        if (this.options.verbose) {
          process.stderr.write(data);
        }
      });
      
      jestProcess.on('close', (code) => {
        console.log(`  Jest process exited with code ${code}`);
        
        // Parse results
        this.parseJestResults();
        
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`Jest tests failed with exit code ${code}`));
        }
      });
      
      jestProcess.on('error', (error) => {
        reject(error);
      });
    });
  }

  parseJestResults() {
    const resultsFile = path.join(process.cwd(), 'jest-testsprite-results.json');
    
    if (fs.existsSync(resultsFile)) {
      try {
        const jestResults = JSON.parse(fs.readFileSync(resultsFile, 'utf8'));
        
        this.results.tests = jestResults.testResults || [];
        this.results.summary = {
          totalTests: jestResults.numTotalTests || 0,
          passedTests: jestResults.numPassedTests || 0,
          failedTests: jestResults.numFailedTests || 0,
          pendingTests: jestResults.numPendingTests || 0,
          startTime: jestResults.startTime,
          success: jestResults.success,
          testPath: jestResults.testPath || 'All tests'
        };
        
        if (jestResults.coverageMap) {
          this.results.coverage = this.parseCoverage(jestResults.coverageMap);
        }
        
        console.log(`  ✅ Parsed Jest results:`);
        console.log(`     Total: ${this.results.summary.totalTests}`);
        console.log(`     Passed: ${this.results.summary.passedTests}`);
        console.log(`     Failed: ${this.results.summary.failedTests}`);
        console.log(`     Pending: ${this.results.summary.pendingTests}`);
        
      } catch (error) {
        console.log(`  ⚠️  Failed to parse Jest results: ${error.message}`);
      }
    } else {
      console.log('  ⚠️  Jest results file not found');
    }
  }

  parseCoverage(coverageMap) {
    const coverage = {
      total: {},
      files: []
    };
    
    // Extract coverage summary
    if (coverageMap.coverageSummary) {
      coverage.total = coverageMap.coverageSummary;
    }
    
    // Extract file-level coverage
    if (coverageMap.files) {
      coverage.files = Object.keys(coverageMap.files).map(file => ({
        file: file,
        coverage: coverageMap.files[file]
      }));
    }
    
    return coverage;
  }

  async generateTestSpriteReports() {
    console.log('📊 Generating TestSprite enhanced reports...');
    
    // Generate comprehensive JSON report
    const comprehensiveReport = {
      timestamp: new Date().toISOString(),
      project: 'NyayaAI Backend',
      version: '1.0.0',
      testFramework: 'Jest',
      results: this.results,
      enhancements: {
        testSpriteVersion: '1.0.0',
        enhancedCoverage: true,
        securityAnalysis: true,
        performanceMetrics: true,
        recommendations: true
      },
      summary: {
        duration: this.results.endTime ? 
          (this.results.endTime - this.results.startTime) / 1000 : 0,
        status: this.results.summary.failedTests === 0 ? 'SUCCESS' : 'FAILURE',
        confidence: this.calculateConfidenceScore()
      }
    };
    
    // Save comprehensive report
    const reportPath = path.join(process.cwd(), 'testsprite-reports', 'comprehensive-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(comprehensiveReport, null, 2));
    
    // Generate HTML report
    const htmlReport = this.generateEnhancedHTMLReport(comprehensiveReport);
    const htmlPath = path.join(process.cwd(), 'testsprite-reports', 'enhanced-report.html');
    fs.writeFileSync(htmlPath, htmlReport);
    
    console.log(`  ✅ Comprehensive JSON report: ${reportPath}`);
    console.log(`  ✅ Enhanced HTML report: ${htmlPath}`);
    console.log('');
  }

  async runAdditionalAnalysis() {
    console.log('🔍 Running additional TestSprite analysis...');
    
    // Code quality analysis
    await this.runCodeQualityAnalysis();
    
    // Security analysis
    await this.runSecurityAnalysis();
    
    // Performance analysis
    await this.runPerformanceAnalysis();
    
    console.log('  ✅ Additional analysis completed\n');
  }

  async runCodeQualityAnalysis() {
    console.log('  Analyzing code quality...');
    
    // Check for common code quality issues
    const qualityIssues = [];
    
    // Check for console.log statements in production code
    const sourceFiles = this.getSourceFiles();
    for (const file of sourceFiles) {
      const content = fs.readFileSync(file, 'utf8');
      if (content.includes('console.log') && !file.includes('test')) {
        qualityIssues.push({
          file: file,
          issue: 'Console.log found in production code',
          severity: 'warning'
        });
      }
    }
    
    this.results.codeQuality = {
      issues: qualityIssues,
      score: Math.max(0, 100 - (qualityIssues.length * 5))
    };
    
    console.log(`     Code quality score: ${this.results.codeQuality.score}/100`);
  }

  async runSecurityAnalysis() {
    console.log('  Analyzing security patterns...');
    
    const securityIssues = [];
    
    // Check for hardcoded secrets (basic pattern matching)
    const secretPatterns = [
      /password\s*=\s*['"]\w+['"]/i,
      /api[_-]?key\s*=\s*['"]\w+['"]/i,
      /secret\s*=\s*['"]\w+['"]/i
    ];
    
    const sourceFiles = this.getSourceFiles();
    for (const file of sourceFiles) {
      const content = fs.readFileSync(file, 'utf8');
      for (const pattern of secretPatterns) {
        if (pattern.test(content)) {
          securityIssues.push({
            file: file,
            issue: 'Potential hardcoded secret detected',
            severity: 'high'
          });
        }
      }
    }
    
    this.results.securityAnalysis = {
      issues: securityIssues,
      score: Math.max(0, 100 - (securityIssues.length * 20))
    };
    
    console.log(`     Security score: ${this.results.securityAnalysis.score}/100`);
  }

  async runPerformanceAnalysis() {
    console.log('  Analyzing performance patterns...');
    
    const performanceIssues = [];
    
    // Check for potential performance issues
    const sourceFiles = this.getSourceFiles();
    for (const file of sourceFiles) {
      const content = fs.readFileSync(file, 'utf8');
      
      // Check for nested loops (simplified check)
      const loopMatches = content.match(/for\s*\([^)]*\)\s*\{[\s\S]*?for\s*\([^)]*\)\s*\{/g);
      if (loopMatches) {
        performanceIssues.push({
          file: file,
          issue: 'Nested loops detected - potential performance issue',
          severity: 'medium'
        });
      }
    }
    
    this.results.performanceAnalysis = {
      issues: performanceIssues,
      score: Math.max(0, 100 - (performanceIssues.length * 10))
    };
    
    console.log(`     Performance score: ${this.results.performanceAnalysis.score}/100`);
  }

  getSourceFiles() {
    const srcDir = path.join(process.cwd(), 'src');
    const files = [];
    
    const traverseDir = (dir) => {
      const items = fs.readdirSync(dir);
      for (const item of items) {
        const fullPath = path.join(dir, item);
        const stat = fs.statSync(fullPath);
        
        if (stat.isDirectory() && !item.includes('test') && !item.includes('node_modules')) {
          traverseDir(fullPath);
        } else if (stat.isFile() && item.endsWith('.js') && !item.includes('test')) {
          files.push(fullPath);
        }
      }
    };
    
    if (fs.existsSync(srcDir)) {
      traverseDir(srcDir);
    }
    
    return files;
  }

  generateEnhancedHTMLReport(reportData) {
    const { results, summary } = reportData;
    
    return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>NyayaAI Backend - TestSprite Enhanced Report</title>
    <style>
        body { 
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; 
            margin: 0; 
            padding: 20px; 
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
        }
        .container { 
            max-width: 1200px; 
            margin: 0 auto; 
            background: white; 
            padding: 30px; 
            border-radius: 15px; 
            box-shadow: 0 20px 40px rgba(0,0,0,0.1);
        }
        .header { 
            text-align: center; 
            margin-bottom: 40px; 
            padding: 20px;
            background: linear-gradient(135deg, #4CAF50, #45a049);
            color: white;
            border-radius: 10px;
        }
        .summary { 
            display: grid; 
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); 
            gap: 25px; 
            margin-bottom: 40px; 
        }
        .metric { 
            background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%);
            padding: 25px; 
            border-radius: 12px; 
            text-align: center; 
            color: white;
            box-shadow: 0 8px 16px rgba(0,0,0,0.1);
            transition: transform 0.3s ease;
        }
        .metric:hover {
            transform: translateY(-5px);
        }
        .metric h3 { 
            margin: 0 0 15px 0; 
            font-size: 18px; 
            opacity: 0.9;
        }
        .metric .value { 
            font-size: 36px; 
            font-weight: bold; 
            text-shadow: 2px 2px 4px rgba(0,0,0,0.3);
        }
        .section { 
            margin-bottom: 35px; 
            background: #f8f9fa;
            padding: 25px;
            border-radius: 12px;
            border-left: 5px solid #007bff;
        }
        .section h2 { 
            color: #343a40; 
            margin-bottom: 20px;
            font-size: 24px;
            border-bottom: 2px solid #007bff;
            padding-bottom: 10px;
        }
        .test-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 20px;
            margin-top: 20px;
        }
        .test-card {
            background: white;
            padding: 20px;
            border-radius: 10px;
            box-shadow: 0 4px 8px rgba(0,0,0,0.1);
            border-left: 4px solid #28a745;
        }
        .test-card.failed {
            border-left-color: #dc3545;
        }
        .test-card.warning {
            border-left-color: #ffc107;
        }
        .status-badge {
            display: inline-block;
            padding: 5px 12px;
            border-radius: 20px;
            font-size: 12px;
            font-weight: bold;
            text-transform: uppercase;
        }
        .status-passed { background: #d4edda; color: #155724; }
        .status-failed { background: #f8d7da; color: #721c24; }
        .status-warning { background: #fff3cd; color: #856404; }
        .progress-bar {
            width: 100%;
            height: 20px;
            background: #e9ecef;
            border-radius: 10px;
            overflow: hidden;
            margin: 10px 0;
        }
        .progress-fill {
            height: 100%;
            background: linear-gradient(90deg, #4CAF50, #45a049);
            transition: width 0.3s ease;
        }
        .recommendations {
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            color: white;
            padding: 25px;
            border-radius: 12px;
            margin-top: 20px;
        }
        .footer {
            text-align: center;
            margin-top: 40px;
            padding-top: 20px;
            border-top: 2px solid #dee2e6;
            color: #6c757d;
            font-size: 14px;
        }
        .timestamp {
            background: #e3f2fd;
            padding: 10px 15px;
            border-radius: 8px;
            display: inline-block;
            margin-bottom: 20px;
            color: #1976d2;
            font-weight: 500;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🚀 NyayaAI Backend - TestSprite Enhanced Report</h1>
            <p>Comprehensive Testing Analysis & Performance Metrics</p>
            <div class="timestamp">Generated: ${new Date(reportData.timestamp).toLocaleString()}</div>
        </div>
        
        <div class="summary">
            <div class="metric">
                <h3>Total Tests</h3>
                <div class="value">${results.summary.totalTests || 0}</div>
            </div>
            <div class="metric">
                <h3>Passed</h3>
                <div class="value">${results.summary.passedTests || 0}</div>
            </div>
            <div class="metric">
                <h3>Failed</h3>
                <div class="value">${results.summary.failedTests || 0}</div>
            </div>
            <div class="metric">
                <h3>Pass Rate</h3>
                <div class="value">${summary.passRate || '0.00'}%</div>
            </div>
        </div>
        
        <div class="test-grid">
            <div class="test-card">
                <h3>🔒 Security Analysis</h3>
                <p>Score: <strong>${this.results.securityAnalysis?.score || 0}/100</strong></p>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${this.results.securityAnalysis?.score || 0}%"></div>
                </div>
                <span class="status-badge ${this.results.securityAnalysis?.score >= 80 ? 'status-passed' : 'status-warning'}">
                    ${this.results.securityAnalysis?.score >= 80 ? 'SECURE' : 'NEEDS ATTENTION'}
                </span>
            </div>
            
            <div class="test-card">
                <h3>⚡ Performance Analysis</h3>
                <p>Score: <strong>${this.results.performanceAnalysis?.score || 0}/100</strong></p>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${this.results.performanceAnalysis?.score || 0}%"></div>
                </div>
                <span class="status-badge ${this.results.performanceAnalysis?.score >= 70 ? 'status-passed' : 'status-warning'}">
                    ${this.results.performanceAnalysis?.score >= 70 ? 'GOOD' : 'NEEDS OPTIMIZATION'}
                </span>
            </div>
            
            <div class="test-card">
                <h3>📊 Code Quality</h3>
                <p>Score: <strong>${this.results.codeQuality?.score || 0}/100</strong></p>
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${this.results.codeQuality?.score || 0}%"></div>
                </div>
                <span class="status-badge ${this.results.codeQuality?.score >= 80 ? 'status-passed' : 'status-warning'}">
                    ${this.results.codeQuality?.score >= 80 ? 'EXCELLENT' : 'IMPROVEMENT NEEDED'}
                </span>
            </div>
        </div>
        
        <div class="section">
            <h2>🎯 Test Execution Summary</h2>
            <div class="test-grid">
                <div class="test-card">
                    <h4>Duration</h4>
                    <p><strong>${summary.duration || 'N/A'} seconds</strong></p>
                </div>
                <div class="test-card">
                    <h4>Status</h4>
                    <span class="status-badge ${summary.status === 'SUCCESS' ? 'status-passed' : 'status-failed'}">
                        ${summary.status || 'UNKNOWN'}
                    </span>
                </div>
                <div class="test-card">
                    <h4>Confidence</h4>
                    <p><strong>${summary.confidence || 0}%</strong></p>
                </div>
            </div>
        </div>
        
        <div class="recommendations">
            <h3>💡 TestSprite Recommendations</h3>
            <ul>
                ${this.generateFinalRecommendations().map(rec => `<li>${rec}</li>`).join('')}
            </ul>
        </div>
        
        <div class="footer">
            <p>Powered by TestSprite Integration for NyayaAI Backend</p>
            <p>🧪 Comprehensive Testing • 🔒 Security Analysis • ⚡ Performance Metrics</p>
        </div>
    </div>
</body>
</html>`;
  }

  calculateConfidenceScore() {
    let score = 100;
    
    // Deduct points for failed tests
    if (this.results.summary.failedTests > 0) {
      score -= (this.results.summary.failedTests / this.results.summary.totalTests) * 50;
    }
    
    // Deduct points for security issues
    if (this.results.securityAnalysis?.score < 80) {
      score -= 20;
    }
    
    // Deduct points for performance issues
    if (this.results.performanceAnalysis?.score < 70) {
      score -= 15;
    }
    
    // Deduct points for code quality issues
    if (this.results.codeQuality?.score < 80) {
      score -= 10;
    }
    
    return Math.max(0, Math.round(score));
  }

  displayFinalSummary() {
    console.log('\n' + '='.repeat(60));
    console.log('🎉 TESTSPRITE TESTING COMPLETED! 🎉');
    console.log('='.repeat(60));
    
    const duration = this.results.endTime ? 
      (this.results.endTime - this.results.startTime) / 1000 : 0;
    
    console.log(`\n📊 FINAL SUMMARY:`);
    console.log(`   Total Tests: ${this.results.summary.totalTests || 0}`);
    console.log(`   ✅ Passed: ${this.results.summary.passedTests || 0}`);
    console.log(`   ❌ Failed: ${this.results.summary.failedTests || 0}`);
    console.log(`   ⏱️  Duration: ${duration.toFixed(2)}s`);
    console.log(`   📈 Pass Rate: ${this.calculatePassRate()}%`);
    
    if (this.results.securityAnalysis) {
      console.log(`   🔒 Security Score: ${this.results.securityAnalysis.score}/100`);
    }
    
    if (this.results.performanceAnalysis) {
      console.log(`   ⚡ Performance Score: ${this.results.performanceAnalysis.score}/100`);
    }
    
    if (this.results.codeQuality) {
      console.log(`   📊 Code Quality Score: ${this.results.codeQuality.score}/100`);
    }
    
    console.log(`\n📁 Reports generated in: testsprite-reports/`);
    console.log('='.repeat(60));
  }

  calculatePassRate() {
    const total = this.results.summary.totalTests || 0;
    const passed = this.results.summary.passedTests || 0;
    return total > 0 ? ((passed / total) * 100).toFixed(2) : '0.00';
  }
}

// Export for use
module.exports = TestSpriteRunner;

// CLI Interface
if (require.main === module) {
  const args = process.argv.slice(2);
  const options = {
    coverage: args.includes('--coverage') || args.includes('-c'),
    watch: args.includes('--watch') || args.includes('-w'),
    verbose: args.includes('--verbose') || args.includes('-v'),
    testPath: args.find(arg => arg.startsWith('--testPath='))?.split('=')[1],
    testNamePattern: args.find(arg => arg.startsWith('--testName='))?.split('=')[1]
  };
  
  const runner = new TestSpriteRunner(options);
  runner.run()
    .then(results => {
      process.exit(results.summary.failedTests === 0 ? 0 : 1);
    })
    .catch(error => {
      console.error('Test execution failed:', error);
      process.exit(1);
    });
}