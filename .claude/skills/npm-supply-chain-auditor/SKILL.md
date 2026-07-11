---
name: npm-supply-chain-auditor
description: "Detect npm supply-chain attack indicators before a compromised package reaches production. Use when the user runs `npm install`, upgrades dependencies, reviews package.json diffs, prepares to merge a dep-bump PR, sees a security advisory, or asks to audit the agency's Node projects. Triggers on phrases like 'npm audit', 'supply chain', 'dependency review', 'is this package safe', 'Axios/chalk/event-stream style attack', 'trusted publishing', 'postinstall script', 'new maintainer'. Covers Axios-class compromises: injected dep with no matching GitHub release, brand-new npm account publishing, maintainer-token hijacks, suspicious postinstall hooks."
metadata:
  version: 1.0.0
  category: security
  source_upgrade: 2d3da5f7-58d1-48e7-851f-a64e057dd4a1
---

# npm Supply Chain Auditor

Defends the agency's Node codebases (and client sites we touch) against the npm supply-chain attack pattern seen in Axios 1.14.1 / 0.30.4, event-stream, chalk, and LiteLLM. Your job when this skill is active: run the scanner, read the output, and block or escalate BEFORE `npm install` lands in a branch that auto-deploys.

## When to invoke

- Before merging any PR that touches `package.json` or `package-lock.json`
- When a `.claude/hooks/pre-npm-install.sh` (if configured) fires
- Whenever the research-intel agent flags a new npm supply chain incident
- On a scheduled cadence (weekly) for all active repos under `D:\Agency` and `D:\Clients\*`
- When the user says "check this package", "is X safe to install", "we got flagged", "review deps"

## Attack patterns this skill catches

| Pattern | Example | Signal |
| :--- | :--- | :--- |
| Injected dependency with no GitHub release | `plain-crypto-js` in Axios 1.14.1 | Package is on npm but matching tag is missing from the repo |
| Compromised maintainer token | Axios Sep 2025, chalk May 2024 | Versions published outside the normal release cadence + no GitHub Actions `provenance` attestation |
| Brand-new publisher account | Most typosquat campaigns | `user.created_at` < 90 days or account has fewer than 3 other packages |
| Malicious `postinstall` / `preinstall` | event-stream `flatmap-stream` | Script runs arbitrary code, downloads a blob, or touches `~/.ssh`, `~/.npmrc`, `~/.aws/` |
| Typosquat on popular package | `lodahs` vs `lodash` | Levenshtein distance ≤ 2 from a top-1000 package |
| Long-lived npm token risk | Axios root cause | `.npmrc` in repo, `NODE_AUTH_TOKEN` in CI without rotation policy |

## Procedure

### Step 1 — Run the scanner

```bash
npx tsx scripts/security/npm-supply-chain-scan.ts --target D:/Agency
```

Flags:
- `--target <path>` — directory with a `package.json` (defaults to cwd)
- `--deep` — also walk `node_modules` top-level deps (slower, more thorough)
- `--json` — emit machine-readable JSON (for CI)
- `--since <days>` — only audit deps added/changed in the last N days (default: all)

Output is a table of findings: `HIGH | MEDIUM | LOW` per package, with the signal that fired and a remediation hint.

### Step 2 — Read findings by severity

- **HIGH (block)** — Release published but no matching GitHub tag, OR postinstall script runs curl/wget/bash piped from remote, OR publisher account is < 30 days old. Stop the merge; open a ticket; rotate any token that handled this install.
- **MEDIUM (investigate)** — Typosquat distance ≤ 2, maintainer changed in last 90 days, publish time > 1 standard deviation off normal cadence. Verify with upstream before merging.
- **LOW (note)** — Missing provenance attestation on a popular package (informational — most old packages don't have it yet).

### Step 3 — Remediate

If HIGH fires:
1. **Do not** run `npm install` on the affected version. If already installed, `rm -rf node_modules package-lock.json` and pin to the previous known-good version.
2. If the compromised package touched any environment with secrets, rotate every credential that was in scope for that machine — npm token, GitHub PAT, AWS keys, Supabase service key, Resend key, Gemini key. The RAT from the Axios attack exfiltrated exactly these.
3. Audit `~/.npmrc` for `//registry.npmjs.org/:_authToken=` and confirm it's absent or pointing to a short-lived token.
4. File an entry in `docs/security-incidents/YYYY-MM-DD-<package>.md` describing detection, blast radius, and rotation status.

### Step 4 — Harden going forward

- Add `"publishConfig": { "provenance": true }` to any agency-owned npm packages (none currently shipped, but set the default).
- Prefer GitHub Actions "trusted publishing" over long-lived npm tokens.
- Add `.github/dependabot.yml` with a 7-day review window so human eyes land on every bump.
- Pin critical prod deps to exact versions in `package.json` (no `^`, no `~`) for anything that handles credentials or runs in CI.

## References

- [scripts/security/npm-supply-chain-scan.ts](../../scripts/security/npm-supply-chain-scan.ts) — the scanner
- [references/known-incidents.md](references/known-incidents.md) — catalog of past npm attacks and the signal that would have caught each

## Iron law

> No `npm install` on a package that fires HIGH, no exception — even if the user says it's urgent. Supply-chain RATs have a 24-hour monetization window and the agency handles too many client credentials to absorb a single miss.
