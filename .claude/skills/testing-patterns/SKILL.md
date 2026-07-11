---
name: testing-patterns
description: "Testing patterns for this project — env mocking, module loading, vitest setup, and workarounds. Use when writing tests, fixing test failures, or dealing with import-time side effects."
allowed-tools:
  - Read
  - Edit
  - Grep
model: sonnet
---

# Testing Patterns

## Overview

Project-specific testing patterns for Vitest in our TypeScript/ESM codebase. Focuses on solving real test failures caused by module loading, environment validation, and platform quirks.

## When to Use

- Writing new test files
- Tests failing with "Missing required environment variable" errors
- Module imports crashing tests before any test code runs
- Need to mock external services (Airtable, Anthropic, etc.)

## Pattern 1: Mocking the env Module

**Problem**: `src/lib/config/env.ts` calls `requireEnv()` at module load time. Any module that imports `env` will crash during tests if the env vars aren't set.

```
Error: Missing required environment variable: ANTHROPIC_API_KEY
  at requireEnv (src/lib/config/env.ts:12:11)
```

This happens even if your test doesn't use the API — the import chain triggers the validation.

**Solution**: Mock the env module at the top of your test file, BEFORE any imports that depend on it:

```typescript
import { describe, it, expect, vi } from "vitest";

// MUST be before any imports that touch env.ts
vi.mock("../../src/lib/config/env.js", () => ({
  env: {
    AIRTABLE_API_KEY: "test-airtable-key",
    ANTHROPIC_API_KEY: "test-anthropic-key",
    NODE_ENV: "test",
  },
}));

// Now safe to import modules that depend on env
import { someFunction } from "../../src/workflows/some-module.js";
```

**Why vi.mock works**: Vitest hoists `vi.mock()` calls to the top of the file, so the mock is in place before any module evaluation happens.

**Important**: Use the `.js` extension in the mock path (ESM resolution), matching how the modules import it.

## Pattern 2: Dynamic Import for Isolated Module Loading

**Problem**: Need to test a function from a module that has heavy side effects at import time, and mocking doesn't fully solve it.

**Solution**: Use dynamic `import()` inside the test:

```typescript
it("some test", async () => {
  const { myFunction } = await import("../../src/some-module.js");
  const result = myFunction();
  expect(result).toBe(expected);
});
```

**When to use**: When the module has side effects you can't mock away, or when you need fresh module state per test. Note: if using `vi.mock()`, the mock applies to dynamic imports too.

## Pattern 3: Test Structure for Workflow Modules

Our workflow modules have 3 layers of testability:

1. **Types/constants** — Direct import, no mocking needed
2. **Pure functions** (prompts, helpers) — Direct import, no mocking needed
3. **API-dependent functions** — Need env mock + service mocks

Structure test files accordingly:

```typescript
// Mocks first
vi.mock("../../src/lib/config/env.js", () => ({ ... }));

// Section 1: Types (no mocks needed, but mock is harmlessly in place)
describe("Module Types", () => { ... });

// Section 2: Pure functions
describe("Module Prompts", () => { ... });

// Section 3: Functions needing mocks
describe("Module Generate", () => { ... });
```

## Pattern 4: tsx Inline Scripts on Windows

**Problem**: `npx tsx -e "import { ... } from './module.js'; ..."` silently fails on Windows when using ESM imports. No error output, no crash — just empty output.

**Solution**: Write a temp `.ts` file and run it:

```typescript
// .tmp/preview.ts
import "dotenv/config";
import { myFunction } from "../src/module.js";

async function main() {
  const result = await myFunction();
  console.log(result);
}

main().catch(err => {
  console.error("Error:", err.message);
  process.exit(1);
});
```

```bash
npx tsx .tmp/preview.ts
```

**Why**: The `-e` flag in tsx has issues with ESM module resolution on Windows. File-based execution works reliably.

## Checklist for New Test Files

- [ ] `vi.mock()` for env module if any import chain touches `env.ts`
- [ ] Use `.js` extensions in all import paths (ESM)
- [ ] Group tests by dependency level (types → pure → API-dependent)
- [ ] Mock external services (Anthropic, Airtable) — don't call real APIs in tests
- [ ] Use `describe` blocks to separate concerns
- [ ] For manual testing/preview scripts, write temp `.ts` files (not `-e` inline)

## Lessons Learned Log

| Date | Issue | Root Cause | Solution |
|---|---|---|---|
| 2026-02-25 | Tests crash with "Missing env var" | `env.ts` validates eagerly at import time | `vi.mock()` the env module before imports |
| 2026-02-25 | `tsx -e` silent failure on Windows | ESM imports don't work in `-e` mode on Windows | Write temp .ts files instead |
| 2026-02-25 | Dynamic import didn't bypass env check | `vi.mock` hoisting applies to dynamic imports too | Use `vi.mock` instead of dynamic import workaround |
