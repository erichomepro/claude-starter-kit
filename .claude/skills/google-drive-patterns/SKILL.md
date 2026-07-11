---
name: google-drive-patterns
description: "Google Drive OAuth2 upload patterns, Airtable attachment integration, and auth setup. Use when uploading files to Drive, attaching Drive URLs to Airtable, or setting up OAuth2."
allowed-tools:
  - Read
  - Edit
  - Grep
model: sonnet
---

# Google Drive Integration Patterns

## Overview

Patterns for uploading files to Google Drive using OAuth2 (user's personal storage) and attaching public Drive URLs to Airtable records. Every entry here comes from a real issue encountered in this project.

## When to Use

- Setting up Google Drive OAuth2 authentication for file uploads
- Uploading files (PDFs, images, etc.) to a user's Google Drive
- Creating public download links for Drive files
- Attaching Drive file URLs to Airtable attachment fields
- Handling OAuth2 token refresh automatically

## Pattern 1: OAuth2 Setup (One-Time Authorization)

**Problem**: Service accounts don't work for personal Google Drive uploads because they don't have storage quota (`storageQuotaExceeded` error).

**Solution**: Use OAuth2 with Desktop app credentials. One-time browser authorization flow saves refresh token for all future uploads.

### Google Cloud Console Setup

1. Go to https://console.cloud.google.com/apis/credentials
2. Enable the Google Drive API
3. Create OAuth 2.0 Client ID with type **Desktop app**
4. Add your Google account email as a test user in **OAuth consent screen > Audience** settings
   - Without this: "Access blocked: Authorization Error. This app is blocked."
5. Copy `client_id` and `client_secret` to `.env`:

```bash
GOOGLE_OAUTH_CLIENT_ID=your_client_id_here.apps.googleusercontent.com
GOOGLE_OAUTH_CLIENT_SECRET=your_client_secret_here
GOOGLE_DRIVE_FOLDER_ID=your_drive_folder_id_here
```

### Authorization Script

**Location**: `src/lib/google-drive/auth.ts`

**Usage**: `npx tsx src/lib/google-drive/auth.ts`

**Flow**:
1. Script starts a local HTTP server on port 3456
2. Opens browser to Google OAuth consent screen
3. User approves access
4. Google redirects back to `http://localhost:3456/callback` with auth code
5. Script exchanges code for tokens (access + refresh)
6. Saves tokens to `.secrets/google-drive-tokens.json`
7. Future uploads use the saved refresh token

**Key implementation details**:

```typescript
import { google } from "googleapis";
import * as http from "node:http";

const REDIRECT_URI = `http://localhost:3456/callback`;
const oauth2 = new google.auth.OAuth2(clientId, clientSecret, REDIRECT_URI);

// Generate authorization URL
const authUrl = oauth2.generateAuthUrl({
  access_type: "offline",   // Get refresh token
  prompt: "consent",         // Force consent screen even if already authorized
  scope: ["https://www.googleapis.com/auth/drive.file"],
});

// Start local server to catch callback
const server = http.createServer(async (req, res) => {
  const code = new URL(req.url, REDIRECT_URI).searchParams.get("code");
  const { tokens } = await oauth2.getToken(code);

  // Save tokens to .secrets/google-drive-tokens.json
  fs.writeFileSync(TOKENS_PATH, JSON.stringify(tokens, null, 2));
});
```

**Windows browser open gotcha**: The `start` command needs an empty string as the first argument, or the URL gets treated as the window title:

```typescript
// ❌ BAD — URL becomes window title, browser doesn't open
exec(`start "${authUrl}"`);

// ✅ GOOD — Empty string is window title, URL is the command
exec(`start "" "${authUrl}"`);
```

**Port conflict on retry**: If the script fails and you retry immediately, you'll get `Error: listen EADDRINUSE: address already in use :::3456`. Kill the previous process first:

```bash
# Windows
netstat -ano | findstr :3456
taskkill /PID <pid> /F

# Or just wait 60 seconds for the socket to release
```

## Pattern 2: File Upload with Auto-Refreshing Tokens

**Problem**: Access tokens expire after 1 hour. Need automatic refresh without manual re-auth.

**Solution**: Load saved tokens, listen for `tokens` event to auto-save refreshed tokens.

**Location**: `src/lib/google-drive/client.ts`

```typescript
import { google } from "googleapis";
import * as fs from "node:fs";

const TOKENS_PATH = ".secrets/google-drive-tokens.json";

function createDriveClient() {
  // Load saved tokens
  const tokens = JSON.parse(fs.readFileSync(TOKENS_PATH, "utf-8"));

  const oauth2 = new google.auth.OAuth2(clientId, clientSecret);
  oauth2.setCredentials(tokens);

  // Auto-save refreshed tokens
  oauth2.on("tokens", (newTokens) => {
    const merged = { ...tokens, ...newTokens };
    fs.writeFileSync(TOKENS_PATH, JSON.stringify(merged, null, 2));
  });

  return google.drive({ version: "v3", auth: oauth2 });
}
```

**Why this works**:
- The OAuth2 client automatically refreshes the access token when it expires
- The `tokens` event fires whenever a refresh happens
- We merge new tokens with existing ones (preserve refresh_token)
- No user intervention needed — runs headless

## Pattern 3: Upload File and Create Public Link

**Goal**: Upload a file to a specific Drive folder and get a publicly accessible download URL.

```typescript
export async function uploadFile(
  filePath: string,
  options?: { mimeType?: string; folderId?: string },
): Promise<{ fileId: string; webViewLink: string; webContentLink: string }> {
  const drive = createDriveClient();
  const folderId = options?.folderId ?? process.env["GOOGLE_DRIVE_FOLDER_ID"];

  // Upload the file
  const response = await drive.files.create({
    requestBody: {
      name: path.basename(filePath),
      parents: [folderId],  // Place in specific folder
    },
    media: {
      mimeType: options?.mimeType ?? "application/pdf",
      body: fs.createReadStream(filePath),
    },
    fields: "id, webViewLink, webContentLink",
  });

  const fileId = response.data.id!;

  // Make the file readable by anyone with the link
  await drive.permissions.create({
    fileId,
    requestBody: {
      role: "reader",
      type: "anyone",
    },
  });

  // Re-fetch to get the updated public links
  const fileInfo = await drive.files.get({
    fileId,
    fields: "id, webViewLink, webContentLink",
  });

  return {
    fileId: fileInfo.data.id!,
    webViewLink: fileInfo.data.webViewLink!,      // Browser preview URL
    webContentLink: fileInfo.data.webContentLink!, // Direct download URL
  };
}
```

**Key steps**:
1. Upload with `parents: [folderId]` to place in specific folder
2. Set permissions to `anyone`/`reader` for public access
3. Re-fetch file metadata to get updated public URLs
4. Return both `webViewLink` (preview) and `webContentLink` (download)

**Link types**:
- `webViewLink`: Opens in Google Drive viewer (e.g., `https://drive.google.com/file/d/.../view`)
- `webContentLink`: Direct download link (e.g., `https://drive.google.com/uc?id=...&export=download`)

## Pattern 4: Attach Drive URL to Airtable Record

**Goal**: After uploading to Drive, attach the public download URL to an Airtable attachment field.

**Airtable attachment format**: Attachment fields accept an array of objects with `url` property:

```typescript
await table.update(recordId, {
  attachment_field: [{ url: "https://..." }],
} as unknown as Partial<FieldSet>);
```

**Use `webContentLink`, not `webViewLink`**: The download URL works better for direct file access.

**Full example from lead-generation workflow**:

```typescript
import { uploadAuditPdf } from "../../lib/google-drive/client.js";
import type { FieldSet } from "airtable/lib/field_set";

/**
 * Upload audit PDF to Google Drive and attach to Airtable record.
 * Non-fatal — if Drive upload fails, the audit record still exists without PDF.
 */
export async function attachAuditPdf(
  auditReportRecordId: string,
  pdfPath: string,
  businessName: string,
): Promise<void> {
  try {
    // Upload to Drive
    const { webContentLink } = await uploadAuditPdf(pdfPath, businessName);

    // Attach to Airtable
    const table = audits.auditReports();
    await table.update(auditReportRecordId, {
      report_pdf: [{ url: webContentLink }],
    } as unknown as Partial<FieldSet>);

    log.info({ auditReportRecordId, businessName }, "PDF uploaded and attached");
  } catch (err) {
    log.warn({ businessName, error: err.message }, "Failed to attach PDF (non-fatal)");
  }
}
```

**Non-fatal pattern**: Wrap Drive upload in try/catch so Airtable record creation can succeed even if Drive fails. Useful when the file is supplementary (like a PDF attachment) but not required.

## Pattern 5: Error Handling and Retry Logic

**Common errors**:

| Error | Cause | Solution |
|---|---|---|
| `storageQuotaExceeded` | Service account has no storage | Use OAuth2 with user's account |
| `Access blocked: This app is blocked` | User not added as test user in OAuth consent screen | Add email in Audience settings |
| `EADDRINUSE` on port 3456 | Previous auth server still running | Kill process or wait 60s |
| `invalid_grant` when refreshing | Refresh token expired or revoked | Re-run auth script |
| `404` on file ID | File was deleted or permissions changed | Check Drive folder |

**Token refresh failure handling**:

```typescript
try {
  const result = await uploadFile(pdfPath);
  return result;
} catch (err) {
  if (err.message.includes("invalid_grant")) {
    throw new Error(
      "OAuth refresh token invalid. Re-run: npx tsx src/lib/google-drive/auth.ts"
    );
  }
  throw err;
}
```

## Checklist for New Google Drive Integration

- [ ] Google Cloud project has Drive API enabled
- [ ] OAuth2 Desktop app credentials created
- [ ] User email added as test user in OAuth consent screen Audience settings
- [ ] `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET`, `GOOGLE_DRIVE_FOLDER_ID` in `.env`
- [ ] Run auth script once: `npx tsx src/lib/google-drive/auth.ts`
- [ ] Verify `.secrets/google-drive-tokens.json` exists
- [ ] Upload client listens for `tokens` event to auto-save refreshed tokens
- [ ] Permissions set to `anyone`/`reader` for public access
- [ ] Use `webContentLink` for Airtable attachments (not `webViewLink`)
- [ ] Wrap in try/catch if upload is non-fatal (don't block main workflow)

## Lessons Learned Log

| Date | Issue | Root Cause | Solution |
|---|---|---|---|
| 2026-02-25 | `storageQuotaExceeded` with service account | Service accounts have no storage quota for personal Drive | Use OAuth2 with user's Google account |
| 2026-02-25 | "Access blocked: This app is blocked" | User not added as test user in OAuth consent screen | Add email in Audience settings in GCP console |
| 2026-02-25 | Browser not opening on Windows | `start "url"` treats URL as window title | Use `start "" "url"` (empty title string) |
| 2026-02-25 | Port EADDRINUSE on auth retry | Previous HTTP server still bound to port 3456 | Kill process or wait 60s for socket release |
| 2026-02-25 | Airtable attachment not showing | Used `webViewLink` instead of `webContentLink` | Use download URL, not preview URL |

## Related Patterns

- **airtable-integration-patterns** — Type casting for Airtable record updates
- **api-resilience-patterns** — Retry logic for external API calls (Drive API)
- **testing-patterns** — How to mock Drive uploads in tests
