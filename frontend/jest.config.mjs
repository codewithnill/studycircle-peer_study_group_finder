// the settings of jest, the tool that runs the frontend tests ("npm run test").
// this file is plain javascript (.mjs), so every node version can read it without an extra tool.

// borrows the helper from next.js that prepares jest for a next.js app:
// it reads next.config.ts and the .env files, and turns typescript and jsx into plain javascript.
import nextJest from "next/jest.js";

// one fixed time zone for every computer, so a test about times gives the same result everywhere.
// bangladesh time is used, because it is 6 hours ahead of utc and shows day changes clearly.
process.env.TZ = "Asia/Dhaka";

// "dir" tells the helper where the next.js app is.
const createJestConfig = nextJest({ dir: "./" });

/** @type {import("jest").Config} */
const config = {
  // jsdom is a pretend browser, so components can be drawn without a real one.
  testEnvironment: "jsdom",
  // runs before each test file.
  setupFilesAfterEnv: ["<rootDir>/jest.setup.ts"],
  // "@/..." means "src/...", the same as in tsconfig.json.
  moduleNameMapper: { "^@/(.*)$": "<rootDir>/src/$1" },
};

// the helper adds the next.js parts to the settings above.
export default createJestConfig(config);
