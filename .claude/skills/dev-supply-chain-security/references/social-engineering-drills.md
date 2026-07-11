# Social Engineering Drill Scenarios

These are rehearsals, not surprise phishing tests. Walk each one through with the team, talk about what the correct response looks like, and practice the "call back on a known number" reflex.

## Drill 1 — The Fake Founder MS Teams Invite (Axios pattern)

**Scenario:** You get a Calendar invite from someone claiming to be a founder of a partner company (e.g. "Anthropic Partnerships"). The meeting is 30 min from now. In the call, the face matches a LinkedIn photo. They ask you to run a one-liner to "update your Claude Code client" because "the new model needs it."

**Correct response:**
1. Refuse: "I don't run commands during live calls. I'll follow up via email on the account I know."
2. End the call.
3. Verify the person through a channel you already trust (company main number, not a number from the invite).
4. Discord-ping the founder with the invite details.

**What to NEVER do:** Run the command. Even if they're visibly annoyed. Even if it "seems urgent." The urgency IS the attack.

## Drill 2 — The Slack Workspace Clone

**Scenario:** You get a Slack DM in what looks like the Acme workspace. The profile picture matches a teammate. They ask you to paste an OTP code "because they're locked out."

**Correct response:**
1. Check the full workspace URL in the browser. Slack workspace clones use similar domains (`acme-team.slack.com` vs `acme.slack.com`).
2. Never share OTP codes in chat. Ever. For any reason. Not even to yourself.
3. Ping the teammate on Discord and confirm verbally.

## Drill 3 — The "npm Token Expired" Email

**Scenario:** You get an email "from npm" saying your publish token is about to expire. A link asks you to log in and renew.

**Correct response:**
1. Hover the link. If it's not `npmjs.com`, stop.
2. Open a new browser tab. Type `npmjs.com` manually. Log in. Check tokens under account settings.
3. If the token is fine, delete the email. Report to the founder.
4. If expired, renew from inside the npm UI — not from the email link.

## Drill 4 — The "Urgent PR Review" From a Fake Contributor

**Scenario:** A GitHub account that looks like a known contributor opens a PR to a client repo at 11 PM on a Friday. Message says "please merge before weekend, it's a quick fix for a security bug." The diff looks innocuous but imports a new package.

**Correct response:**
1. Never merge under time pressure. Time pressure IS the attack.
2. Check the contributor's GitHub profile: account age, commit history, other repos. New account + PR to critical repo = huge red flag.
3. Run the npm supply-chain scanner on the diff.
4. Get the founder on Discord before merging.

## Running a drill

Once a quarter:
1. Pick one scenario above.
2. Walk through it live with the team (Discord voice).
3. Time how long it takes from "first contact" to "correct action" — the goal is <60 seconds of thinking.
4. Log the drill outcome to `docs/security-incidents/drills/YYYY-MM-DD.md`.

Don't run surprise phishing tests. They destroy trust and train people to be paranoid of legitimate requests — which costs more than they save.
