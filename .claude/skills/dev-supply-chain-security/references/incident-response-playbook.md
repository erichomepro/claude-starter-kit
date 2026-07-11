# "I think I got phished" — Incident Response Playbook

If you ran a command, pasted a token, clicked a suspicious link, or installed something you shouldn't have, follow this checklist in order. Speed matters — RATs have a 24-hour monetization window before the attacker moves the stolen creds.

## Minute 0 — Contain

1. **Unplug or disable Wi-Fi on the compromised machine.** Don't power it off — forensics wants the RAM state if this escalates.
2. **Do NOT log in to anything from a different device using credentials that might have been stored on the compromised one.**
3. Discord-ping the founder: "Possible compromise on [machine]. Going into IR."

## Minute 1-15 — Rotate everything the machine touched

From a clean machine (phone if needed):

- [ ] GitHub: revoke all PATs + SSH keys at https://github.com/settings/tokens and https://github.com/settings/keys
- [ ] npm: revoke all tokens at https://www.npmjs.com/settings/~/tokens
- [ ] Supabase: rotate service role key at project settings → API
- [ ] Stripe: roll the restricted key at https://dashboard.stripe.com/apikeys
- [ ] Resend: delete + regenerate at https://resend.com/api-keys
- [ ] Google Workspace: go to https://myaccount.google.com/security → "2-Step Verification" → sign out all sessions + regenerate backup codes
- [ ] Vercel, Cloudflare, Railway: revoke API tokens in their respective dashboards
- [ ] LinkedIn, Facebook Graph, Instagram Graph: regenerate from Meta Business Suite / LinkedIn Developer
- [ ] KIE, OpenRouter, Gemini: regenerate API keys
- [ ] OpenAI/Anthropic: revoke any stored keys

## Minute 15-60 — Audit what was accessed

- Check GitHub audit log for unexpected org actions: https://github.com/organizations/acme/settings/audit-log
- Check Supabase project logs for unusual queries
- Check git history on recent PRs — was anything merged you didn't authorize?
- Check Stripe event log for unauthorized charges
- Search email for sent messages you didn't send

## Hour 1-24 — Check for persistence

- Run AV scan on the compromised machine
- Boot from a live USB + verify no rootkit
- Check `~/.ssh/authorized_keys` — did anything get added?
- Check `crontab -l` (or scheduled tasks on Windows) — new entries?
- Check browser extensions — anything installed you don't recognize?
- Reinstall OS if any doubt remains. It's cheaper than a months-long compromise.

## Day 2+ — Document

Write `docs/security-incidents/YYYY-MM-DD-<short-description>.md`:

- Timeline (how it started, what you did, how long each step took)
- Scope (credentials in blast radius)
- Root cause (what specifically let it in — a prompt you shouldn't have run, a link you shouldn't have clicked)
- Mitigations added (new hook, new skill rule, credential rotation cadence change)

Then update this playbook with anything that was slow or confusing the first time.

## Don't be embarrassed

Everyone gets phished eventually if the attacker is skilled enough. The embarrassment happens when you don't tell anyone. The damage is a cred rotation + one weekend of cleanup. The embarrassment is a six-month silent compromise.
