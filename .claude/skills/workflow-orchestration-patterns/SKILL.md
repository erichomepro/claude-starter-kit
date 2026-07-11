---
name: workflow-orchestration-patterns
description: "Multi-step workflow orchestration with per-item error isolation, result accumulation, dry-run mode, and CLI entry points. Use when building any of the 10 automation workflows."
allowed-tools:
  - Read
  - Edit
  - Grep
model: sonnet
---

# Workflow Orchestration Patterns

## Overview

Patterns for building robust multi-step workflows that process batches of items, isolate errors, accumulate results, and provide both CLI and programmatic interfaces. Every pattern here comes from the lead generation workflow implementation.

## When to Use

- Building any of the 10 automation workflows (Content Engine, Article Generator, Newsletter System, etc.)
- Creating multi-step pipelines that process batches of items
- Workflows that need dry-run modes for testing
- CLI tools that need to report comprehensive summaries
- Systems that must continue processing after individual item failures

## Pattern 1: Result Accumulator

**Pattern**: Define a typed result object at the start of the workflow to track all metrics and errors.

**Problem**: Workflows need to report comprehensive statistics on what happened, not just success/failure.

**Solution**: Create a result interface with:
- Metadata: `batchId`, `industry`, `location`, `startedAt`, `completedAt`
- Counts: `discovered`, `completed`, `failed`, `skipped`
- Error accumulation: `errors: string[]`

**Example from lead-gen**:

```typescript
export interface LeadGenResult {
  batchId: string;
  industry: string;
  location: string;
  discovered: number;
  skippedDuplicates: number;
  auditsCompleted: number;
  auditsFailed: number;
  leadsCreated: number;
  draftsGenerated: number;
  errors: string[];
  startedAt: string;
  completedAt: string;
}

export async function runLeadGenWorkflow(
  options: LeadGenOptions,
): Promise<LeadGenResult> {
  const startedAt = new Date().toISOString();

  const result: LeadGenResult = {
    batchId: "",
    industry,
    location,
    discovered: 0,
    skippedDuplicates: 0,
    auditsCompleted: 0,
    auditsFailed: 0,
    leadsCreated: 0,
    draftsGenerated: 0,
    errors: [],
    startedAt,
    completedAt: "",
  };

  // ... workflow steps increment counters and push errors ...

  result.completedAt = new Date().toISOString();
  return result;
}
```

**Why**: Single source of truth for workflow outcome. Enables comprehensive reporting, debugging, and logging to Airtable.

## Pattern 2: Per-Item Error Isolation

**Pattern**: Wrap each item in a batch with its own try/catch. One failure doesn't stop the batch.

**Problem**: If one lead fails during CRM creation, the whole batch shouldn't abort.

**Solution**: Loop over items and catch errors individually, accumulating error messages in `result.errors[]`.

**Example from lead-gen (Step 7-8)**:

```typescript
for (const lead of scoredLeads) {
  try {
    // Create CRM lead
    const leadId = await createLead(lead);
    leadRecordIds.set(lead.business.name, leadId);
    result.leadsCreated++;

    // Save audit report
    const profile = batchSummary.profiles.find(
      (p) => p.businessName === lead.business.name,
    );

    if (profile) {
      const auditReportId = await saveAuditReport(
        lead.audit,
        profile,
        batchSummary.batchId,
        industry,
        location,
        leadId,
      );

      await saveAuditFindings(lead.audit, auditReportId);

      if (lead.audit.pdfPath) {
        await attachAuditPdf(auditReportId, lead.audit.pdfPath, lead.business.name);
      }
    }
  } catch (err) {
    const msg = `CRM/Audit save failed for ${lead.business.name}: ${err instanceof Error ? err.message : String(err)}`;
    result.errors.push(msg);
    log.warn(msg);
    // Continue with next lead
  }
}
```

**Critical points**:
- Use `log.warn()` not `log.error()` since workflow continues
- Include item identifier in error message (e.g., business name)
- Don't throw — just accumulate
- Still increment success counter when item succeeds

## Pattern 3: Step-Based Pipeline with Logging

**Pattern**: Number each step clearly and log entry/exit for each stage of the pipeline.

**Problem**: Complex workflows are hard to debug without visibility into which step failed and what the state was.

**Solution**:
- Label steps numerically: "Step 1: Discovering businesses"
- Log at entry: what's about to happen
- Log at exit: what happened (with counts in context)
- Include structured context: `{ count: businesses.length }`

**Example from lead-gen**:

```typescript
// Step 1: Discover businesses
log.info("Step 1: Discovering businesses via Google Places");

let discovered;
try {
  discovered = await discoverBusinesses(industry, location, maxResults);
  result.discovered = discovered.length;
  log.info({ count: discovered.length }, "Businesses discovered");
} catch (err) {
  const msg = `Discovery failed: ${err instanceof Error ? err.message : String(err)}`;
  log.error(msg);
  result.errors.push(msg);
  result.completedAt = new Date().toISOString();
  return result; // Early return — discovery is critical
}

// Step 2: Dedup against CRM
log.info("Step 2: Deduplicating against CRM");

let newBusinesses;
try {
  const dedupResult = await dedup(discovered);
  newBusinesses = dedupResult.newBusinesses;
  result.skippedDuplicates = dedupResult.skippedCount;
  log.info(
    { new: newBusinesses.length, skipped: dedupResult.skippedCount },
    "Dedup complete",
  );
} catch (err) {
  const msg = `Dedup failed: ${err instanceof Error ? err.message : String(err)}`;
  log.error(msg);
  result.errors.push(msg);
  // Continue with all discovered businesses if dedup fails (non-critical)
  newBusinesses = discovered;
}
```

**Decision tree**:
- **Critical step fails** (discovery) → Early return with error
- **Non-critical step fails** (dedup) → Log error, use fallback, continue
- **Batch processing** → Per-item isolation (see Pattern 2)

## Pattern 4: Dry Run Mode

**Pattern**: Accept `--dry-run` flag to skip all side effects while still running read-only operations.

**Problem**: Need to test workflows without creating records, sending emails, or making API calls.

**Solution**:
- Add `dryRun` boolean to options
- Skip writes/sends with explicit log messages
- Still run discovery, auditing, scoring (read-only steps)

**Example from lead-gen**:

```typescript
export interface LeadGenOptions {
  industry: string;
  location: string;
  maxResults?: number;
  dryRun?: boolean;
}

// In the workflow
if (dryRun) {
  log.info("[DRY RUN] Skipping Airtable writes");
} else {
  for (const lead of scoredLeads) {
    try {
      const leadId = await createLead(lead);
      // ... actual side effects ...
    } catch (err) {
      // ...
    }
  }
}

// Later
if (dryRun) {
  log.info("[DRY RUN] Skipping outreach drafts");
} else {
  const { drafts, errors: draftErrors } = await draftBatchOutreach(
    scoredLeads,
    leadRecordIds,
    batchSummary.batchId,
  );
  // ... save drafts ...
}
```

**What to skip in dry-run**:
- Database writes (Airtable, PostgreSQL)
- API calls that create resources (email sends, social posts)
- File system writes (except temp files for testing)

**What to run in dry-run**:
- Discovery (Google Places search)
- Auditing (website crawling, scoring)
- Contact extraction
- Scoring logic
- All read-only operations

## Pattern 5: CLI Entry Point Pattern

**Pattern**: Detect if running as main module, parse args, execute workflow, print summary, exit with appropriate code.

**Problem**: Workflows need both programmatic API (for testing, scheduling) and CLI interface (for manual runs).

**Solution**: Detect main module execution and add CLI harness at the bottom of the file.

**Example from lead-gen**:

```typescript
// Argument parsing
function parseCliArgs(): LeadGenOptions {
  const args = process.argv.slice(2);
  let maxResults = 10;
  let dryRun = false;

  // First two positional args are industry and location
  const positional: string[] = [];

  for (const arg of args) {
    if (arg === "--dry-run") {
      dryRun = true;
    } else if (arg.startsWith("--max=")) {
      maxResults = parseInt(arg.slice("--max=".length), 10);
    } else {
      positional.push(arg);
    }
  }

  const industry = positional[0] ?? "";
  const location = positional[1] ?? "";

  if (!industry || !location) {
    console.error("Usage: npm run lead-gen \"industry\" \"location\" [--dry-run] [--max=N]");
    console.error("Example: npm run lead-gen \"plumbers\" \"Your City\"");
    process.exit(1);
  }

  return { industry, location, maxResults, dryRun };
}

// Summary printing
function printSummary(result: LeadGenResult): void {
  const durationMs =
    new Date(result.completedAt).getTime() -
    new Date(result.startedAt).getTime();
  const durationSec = (durationMs / 1000).toFixed(1);

  console.log("\n========================================");
  console.log("  Lead Generation — Run Summary");
  console.log("========================================");
  console.log(`  Batch ID:         ${result.batchId}`);
  console.log(`  Industry:         ${result.industry}`);
  console.log(`  Location:         ${result.location}`);
  console.log(`  Discovered:       ${result.discovered}`);
  console.log(`  Skipped (dupes):  ${result.skippedDuplicates}`);
  console.log(`  Audits completed: ${result.auditsCompleted}`);
  console.log(`  Audits failed:    ${result.auditsFailed}`);
  console.log(`  Leads created:    ${result.leadsCreated}`);
  console.log(`  Drafts generated: ${result.draftsGenerated}`);
  console.log(`  Errors:           ${result.errors.length}`);
  console.log(`  Duration:         ${durationSec}s`);
  console.log("========================================");

  if (result.errors.length > 0) {
    console.log("\n  Errors:");
    for (const error of result.errors) {
      console.log(`    - ${error}`);
    }
  }

  console.log("");
}

// Main module detection (handle both .ts and .js, both / and \)
const isMainModule =
  process.argv[1]?.endsWith("lead-generation/index.ts") ||
  process.argv[1]?.endsWith("lead-generation\\index.ts") ||
  process.argv[1]?.endsWith("lead-generation/index.js") ||
  process.argv[1]?.endsWith("lead-generation\\index.js");

if (isMainModule) {
  const cliOptions = parseCliArgs();

  if (cliOptions.dryRun) {
    console.log("[DRY RUN] Will discover and audit but skip CRM writes and email drafts.\n");
  }

  runLeadGenWorkflow(cliOptions)
    .then((result) => {
      printSummary(result);
      process.exit(result.errors.length > 0 ? 1 : 0);
    })
    .catch((err: unknown) => {
      console.error("Lead generation workflow failed:");
      console.error(err instanceof Error ? err.message : String(err));
      process.exit(1);
    });
}
```

**Critical details**:
- **Detect main module**: Check both .ts and .js paths, both / and \ separators (Windows)
- **Validate args**: Exit with usage message if missing required positional args
- **Exit codes**: 0 if clean, 1 if errors (enables CI/CD integration)
- **Duration calculation**: Show human-readable elapsed time
- **Error listing**: Print all accumulated errors at the end

## Pattern 6: Non-Fatal Side Effects

**Pattern**: Wrap non-critical operations (logging, file uploads, secondary writes) in try/catch that logs warnings but doesn't increment error count or abort.

**Problem**: A workflow run should still be considered successful even if audit PDF upload fails.

**Solution**: Use try/catch for side effects that can fail without invalidating the main result.

**Example from lead-gen**:

```typescript
// Main operation
const auditReportId = await saveAuditReport(
  lead.audit,
  profile,
  batchSummary.batchId,
  industry,
  location,
  leadId,
);

// Save individual findings (could fail but won't crash workflow)
await saveAuditFindings(lead.audit, auditReportId);

// Upload PDF (non-fatal side effect)
if (lead.audit.pdfPath) {
  await attachAuditPdf(auditReportId, lead.audit.pdfPath, lead.business.name);
}
```

In the **airtable.ts** file, these functions internally catch errors:

```typescript
export async function attachAuditPdf(
  auditReportId: string,
  pdfPath: string,
  businessName: string,
): Promise<void> {
  try {
    // Upload to Google Drive
    const fileUrl = await uploadToGoogleDrive(pdfPath, businessName);

    // Attach to Airtable record
    await updateAuditReport(auditReportId, { pdf_url: fileUrl });

    log.info({ auditReportId, fileUrl }, "PDF uploaded and attached");
  } catch (err) {
    log.warn(
      { auditReportId, error: err instanceof Error ? err.message : String(err) },
      "PDF upload failed (non-fatal)",
    );
    // Don't throw — this is a nice-to-have
  }
}
```

**When to use**:
- Logging workflow runs to Airtable
- Uploading attachments
- Sending notifications
- Creating secondary/derived records

**When NOT to use**:
- Core CRM lead creation
- Audit execution
- Primary data writes

## Pattern 7: Map-Based Cross-Reference

**Pattern**: Build `Map` objects for efficient lookups between pipeline steps.

**Problem**: Need to link data across steps (e.g., match audit results to businesses, link CRM leads to outreach drafts).

**Solution**: Create Maps with stable keys (business name, batch ID, etc.) and populate as you go.

**Example from lead-gen**:

```typescript
// Step 4: Map businesses by name for contact extraction
const contacts = new Map<string, ExtractedContact>();
const bizByName = new Map(newBusinesses.map((b) => [b.name, b]));

for (const audit of auditResults) {
  try {
    const biz = bizByName.get(audit.businessName);
    if (!biz) continue;
    const contact = extractContact(biz, audit);
    contacts.set(audit.businessName, contact);
    log.info(
      { businessName: audit.businessName, hasEmail: !!contact.primaryEmail },
      "Contact extracted",
    );
  } catch (err) {
    log.warn({ businessName: audit.businessName }, "Contact extraction failed");
  }
}

// Step 7: Map lead record IDs for outreach drafts
const leadRecordIds = new Map<string, string>();

for (const lead of scoredLeads) {
  try {
    const leadId = await createLead(lead);
    leadRecordIds.set(lead.business.name, leadId);
    result.leadsCreated++;
    // ...
  } catch (err) {
    // ...
  }
}

// Step 9: Use leadRecordIds to link drafts to CRM leads
const { drafts, errors: draftErrors } = await draftBatchOutreach(
  scoredLeads,
  leadRecordIds,  // <-- Passed to outreach drafter
  batchSummary.batchId,
);
```

**Why Maps**:
- O(1) lookup vs O(n) array.find()
- Type-safe keys and values
- `.has()`, `.get()`, `.set()` API is clear
- Easy to check if key exists before using

**Common keys**:
- Business name (stable across discovery → audit → CRM)
- Batch ID (links all records in a workflow run)
- Record IDs (Airtable Lead ID → Interaction ID)

## New Workflow Checklist

When creating a new workflow (Content Engine, Newsletter System, etc.), follow this structure:

### 1. Define Types
- [ ] Create `src/workflows/{workflow-name}/types.ts`
- [ ] Define result interface with counts, errors, startedAt, completedAt
- [ ] Define options interface with required params + `dryRun?: boolean`

### 2. Create Main Orchestrator
- [ ] Create `src/workflows/{workflow-name}/index.ts`
- [ ] Import all step functions (discovery, enrichment, publishing, etc.)
- [ ] Initialize result accumulator at the top
- [ ] Number each step with clear log messages

### 3. Add Per-Step Error Handling
- [ ] Critical steps (discovery, fetch input) → Early return on error
- [ ] Non-critical steps (dedup, enrichment) → Log error, use fallback, continue
- [ ] Batch processing → Per-item try/catch with error accumulation

### 4. Implement Dry Run Mode
- [ ] Add `dryRun` to options interface
- [ ] Wrap all side effects (DB writes, API calls, emails) in `if (!dryRun)`
- [ ] Log "[DRY RUN] Skipping..." for each skipped operation

### 5. Build CLI Entry Point
- [ ] Add `parseCliArgs()` function for positional + flag parsing
- [ ] Add `printSummary()` function with formatted table
- [ ] Detect main module (handle .ts, .js, /, \)
- [ ] Exit with code 0 (clean) or 1 (errors)

### 6. Add Cross-Reference Maps
- [ ] Identify linkage points between steps (business name, record IDs, etc.)
- [ ] Create Maps for efficient lookup
- [ ] Populate Maps as you create records

### 7. Structured Logging
- [ ] Use `createWorkflowLogger(workflowName)`
- [ ] Include structured context: `{ count, businessName, recordId }`
- [ ] Log entry/exit for each step
- [ ] Use appropriate levels: info (normal), warn (per-item errors), error (critical failures)

### 8. Log to Airtable
- [ ] Create `logWorkflowRun(result)` function
- [ ] Save to Operations base → Automations Log table
- [ ] Include all counts, errors, duration
- [ ] Wrap in try/catch (non-fatal)

### 9. Package.json Script
- [ ] Add script: `"workflow-name": "tsx src/workflows/{workflow-name}/index.ts"`
- [ ] Document CLI usage in workflow README
- [ ] Test with `--dry-run` first

### 10. Testing
- [ ] Test with minimal input (e.g., `--max=1`)
- [ ] Test with `--dry-run` (should skip writes)
- [ ] Verify error accumulation (inject a failure, check result.errors)
- [ ] Check Airtable logs to confirm workflow run was recorded

## Lessons Learned Log

| Date | Issue | Root Cause | Solution |
|---|---|---|---|
| 2026-02-25 | Lead gen workflow aborted on first CRM write failure | No per-item error isolation | Wrapped each lead in try/catch, accumulated errors in result.errors[] |
| 2026-02-25 | Dry run mode still created CRM leads | Missing dryRun check in Step 7 | Added `if (!dryRun)` guard before all Airtable writes |
| 2026-02-25 | CLI didn't handle Windows paths | Only checked forward slash in isMainModule | Added checks for both `/` and `\\` separators |
| 2026-02-25 | Dedup failure caused entire workflow to abort | Treated non-critical step as critical | Changed to log error, use all discovered businesses as fallback |
