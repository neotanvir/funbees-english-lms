import fs from "fs";
import path from "path";
import { execSync } from "child_process";

export interface VersionInfo {
  commit: string;
  commitShort: string;
  branch: string;
  buildTimestamp: string;
}

let cachedVersion: VersionInfo | null = null;

/**
 * Resolves application release metadata with fail-safe fallbacks:
 * 1. .commit-info / BUILD_INFO.json / public/version.json (packaged release bundle)
 * 2. git rev-parse (local development / test environment)
 * 3. Environment variables (CI/CD)
 * 4. Fallback defaults
 */
export function getVersionInfo(): VersionInfo {
  if (cachedVersion) {
    return cachedVersion;
  }

  const rootDir = process.cwd();
  const candidateFiles = [
    path.join(rootDir, ".commit-info"),
    path.join(rootDir, "BUILD_INFO.json"),
    path.join(rootDir, "public", "version.json"),
  ];

  for (const filePath of candidateFiles) {
    try {
      if (fs.existsSync(filePath)) {
        const raw = fs.readFileSync(filePath, "utf-8");
        const parsed = JSON.parse(raw);
        if (parsed.commit) {
          cachedVersion = {
            commit: String(parsed.commit),
            commitShort: String(parsed.commitShort || parsed.commit.slice(0, 7)),
            branch: String(parsed.branch || "main"),
            buildTimestamp: String(parsed.buildTimestamp || ""),
          };
          return cachedVersion;
        }
      }
    } catch {
      // Ignore file read/parse errors and continue to fallbacks
    }
  }

  // Fallback to local git CLI if accessible
  try {
    const commit = execSync("git rev-parse HEAD", {
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();

    const commitShort = execSync("git rev-parse --short HEAD", {
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();

    const branch = execSync("git rev-parse --abbrev-ref HEAD", {
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();

    cachedVersion = {
      commit,
      commitShort,
      branch,
      buildTimestamp: new Date().toISOString(),
    };
    return cachedVersion;
  } catch {
    // Fallback to environment variables or unknown
    const commit = process.env.GIT_COMMIT_SHA || process.env.VERCEL_GIT_COMMIT_SHA || "unknown";
    cachedVersion = {
      commit,
      commitShort: commit !== "unknown" ? commit.slice(0, 7) : "unknown",
      branch: process.env.GIT_BRANCH || "main",
      buildTimestamp: new Date().toISOString(),
    };
    return cachedVersion;
  }
}
