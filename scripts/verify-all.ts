import { spawnSync, execSync } from "child_process";

interface SuiteConfig {
  id: string;
  name: string;
  command: string;
  countExtractor?: (output: string) => string;
}

const suites: SuiteConfig[] = [
  { id: "lint", name: "ESLint", command: "npm run lint" },
  { id: "tsc", name: "TypeScript", command: "npx tsc --noEmit" },
  { id: "auth", name: "Auth & RBAC", command: "npm run test:auth" },
  { id: "phase1", name: "Phase 1 Master", command: "npm run test:phase1" },
  {
    id: "phase2",
    name: "Phase 2 Learning",
    command: "npm run test:phase2",
    countExtractor: (out) => {
      const m = out.match(/PHASE 2 TEST SUMMARY:\s*(\d+\/\d+)/i);
      return m ? m[1] : "OK";
    },
  },
  {
    id: "phase3",
    name: "Phase 3 Admin",
    command: "npm run test:phase3",
    countExtractor: (out) => {
      const m = out.match(/PHASE 3 TEST SUMMARY:\s*(\d+\/\d+)/i);
      return m ? m[1] : "OK";
    },
  },
  {
    id: "security",
    name: "Security Regression",
    command: "npm run test:security",
    countExtractor: (out) => {
      const m = out.match(/SECURITY (?:REGRESSION )?SUITE:\s*(\d+\/\d+)/i);
      return m ? m[1] : "OK";
    },
  },
  {
    id: "learning",
    name: "E2E Learning Proof",
    command: "npm run verify:learning",
    countExtractor: (out) => {
      const m = out.match(/VERIFICATION RESULTS:\s*(\d+\/\d+)/i);
      return m ? m[1] : "OK";
    },
  },
  {
    id: "announcements",
    name: "Course Announcements",
    command: "npm run test:announcements",
    countExtractor: (out) => {
      const m = out.match(/ANNOUNCEMENTS & NOTIFICATIONS SUITE:\s*(\d+\/\d+)/i);
      return m ? m[1] : "OK";
    },
  },
  {
    id: "bkash",
    name: "bKash Integration",
    command: "npm run test:bkash",
    countExtractor: (out) => {
      const m = out.match(/BKASH INTEGRATION REGRESSION SUITE:\s*(\d+\/\d+)/i);
      return m ? m[1] : "OK";
    },
  },
  { id: "build", name: "Next.js Build", command: "npm run build" },
  { id: "smoke", name: "Smoke Test", command: "npm run smoke:test" },
];

async function main() {
  console.log("=======================================================");
  console.log("  FUNBEES LMS — UNIFIED MASTER VERIFICATION SUITE");
  console.log("=======================================================\n");

  const results: Record<string, string> = {};
  let passedCount = 0;
  let hasFailure = false;

  for (let i = 0; i < suites.length; i++) {
    const s = suites[i];
    console.log(`[${i + 1}/${suites.length}] Running ${s.name} (${s.command})...`);

    const start = Date.now();
    const proc = spawnSync(s.command, {
      shell: true,
      encoding: "utf-8",
      env: { ...process.env, FORCE_COLOR: "1" },
    });
    const duration = ((Date.now() - start) / 1000).toFixed(1);

    const fullOutput = `${proc.stdout || ""}\n${proc.stderr || ""}`;

    if (proc.status !== 0) {
      console.error(`  ❌ ${s.name} FAILED with exit code ${proc.status} (${duration}s)`);
      console.error(proc.stdout);
      console.error(proc.stderr);
      results[s.id] = "FAIL";
      hasFailure = true;
    } else {
      let metric = "OK";
      if (s.countExtractor) {
        metric = s.countExtractor(fullOutput);
      }
      results[s.id] = metric;
      passedCount++;
      console.log(`  ✔ ${s.name} PASSED (${metric}) [${duration}s]`);
    }
    console.log("");
  }

  const summaryItems = [
    `lint: ${results.lint}`,
    `tsc: ${results.tsc}`,
    `auth: ${results.auth}`,
    `phase1: ${results.phase1}`,
    `phase2: ${results.phase2}`,
    `phase3: ${results.phase3}`,
    `security: ${results.security}`,
    `learning: ${results.learning}`,
    `announcements: ${results.announcements}`,
    `bkash: ${results.bkash}`,
    `build: ${results.build}`,
    `smoke: ${results.smoke}`,
  ].join(", ");

  let commitShort = "dev";
  try {
    commitShort = execSync("git rev-parse --short HEAD", {
      encoding: "utf-8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    commitShort = process.env.GIT_COMMIT_SHORT || "unknown";
  }

  const consolidatedLine = `VERIFY:ALL (${commitShort}) — ${passedCount}/${suites.length} SUITES PASSED (${summaryItems}) -> ${
    hasFailure ? "FAIL" : "ALL CHECKS PASSED"
  }`;

  console.log("==========================================================================================");
  console.log(consolidatedLine);
  console.log("==========================================================================================");

  if (hasFailure) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("verify:all fatal error:", err);
  process.exit(1);
});
