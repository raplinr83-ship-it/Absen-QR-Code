# Security Specification — Presensi QR SDIT Al Izzah Pohuwato

## 1. Data Invariants
1. All Firestore reads and writes require a verified authenticated Firebase user (`request.auth != null && request.auth.token.email_verified == true`), except default-deny catch-all.
2. Users cannot assign themselves `'Admin Utama'` or `'Pemantau'` roles during profile registration (`users/{userId}`), unless their verified Google email matches the bootstrapped admin (`raplin.r83@admin.sd.belajar.id`) or they already exist in `/admins/{uid}`.
3. Staff contact PII (`phone`) is isolated in `/staff/{staffId}/private/contact` readable only by Admin Utama or the linked `ownerUid`.
4. `attendance_logs` entries must carry `ownerUid == request.auth.uid` (unless written by Admin) and `createdAt == request.time`. Regular teachers cannot update or delete scan logs.
5. `leave_requests` submitted by teachers must start with `status == 'Menunggu'` and `ownerUid == request.auth.uid`. Only Admin Utama or Kepala Sekolah (`Pemantau`) can transition `Menunggu` to `Disetujui` or `Ditolak`. Terminal states are locked against non-admin modification.
6. Only Admin Utama can create/update/delete `/staff` master records and `/settings/school`.

## 2. The "Dirty Dozen" Malicious Payloads (Must Return `PERMISSION_DENIED`)
1. Unauthenticated read on `/staff/staff-1`.
2. Self-elevation on `/users/{uid}` create: `{ uid, email, displayName, access: "Admin Utama", ... }` from a non-admin email.
3. Spoofed admin email with `email_verified: false`.
4. Shadow field injection on `/attendance_logs/{id}` create: adding `isVerified: true`.
5. Identity spoofing on `/attendance_logs/{id}` create: `ownerUid: "victim-uid"`.
6. Backdated timestamp on `/attendance_logs/{id}` create: `createdAt: "2020-01-01T00:00:00Z"`.
7. Oversized ID injection on `/staff/{1500-char-id}`.
8. Teacher attempting to create `/leave_requests/{id}` with `status: "Disetujui"`.
9. Teacher attempting to approve their own `/leave_requests/{id}` (`update` `status`).
10. Non-admin modifying `/settings/school` `batasTelat` or `soundEnabled`.
11. Unbounded string payload (`note` length > 400 chars) on `/leave_requests/{id}`.
12. Cross-user PII read on `/staff/{staffId}/private/contact` by non-owner teacher.
