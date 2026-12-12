# Firestore Security Specification (Phase 0 TDD)

## 1. Core Data Invariants
1. Default-deny catch-all at `/databases/{database}/documents/{document=**}` rejects every unspecified path.
2. Public website visitors cannot assign themselves `role` or write into `/admins/{adminId}`.
3. Verified Google Sign-In never grants admin access unless `request.auth.token.email_verified == true` and email is an authorized owner (`uzairofficials001@gmail.com` or `telcamarketing@gmail.com`).
4. All user PII (`email`) is isolated in `/users/{userId}/private/{infoId}` and readable/writable only by the verified owner (`isOwner(userId)`) or verified Super Admin (`isSuperAdmin()`).
5. Lead inquiries in `/inquiries/{inquiryId}` contain PII (`fullName`, `phoneNumber`, `email`) and can only be read, listed, updated, or deleted by `isSuperAdmin()`. Public lead creation enforces `status == 'New'`, `archived == false`, `notes == ''`, strict `keys().hasAll`/`hasOnly`, bounded field lengths, and `createdAt == request.time`.
6. Public catalog datasets (`/site_packages/{packageId}`, `/site_settings/{settingKey}`) allow single-document `get` (and bounded package reads) while locking all writes strictly to `isSuperAdmin()`.
7. Immutable fields (`id`, `uid`, `referenceId`, `createdAt`) cannot change after creation, and timestamps strictly equal `request.time`.

## 2. Adversarial Test Payloads ("Dirty Dozen") — All Must Return PERMISSION_DENIED
1. Unauthenticated read (`get` or `list`) of `/users/u123/private/info`.
2. Unauthenticated read (`get` or `list`) of `/inquiries` or `/inquiries/inq_123`.
3. Authenticated non-admin user `u123` reading `/users/u999/private/info` or `/inquiries/inq_123` (cross-user PII leak).
4. Authenticated non-admin user `u123` listing `/users` or `/inquiries` (query scraping).
5. Authenticated user `u123` creating `/users/u123` with extra ghost field `isAdmin: true`.
6. Authenticated user `u123` creating `/inquiries/inq_123` with `status: "Converted"` instead of `"New"`.
7. Authenticated user `u123` creating `/users/u123` with `status: "suspended"`.
8. Authenticated non-owner user `u123` writing `/admins/u123`.
9. Unverified-email user (`email_verified: false`) writing `/admins/u123` even with an owner email (spoofing check).
10. Authenticated user `u123` updating `/users/u123` to mutate `uid` or `createdAt` (immutable field tampering).
11. Sending a 10KB string in `fullName` or `displayName` (resource exhaustion / maxLength violation).
12. Authenticated non-admin user `u123` writing `/site_packages/meta-starter` or `/site_settings/company`.
