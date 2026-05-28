/**
 * For a detailed explanation regarding each configuration property, visit:
 * https://jestjs.io/docs/configuration
 */

import type {Config} from 'jest';

const config: Config = {
  // Automatically clear mock calls, instances, contexts and results before every test
  clearMocks: true,

  // Indicates whether the coverage information should be collected while executing the test
  collectCoverage: true,

  // The directory where Jest should output its coverage files
  coverageDirectory: "coverage",

  // An array of regexp pattern strings used to skip coverage collection
  coveragePathIgnorePatterns: [
    "/node_modules/",
    "/src/prisma/",
    "/src/components/ui/",
  ],

  // Indicates which provider should be used to instrument code for coverage
  coverageProvider: "v8",

  // An array of file extensions your modules use
  moduleFileExtensions: [
    "js",
    "mjs",
    "cjs",
    "jsx",
    "ts",
    "mts",
    "cts",
    "tsx",
    "json",
    "node"
  ],

  // Map @/* path alias to src/*
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/src/$1",
  },

  // A list of paths to directories that Jest should use to search for files in
  roots: [
    "<rootDir>"
  ],

  // The test environment that will be used for testing
  testEnvironment: "jsdom",

  // The glob patterns Jest uses to detect test files
  testMatch: [
    "**/?(*.)+(spec).?([mc])[jt]s?(x)",
  ],

  // An array of regexp pattern strings that are matched against all test paths, matched tests are skipped
  testPathIgnorePatterns: [
    "/node_modules/",
    "/.next/",
  ],

  // Setup file for jest-dom matchers and global mocks
  setupFilesAfterEnv: [
    "<rootDir>/jest.setup.ts",
  ],

  // Collect coverage from src/ only, excluding generated code
  collectCoverageFrom: [
    "src/**/*.{ts,tsx}",
    "!src/prisma/**",
    "!src/components/ui/**",
    "!src/**/index.ts",
    "!src/test-utils/**",
    "!src/**/*.spec.{ts,tsx}",
    "!src/instrumentation.ts",
    "!src/instrumentation-client.ts",
    "!src/jest-dom.d.ts",
    "!src/types/next-auth.d.ts",
    "!src/lib/auth.ts",
    "!src/lib/db.ts",
    "!src/proxy.ts",
    "!src/components/theme-provider.tsx",
    "!src/app/api/auth/**/route.ts",
  ],

  // Use ts-jest for TypeScript transformation
  transform: {
    "^.+\\.tsx?$": "ts-jest",
  },

  // Override jsdom's default "browser" export condition so that packages like
  // @azure/identity resolve to their CJS ("require") build instead of the ESM
  // browser build (dist/browser/index.js).  Without this, jsdom injects the
  // "browser" condition which causes "Unexpected token 'export'" errors.
  testEnvironmentOptions: {
    customExportConditions: ["node", "require", "default"],
  },

  // An array of regexp pattern strings that are matched against all source file paths, matched files will skip transformation
  transformIgnorePatterns: [
    "/node_modules/",
    "\\.pnp\\.[^\\/]+$"
  ],
};

export default config;
