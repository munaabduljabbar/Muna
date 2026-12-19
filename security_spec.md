# Security Specification — Digital Safety Program Report (School 396)

## 1. Data Invariants
1. **Admin-Only Writes**: All mutations across `/programConfig`, `/tracks`, `/evidences`, `/evidenceFiles`, `/evidenceFiles/*/chunks`, `/siteAssets`, and `/admins` require a verified authenticated administrator (`request.auth.token.email_verified == true` and either the bootstrapped admin email `t9713962@rg.moe.gov.sa` or an entry in `/admins/{uid}`).
2. **Public Read-Only Report**: Unauthenticated visitors and principals can read only documents explicitly marked `isPublic == true`. Non-public records and `/admins` PII records are strictly inaccessible to visitors.
3. **Master Gate Relational Sync**: Reading or writing `/evidenceFiles/{fileId}/chunks/{chunkId}` requires the parent `/evidenceFiles/{fileId}` document to exist (and be `isPublic == true` for reads).
4. **Strict Schema & Zero Shadow Fields**: Every write must pass an `isValid*()` helper enforcing `keys().hasAll(...)` and `keys().hasOnly(...)`, string length bounds, bounded list sizes, and server-verified timestamps (`request.time`).
5. **Immutable Audit Fields**: `createdAt` and `createdBy` cannot be altered on updates; `createdBy`/`updatedBy` must always equal `request.auth.uid`.
6. **Path Variable Hardening**: Every single-document target operation validates document IDs against `^[a-zA-Z0-9_\-]+$` with length <= 128.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Write to ProgramConfig**: Visitor attempts `setDoc('/programConfig/main', { programTitle: 'Hacked' })` -> DENIED.
2. **Non-Admin Authenticated Write to Evidence**: Signed-in non-admin user attempts to create `/evidences/ev1` -> DENIED.
3. **Email Spoofing Attack (Unverified Email)**: Token carries `email: 't9713962@rg.moe.gov.sa'` with `email_verified: false` attempting to update `/programConfig/main` -> DENIED.
4. **Shadow Field Injection on Track**: Admin attempts to create `/tracks/t1` with extra field `isSuperAdmin: true` -> DENIED (`keys().hasOnly(...)`).
5. **PII Leak Attempt on `/admins`**: Authenticated non-admin attempts `get` or `list` on `/admins` -> DENIED.
6. **Blanket List Scraping of Non-Public Evidence**: Unauthenticated visitor queries `/evidences` without `where('isPublic', '==', true)` -> DENIED.
7. **ID Poisoning Attack**: Admin attempts to create `/evidences/bad..id/../../hack` or a 300-char document ID -> DENIED (`isValidId`).
8. **Timestamp Spoofing**: Admin submits client-fabricated `createdAt` or `updatedAt` != `request.time` -> DENIED.
9. **Identity Spoofing on `createdBy`**: Admin submits `createdBy: 'another-uid'` != `request.auth.uid` -> DENIED.
10. **Immutable Field Tampering**: Admin attempts to modify `createdAt` or `createdBy` during an `update` on `/evidences/ev1` -> DENIED.
11. **Value Poisoning / Oversized String**: Admin attempts to update `metrics.beneficiariesCount` to `-50` or a string, or `title` to a 500-char string -> DENIED.
12. **Orphaned File Chunk Write**: Admin attempts to write `/evidenceFiles/nonexistent/chunks/0` without parent `/evidenceFiles/nonexistent` existing -> DENIED (Master Gate `exists()`).
