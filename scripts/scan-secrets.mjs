import { execFileSync } from "node:child_process";
import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { join, sep } from "node:path";

const maxFileBytes = 8 * 1024 * 1024;
const patterns = [
  ["AWS access key ID", /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
  ["GitHub token", /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{30,})\b/],
  ["Stripe secret", /\b(?:(?:sk|rk)_(?:live|test)_|whsec_)[A-Za-z0-9_-]{16,}\b/],
  ["OpenAI API key", /\bsk-[A-Za-z0-9_-]{20,}\b/],
  ["PEM private key", /-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----/],
];
const assignment = /^\s*(?:export\s+)?(?:AWS_SECRET_ACCESS_KEY|AWS_SESSION_TOKEN|STRIPE_SECRET_KEY|STRIPE_WEBHOOK_SECRET|SUPABASE_SERVICE_ROLE_KEY|SUPABASE_ANON_KEY|OPENAI_API_KEY|GITHUB_TOKEN|GH_TOKEN)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^"'#\s]+))/;
const placeholder = /^(?:<[^>]*>|\$\{[^}]*\}|\$[A-Z_][A-Z0-9_]*|\{\{.*\}\})$/i;

function git(args, cwd) {
  return execFileSync("git", args, {
    cwd,
    maxBuffer: maxFileBytes,
    stdio: ["ignore", "pipe", "ignore"],
  });
}

function gitPaths(args, cwd) {
  return git(args, cwd).toString("utf8").split("\0").filter(Boolean);
}

function matchSecret(text) {
  for (const [kind, pattern] of patterns) {
    const match = pattern.exec(text);
    if (match) return { kind, value: match[0] };
  }
  const match = assignment.exec(text);
  const value = (match?.[1] ?? match?.[2] ?? match?.[3])?.trim();
  if (value && !placeholder.test(value)) return { kind: "credential assignment", value };
}

function scanFile(path, contents) {
  if (!contents || contents.subarray(0, 8000).includes(0)) return [];
  const findings = [];
  const lines = contents.toString("utf8").split(/\r?\n/);
  for (const [index, line] of lines.entries()) {
    const match = matchSecret(line);
    if (!match) continue;
    const filename = path.includes(match.value) || matchSecret(path) ? "[path redacted]" : path;
    findings.push(`${JSON.stringify(filename)}:${index + 1}: ${match.kind}`);
  }
  return findings;
}

function scanRepository() {
  const root = realpathSync(git(["rev-parse", "--show-toplevel"]).toString("utf8").replace(/\r?\n$/, ""));
  const paths = new Set(gitPaths(["ls-files", "-z", "--cached", "--others", "--exclude-standard"], root));
  const staged = gitPaths(["diff", "--cached", "--name-only", "--diff-filter=ACMRT", "--no-renames", "--ignore-submodules=all", "-z"], root);
  const findings = new Map();

  for (const path of paths) {
    const absolute = join(root, path);
    const file = lstatSync(absolute, { throwIfNoEntry: false });
    if (!file?.isFile() || file.size > maxFileBytes || !realpathSync(absolute).startsWith(root + sep)) continue;
    for (const finding of scanFile(path, readFileSync(absolute))) findings.set(finding, "");
  }
  for (const path of staged) {
    const object = `:${path}`;
    if (Number(git(["cat-file", "-s", object], root)) > maxFileBytes) continue;
    for (const finding of scanFile(path, git(["cat-file", "blob", object], root))) {
      if (!findings.has(finding)) findings.set(finding, " (staged)");
    }
  }
  return findings;
}

try {
  const findings = scanRepository();
  if (findings.size) {
    for (const [finding, source] of findings) console.error(`[secret-scan] ${finding}${source}`);
    process.exitCode = 1;
  } else {
    console.log("[secret-scan] No potential secrets found.");
  }
} catch {
  console.error("[secret-scan] Could not complete the scan. Run from a readable Git worktree with Git available.");
  process.exitCode = 2;
}
