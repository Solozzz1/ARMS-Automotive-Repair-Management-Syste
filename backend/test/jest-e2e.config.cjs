const path = require('path');

const backendRoot = path.join(__dirname, '..');

/** @type {import('jest').Config} */
module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: backendRoot,
  testEnvironment: 'node',
  testTimeout: 30000,
  maxWorkers: 1,
  testMatch: ['<rootDir>/test/**/*.e2e-spec.ts'],
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },
};
