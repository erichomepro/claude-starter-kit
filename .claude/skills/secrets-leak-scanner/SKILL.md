---
name: secrets-leak-scanner
description: "Block accidental API key + credential leaks before they reach git history. Scans files, staged diffs, or agent-generated outputs for Stripe keys, Supabase service-role tokens, OpenAI/Anthropic/OpenRouter/Gemini/KIE keys, GitHub PATs, Resend keys, Discord bot tokens, JWTs, SSH private keys, and AWS access keys. Use when: about to commit, preparing a client handoff, writing a blog post that references internal configs, an AI agent emits a long text response with unknown content, publishing anything to GitHub or a client repo, or reviewing a log file before sharing. Wire into pre-commit + CI so it runs without being remembered."
metadata:
  version: 1.0.0
  category: security
  source_upgrade: "cc782ed9-39b4-40ed-9551-b2bfc6fce441, 4d846952-3ab4-4b57-ad2d-7cbeade8d6c1"
---

# Secrets Leak Scanner

Credentials committed to git are credentials compromised. Even a force-push doesn't remove them — GitHub indexes public commits within seconds, and private repos leak through forks, cached mirrors, or accidental public-toggle clicks. This skill catches them before they land.

## When to invoke

| Trigger | Action |
| :--- | :--- |
| About to `git commit` | Run scanner on staged diff |
| Preparing a PR | Run scanner on the entire branch diff |
| Agent about to write a file (article, report, export) | Scan the agent's output before save |
| Client handoff / tarball / zip export | Scan the full directory |
| Reviewing a log file before sharing with a partner | Scan the log |
| A teammate says "what's my Supabase key again?" | Do not Discord it. Do not paste it. Have them retrieve from the dashboard. |

## Procedure

### Step 1 — Run the scanner

```bash
npx tsx scripts/security/secrets-leak-scan.ts --target D:/Agency
npx tsx scripts/security/secrets-leak-scan.ts --file path/to/log.txt
# Staged-only scan: feed file list on stdin
git diff --cached --name-only | npx tsx scripts/security/secrets-leak-scan.ts --stdin
```

Flags:
- `--target <path>` — directory to scan recursively
- `--file <f>` — scan a single file
- `--stdin` — read newline-separated file paths from stdin (use for pre-commit or CI staged-diff scanning)
- `--json` — machine-readable output for CI

Output: one finding per suspected secret with file path, line, matched pattern name, and a masked preview (first 4 chars + `***`).

Exit code:
- `0` — no secrets found
- `2` — secrets found (blocks CI + pre-commit hooks)

### Step 2 — If something fires

1. **Do not** commit. Do not push.
2. If the secret is real, treat it as compromised and rotate immediately. See `dev-supply-chain-security/references/incident-response-playbook.md` for the 15-minute rotation runbook.
3. Remove it from the file. Reference the env var, not the literal value.
4. If the secret already shipped to a commit (even un-pushed), rewrite history with `git filter-repo --replace-text` or start over in a new clone. Amending the last commit is not enough.
5. Scan the remote: if it made it to origin, the key is in a public mirror somewhere. Rotate no matter what.

### Step 3 — If it's a false positive

The scanner is aggressive by design. When a match is wrong (test fixture, example key in docs, template placeholder):

1. Add a suppressing `// secrets-leak-scan: allow <reason>` comment on the same line
2. Or add to the project-level `.secrets-leak-allowlist.json`:
   ```json
   { "allow": [ { "file": "docs/examples/*.md", "pattern": "stripe_test_key", "reason": "sk_test_* examples in docs" } ] }
   ```
3. Never add `sk_live_*`, `SUPABASE_SERVICE_ROLE`, or real tokens to the allowlist. If it's a real key, the answer is rotation, not suppression.

## Patterns detected

| Vendor | Pattern | Example prefix |
| :--- | :--- | :--- |
| Stripe live | `sk_live_[A-Za-z0-9]{24,}` | `sk_live_51H...` |
| Stripe restricted | `rk_live_[A-Za-z0-9]{24,}` | `rk_live_51H...` |
| Stripe test (warn only) | `sk_test_[A-Za-z0-9]{24,}` | `sk_test_4e...` |
| Supabase service role | `eyJ[A-Za-z0-9_\-]{30,}\.[A-Za-z0-9_\-]{100,}\.[A-Za-z0-9_\-]{30,}` in code adjacent to `service_role` | JWT |
| OpenAI | `sk-[A-Za-z0-9]{32,}` | `sk-proj-...` |
| Anthropic | `sk-ant-[A-Za-z0-9_\-]{60,}` | `sk-ant-api03-...` |
| OpenRouter | `sk-or-[A-Za-z0-9_\-]{32,}` | `sk-or-v1-...` |
| Google AI / GCP | `AIza[0-9A-Za-z_\-]{35}` | `AIzaSy...` |
| KIE | (custom project pattern — configurable) | |
| Resend | `re_[A-Za-z0-9_]{20,}` | `re_123...` |
| Discord bot token | `[MN][A-Za-z0-9]{23}\.[\w\-]{6}\.[\w\-]{27,}` | `MTI4...` |
| GitHub PAT (classic) | `ghp_[A-Za-z0-9]{36}` | `ghp_...` |
| GitHub PAT (fine-grained) | `github_pat_[A-Za-z0-9_]{80,}` | `github_pat_...` |
| GitHub OAuth | `gho_[A-Za-z0-9]{36}` | |
| JWT (generic) | `ey[A-Za-z0-9_\-]{20,}\.ey[A-Za-z0-9_\-]{20,}\.[A-Za-z0-9_\-]{20,}` | |
| AWS access key | `AKIA[0-9A-Z]{16}` | `AKIAIOSFO...` |
| AWS secret (heuristic) | 40-char base64 next to the access key | |
| SSH private key | `-----BEGIN (RSA|OPENSSH|EC|DSA) PRIVATE KEY-----` | |
| Twilio | `AC[a-f0-9]{32}` / `SK[a-f0-9]{32}` | |
| SendGrid | `SG\.[A-Za-z0-9_\-]{22}\.[A-Za-z0-9_\-]{43}` | |

### High-entropy fallback

For unknown credential types, the scanner also flags any string of 40+ characters with Shannon entropy > 4.5 that appears adjacent to a variable name containing `token|key|secret|password|credential`. This catches custom internal tokens even without a pre-registered pattern.

## Integration points

### Pre-commit hook

Add to `.git/hooks/pre-commit` (or via `husky` / `simple-git-hooks`):

```sh
#!/bin/sh
git diff --cached --name-only --diff-filter=ACMR | npx tsx scripts/security/secrets-leak-scan.ts --stdin || exit 1
```

### CI (GitHub Actions)

```yaml
- name: Scan for leaked secrets
  run: npx tsx scripts/security/secrets-leak-scan.ts --target . --json
```

### Agent output gate

In `src/lib/agent-output-gate.ts` (to be wired): call the scanner on every agent-produced long-form output before persisting to disk.

### Schedule

Weekly cron: scan all repos under `D:\Agency` + `D:\Clients\*`. The `dev-supply-chain-security` skill's quarterly MFA audit complements this.

## Iron law

> **Scanner HIGH = rotate, not suppress.** If a real credential matched, the fix is always rotation. Suppression is only for documented false positives (test fixtures, doc examples). Ever.

## References

- [scripts/security/secrets-leak-scan.ts](../../scripts/security/secrets-leak-scan.ts) — the scanner
- [dev-supply-chain-security](../dev-supply-chain-security/SKILL.md) — complementary skill covering MFA, drills, and the incident-response playbook that fires after a leak
- [npm-supply-chain-auditor](../npm-supply-chain-auditor/SKILL.md) — dependency-side of the same threat model
