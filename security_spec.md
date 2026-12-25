# Security Specification — Krishna Coaching Center

## 1. Data Invariants
1. Admin access is strictly derived from `request.auth.token.email == 'avinashmishra.fun@gmail.com' && request.auth.token.email_verified == true` OR presence of `/admins/{request.auth.uid}`. Client-supplied `role` claims are never trusted.
2. Users cannot self-assign `role: 'admin'` during `/users/{uid}` creation or update.
3. Student PII (`students`, `attendance`, `fees`, `admissions`, `inquiries`) is strictly isolated to `isAdmin()` or the owning authenticated user (`resource.data.userId == request.auth.uid` / `applicantUid == request.auth.uid`).
4. Public catalog collections (`teachers`, `classes`, `announcements`, `achievements`, `testimonials`) allow public `read` and restrict all writes to `isAdmin()`.
5. Public intake forms (`admissions`, `inquiries`) allow validated `create` only with initial status locked to `'pending'` / `'new'`. Reading, updating, or deleting requires `isAdmin()` (or owning `applicantUid` for `admissions`).
6. Document IDs are validated by `isValidId(id)` (`^[a-zA-Z0-9_\-]+$`, max 128 chars) on single-document operations (`get`, `create`, `update`, `delete`).
7. Every string has an explicit `.size()` bound; every array has a `.size() <= MAX` bound; every timestamp on write uses `request.time`.
8. `exam_results` creation is bound to `incoming().studentUid == request.auth.uid` with bounded scores and answer arrays. Updates and deletes require `isAdmin()`.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return `PERMISSION_DENIED`)
1. **Self-Admin Escalation**: Student writes `/users/{uid}` with `{ role: "admin" }`.
2. **Email Spoof Attack**: Unverified token (`email_verified: false`) matching admin email attempts to read `/students`.
3. **Shadow Field Injection**: Visitor submits `/admissions/{id}` with extra field `{ isApproved: true, status: "pending" }`.
4. **Status Shortcut**: Visitor submits `/admissions/{id}` with `{ status: "approved" }`.
5. **Cross-Student PII Read**: Student A queries `/students` or `/fees` without `where('userId', '==', studentA.uid)`.
6. **Student Fee Tampering**: Student updates `/fees/{feeId}` changing `status` to `"paid"`.
7. **ID Poisoning**: Attacker writes `/admissions/{1500-char-junk-id}`.
8. **Type Poisoning**: Attacker updates `/users/{uid}` with `displayName: 12345` or 2KB string.
9. **Spoofed Exam Result Owner**: Student A creates `/exam_results/{id}` with `studentUid: "student-b-uid"`.
10. **Forged Timestamp**: Client writes `/inquiries/{id}` with `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`.
11. **Oversized Array Payload**: Client writes `/admissions/{id}` with 500 items in `subjects`.
12. **Blanket Delete Attempt**: Student attempts `deleteDoc(doc(db, 'achievements', 'aditya'))`.
