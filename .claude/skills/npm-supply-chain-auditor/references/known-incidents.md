# Known npm Supply Chain Incidents — Signal Catalog

Reference table: what each historical attack looked like in the wild, which scanner signal would have fired, and what the remediation was. Use this to sanity-check new findings — if a pattern matches an entry here, treat it as HIGH.

| Date | Package | Attack | Scanner signal that would fire | Blast radius |
| :--- | :--- | :--- | :--- | :--- |
| 2025-09 | `axios` 1.14.1, 0.30.4 | Injected `plain-crypto-js` dep, stole credentials + installed RAT | no-matching-github-release; new-unattested-dep; suspicious-maintainer-publish-gap | 101M weekly downloads |
| 2024-05 | `chalk`, `debug` (reverted) | Phishing → token hijack → 2-hour malicious release window | publish-outside-normal-cadence; no-provenance-on-previously-attested | ~2B weekly downloads combined |
| 2024-03 | `xz` (ecosystem, not npm but same playbook) | Long-con maintainer insertion | maintainer-reputation (< 2 yr active + rapid commit acceleration) | broad |
| 2018-11 | `event-stream` → `flatmap-stream` | New maintainer handed keys, injected bitcoin stealer in postinstall | brand-new-maintainer; suspicious-postinstall | Copay wallet users |
| 2018-07 | `eslint-scope` | Hijacked maintainer account, exfiltrated `.npmrc` | publish-outside-normal-cadence; postinstall-reads-home-dir | ESLint users |
| 2022-03 | `node-ipc` | Maintainer added "protestware" wiping files in Russia/Belarus | unusual-commit-pattern; destructive-behavior | Fortune 500 including US gov |
| Ongoing | Typosquats (`lodahs`, `crossenv`, `mongose`) | Swap one char for popular package | levenshtein-distance-to-top-1000; new-publisher-account | Varies |
| Ongoing | Dependency confusion (internal name → public registry) | Publish higher-version of an internal-only name | internal-name-on-public-registry | Any org using scoped private packages |

## How to update this file

When the research-intel agent picks up a new incident, add a row with:
- Date the attack was disclosed
- The compromised package + version range
- One-line attack summary
- Which scanner signal(s) would have flagged it (add new signals to the scanner if none fit)
- Blast radius (weekly downloads or user count)

Then add the new signal to `scripts/security/npm-supply-chain-scan.ts` if it's not already there, and bump the skill version.
