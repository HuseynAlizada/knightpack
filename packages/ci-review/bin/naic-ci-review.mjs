#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const MAX_DIFF_BYTES = 200_000;
const REQUIRED_ENV = [
  'ANTHROPIC_API_KEY',
  'GITLAB_REVIEW_TOKEN',
  'CI_API_V4_URL',
  'CI_PROJECT_ID',
  'CI_MERGE_REQUEST_IID',
  'CI_MERGE_REQUEST_DIFF_BASE_SHA',
];

const DEFAULT_INSTRUCTIONS = `You are a senior reviewer. Review the merge request diff given on stdin.
Report only real problems: bugs, security issues, broken project rules, missing error handling.
For each finding give the file, the line, what is wrong and a short fix. Skip praise and style nits.
If there is nothing worth reporting, answer with one line saying so.`;

function fail(message) {
  console.error(`naic-ci-review: ${message}`);
  process.exit(1);
}

function readIfExists(filePath) {
  return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : null;
}

function getInstructions() {
  const reviewerAgent = readIfExists(path.join('.claude', 'agents', 'code-reviewer.md'));
  const rulesDir = path.join('.claude', 'rules');
  const hasRules = fs.existsSync(rulesDir);
  const rulesHint = hasRules
    ? '\nThe project rules are in .claude/rules/ — read the ones that apply to the changed files.'
    : '';
  const base = reviewerAgent ?? DEFAULT_INSTRUCTIONS;
  return `${base}${rulesHint}\nWrite the review in Markdown. Keep it under 60 lines.`;
}

function getDiff(baseSha) {
  const diffResult = spawnSync('git', ['diff', `${baseSha}...HEAD`], {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
  });
  if (diffResult.status !== 0) fail(`git diff failed: ${diffResult.stderr}`);
  const fullDiff = diffResult.stdout;
  if (Buffer.byteLength(fullDiff) <= MAX_DIFF_BYTES) return { diff: fullDiff, isTruncated: false };
  return { diff: fullDiff.slice(0, MAX_DIFF_BYTES), isTruncated: true };
}

function runClaude(instructions, diff) {
  const claudeArgs = [
    '-y',
    '@anthropic-ai/claude-code',
    '-p',
    instructions,
    '--output-format',
    'text',
    '--allowedTools',
    'Read,Grep,Glob',
  ];
  if (process.env.CLAUDE_REVIEW_MODEL) claudeArgs.push('--model', process.env.CLAUDE_REVIEW_MODEL);
  const claudeResult = spawnSync('npx', claudeArgs, {
    input: diff,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
  if (claudeResult.status !== 0)
    fail(`claude exited with ${claudeResult.status}: ${claudeResult.stderr}`);
  return claudeResult.stdout.trim();
}

async function postNote(body) {
  const { CI_API_V4_URL, CI_PROJECT_ID, CI_MERGE_REQUEST_IID, GITLAB_REVIEW_TOKEN } = process.env;
  const notesUrl = `${CI_API_V4_URL}/projects/${CI_PROJECT_ID}/merge_requests/${CI_MERGE_REQUEST_IID}/notes`;
  const response = await fetch(notesUrl, {
    method: 'POST',
    headers: { 'PRIVATE-TOKEN': GITLAB_REVIEW_TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify({ body }),
  });
  if (!response.ok) fail(`posting the note failed with HTTP ${response.status}`);
}

async function main() {
  const missingEnv = REQUIRED_ENV.filter((name) => !process.env[name]);
  if (missingEnv.length) fail(`missing CI variables: ${missingEnv.join(', ')}`);

  const { diff, isTruncated } = getDiff(process.env.CI_MERGE_REQUEST_DIFF_BASE_SHA);
  if (!diff.trim()) {
    console.log('naic-ci-review: empty diff, nothing to review');
    return;
  }

  const review = runClaude(getInstructions(), diff);
  const truncatedNotice = isTruncated
    ? `\n\n> The diff was larger than ${MAX_DIFF_BYTES / 1000} KB, only the first part was reviewed.`
    : '';
  await postNote(`### 🤖 AI review\n\n${review}${truncatedNotice}`);
  console.log('naic-ci-review: review posted');
}

main();
