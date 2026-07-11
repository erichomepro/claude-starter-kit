---
name: dev-supply-chain-security
description: "Harden Acme's developer supply chain against sophisticated social-engineering + credential-theft attacks (e.g. the Axios/UNC1069 pattern — fake founder, fake Teams meeting, fake 'update this' prompt). Use when: onboarding a new dev or contractor, rotating credentials, reviewing a PR that touches auth/secrets, running a quarterly security drill, responding to an incident, auditing MFA on critical accounts (npm, GitHub, Supabase, Stripe, Resend, Vercel, Cloudflare, Google Workspace), adding a new GitHub Action, bumping a dependency, answering 'are we safe from the Axios-style attack', setting up a new machine. Covers three reinforcing plays: dependency reputation gating, social-engineering drill playbooks, critical-account MFA audit."
metadata:
  version: 1.0.0
  category: security
  source_upgrade: 73024625-a744-42b5-8e26-3683a3a0f6a4
---

# Dev Supply Chain Security Skillset

Three reinforcing plays that close the attack surface exposed by UNC1069-class supply-chain attacks:

1. **Dependency reputation gating** — automate going beyond `npm audit` to weigh maintainer, cadence, and repo signals before a bump lands
2. **Social-engineering drill playbooks** — make sure humans don't click the fake "update this in MS Teams right now" prompt
3. **Critical-account MFA audit** — verify hardware-backed MFA on every account that can push code or deploy

Use in combination with the `npm-supply-chain-auditor` skill (which focuses on per-package signals). This one operates at the dev-lifecycle + human layer.

## When to invoke

| Trigger | What to run |
| :--- | :--- |
| Weekly cron / start of sprint | MFA audit script |
| New dependency in a PR | Reputation gate + `npm-supply-chain-auditor` |
| Any new dev or contractor onboarding | Walk them through the drill playbook |
| Quarterly (first of month every 3 months) | Run a simulated social-engineering exercise |
| Credential rotation | MFA audit + npm token age check |
| A reported "weird MS Teams / Slack message about an urgent update" | Go to incident playbook immediately |

## Play 1 — Dependency Reputation Gating

The npm scanner catches per-package signals. This play catches process signals.

### The reputation questions (answer BEFORE a PR merges)

For every new dependency or version bump in a PR:

1. **Who publishes it?** Single maintainer vs org? Solo maintainers are higher risk.
2. **How old is the project?** < 6 months of GitHub history on a new dep = HIGH caution.
3. **Does the GitHub repo have an OpenSSF Scorecard?** Below 5.0 means skip.
4. **Are there open CVEs?** Run `npm audit --json` on the target version, not just latest.
5. **Does it have `provenance` attestation?** New GitHub Actions "trusted publishing" flag.
6. **Does our use case actually need it?** Often a `import { X } from 'bigdep'` can be replaced with 20 lines of our own code.

A new dep passes ONLY if: named maintainer OR org, > 6mo history OR from a known trusted publisher (Vercel, Supabase, Anthropic, Stripe, Google, Microsoft, Cloudflare, OpenJS Foundation), and either Scorecard ≥ 5.0 or we've done a manual code read.

### Enforcement mechanism

Add a `.github/pull_request_template.md` checkbox:

```markdown
## Dependency review (skip if no package.json change)
- [ ] Ran `npx tsx scripts/security/npm-supply-chain-scan.ts --since 365`
- [ ] Checked OpenSSF Scorecard at https://scorecard.dev (pass ≥ 5.0 OR manual code read)
- [ ] Verified maintainer identity (org or named individual, not anonymous)
- [ ] Confirmed our use case can't be solved with 20 lines of our own code
```

## Play 2 — Social-Engineering Drill Playbook

The Axios attack worked because a developer accepted a MS Teams invite, joined the call, and ran a fake "system update" prompt live on camera. Defense is muscle memory, not policy.

See [references/social-engineering-drills.md](references/social-engineering-drills.md) for 4 ready-to-run drill scenarios. Each is a rehearsed scenario, not a surprise phishing test (those destroy trust).

### The rule (print this, pin it)

> **Nobody at Acme or a partner will ever ask you to:**
> - Paste a command into your terminal during a live video call
> - Run a script from a link shared in chat under time pressure
> - "Update your system" from a popup inside a meeting
> - Install an app to "join the call" that isn't the standard Zoom/Meet/Teams client
>
> If anything like this happens, say "let me call you back on a number I already have" and hang up. Then Discord-ping the founder.

## Play 3 — Critical Account MFA Audit

The weakest account on this list is the attack vector. One compromised GitHub account with push access is a full supply-chain pwn.

### Critical accounts (must have hardware-backed MFA)

| Account | Who has access | MFA requirement |
| :--- | :--- | :--- |
| GitHub (erichomepro, acme org) | the founder, Sheldon | Passkey or hardware key — NOT SMS, NOT TOTP app alone |
| npm | the founder | Passkey or hardware key |
| Supabase | the founder | TOTP minimum; passkey preferred |
| Stripe | the founder | TOTP minimum |
| Resend | the founder | TOTP |
| Vercel | the founder | GitHub SSO (inherits GitHub MFA) |
| Cloudflare | the founder | Hardware key |
| Google Workspace (erichomepro@gmail.com) | the founder | Hardware key + backup keys stored offline |
| Railway | the founder | TOTP |
| Discord | the founder | TOTP + backup codes |

### Run the audit

```bash
npx tsx scripts/security/mfa-audit.ts
```

This script reads `.claude/security-registry.json` (list of critical accounts + expected MFA tier) and prints a checklist for the founder to verify manually. It does NOT touch the accounts — it's a prompt to go check each one in the vendor UI.

Run quarterly, and after any new dev joins.

### Token rotation cadence

| Token | Max age | Rotation trigger |
| :--- | :--- | :--- |
| GitHub PAT (fine-grained) | 90 days | Quarterly cron reminder |
| npm token | 60 days | Every npm supply-chain incident in the news |
| Supabase service role | 180 days | Bi-annual |
| LinkedIn access token | Expires May 2026 | Already on calendar |
| Resend API key | 365 days | Annual |
| Gemini / OpenRouter / KIE | 90 days | Quarterly |
| Discord bot token | 180 days | Bi-annual |

After rotation, grep the repo for the old token's first 8 chars to be sure nothing was committed.

## References

- [scripts/security/npm-supply-chain-scan.ts](../../scripts/security/npm-supply-chain-scan.ts) — per-package scanner (play 1 companion)
- [scripts/security/mfa-audit.ts](../../scripts/security/mfa-audit.ts) — MFA audit prompt
- [references/social-engineering-drills.md](references/social-engineering-drills.md) — 4 drill scenarios
- [references/incident-response-playbook.md](references/incident-response-playbook.md) — "I think I got phished" runbook
- [.claude/security-registry.json](../../.claude/security-registry.json) — source of truth for critical accounts

## Iron law

> **Hardware-backed MFA on every credential that can push code or deploy, or the account doesn't exist.** No TOTP-only GitHub accounts with write access. No SMS-only npm accounts. Ever.
