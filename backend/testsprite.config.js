const path = require('path');

module.exports = {
  // TestSprite Configuration
  apiKey: process.env.TESTSPRITE_API_KEY || 'your-api-key-here',
  
  // Project Configuration
  projectName: 'NyayaAI Backend',
  projectType: 'node-express-api',
  
  // Test Configuration
  testFramework: 'jest',
  testEnvironment: 'node',
  
  // Coverage Configuration
  coverage: {
    enabled: true,
    threshold: 80,
    exclude: [
      'node_modules/**',
      'src/app.js',
      'src/database/mongoose.js',
      'src/tests/**',
      'coverage/**'
    ]
  },
  
  // Test Categories
  categories: {
    unit: {
      pattern: 'src/tests/unit/**/*.test.js',
      description: 'Unit tests for individual components'
    },
    integration: {
      pattern: 'src/tests/integration/**/*.test.js',
      description: 'Integration tests for API endpoints'
    },
    security: {
      pattern: 'src/tests/security/**/*.test.js',
      description: 'Security and vulnerability tests'
    },
    performance: {
      pattern: 'src/tests/performance/**/*.test.js',
      description: 'Performance and load tests'
    }
  },
  
  // Test Execution Configuration
  execution: {
    parallel: true,
    maxWorkers: 4,
    timeout: 30000,
    retries: 2
  },
  
  // Database Configuration
  database: {
    type: 'mongodb',
    useMemoryServer: true,
    connectionString: process.env.MONGODB_URI || 'mongodb://localhost:27017/nyayaai-test'
  },
  
  // API Testing Configuration
  api: {
    baseUrl: process.env.API_BASE_URL || 'http://localhost:3000',
    timeout: 10000,
    headers: {
      'Content-Type': 'application/json'
    }
  },
  
  // Mock Configuration
  mocks: {
    openai: true,
    emailService: true,
    externalAPIs: true
  },
  
  // Reporting Configuration
  reporting: {
    format: ['json', 'html', 'junit'],
    outputDir: 'testsprite-reports',
    includeLogs: true,
    includeScreenshots: false
  },
  
  // Security Testing Configuration
  security: {
    enabled: true,
    tests: [
      'sql-injection',
      'xss-protection',
      'authentication-bypass',
      'authorization-checks',
      'rate-limiting',
      'input-validation'
    ]
  },
  
  // Performance Testing Configuration
  performance: {
    enabled: true,
    loadTests: [
      {
        name: 'auth-endpoint-load',
        endpoint: '/api/auth/login',
        method: 'POST',
        concurrentUsers: 50,
        duration: 30000
      },
      {
        name: 'judgments-endpoint-load',
        endpoint: '/api/judgments',
        method: 'GET',
        concurrentUsers: 100,
        duration: 30000
      }
    ]
  },
  
  // Environment Variables
  env: {
    NODE_ENV: 'test',
    JWT_SECRET: 'test-jwt-secret-key',
    JWT_EXPIRE: '24h',
    MONGODB_URI: 'mongodb://localhost:27017/nyayaai-test',
    OPENAI_API_KEY: 'test-openai-key',
    EMAIL_SERVICE: 'mock',
    RATE_LIMIT_WINDOW: '900000',
    RATE_LIMIT_MAX: '100'
  }
};