# Defense Day — ACLC ePay Demo Script

## Pre-flight (10 minutes before)

1. Start the backend from `Web App/backend`:
   ```powershell
   $env:DOTNET_ROLL_FORWARD='Major'
   dotnet run --launch-profile ECashier
   ```
2. Start the frontend from `Web App/frontend`:
   ```powershell
   npm run dev
   ```
3. Open http://localhost:5173 and log in once as **Student** and once as **Admin** to warm the app.
4. Run the checks if there is time:
   ```powershell
   npm run test:e2e
   npm run audit:ui
   ```
   Expected: all checks pass and every route reports `0 static cards with hover affordance`.

## Five-minute demo flow

### 1. Student — Dashboard and tour
- Log in as the student. The dashboard opens directly on the only two things that matter: **Outstanding Balance** and the **next action**.
- If the one-time tour appears, let it run through the four steps. If it has already been dismissed, click **Take the tour** to replay it.
- Point out **Next steps** (assessment → settle balance → receipt) and the three most recent payments below.
- Open **My Balance** and walk through one fee: assessment, paid, balance, progress, payment periods, due date.

### 2. Student — Payment History and Receipt
- Open **Payment History**.
- Show the readable description (`First Semester — 4 payment periods`, not `PERIODS:4,2,3,1`).
- Click **View Receipt**, then **Download PDF** and open the PDF.

### 3. Student — Registrar-managed profile
- Open **Settings → Profile Information**.
- Show Course and Year Level are read-only with “Managed by the Registrar”.
- Switch to **Security** to show current/new/confirm password fields.

### 4. Role protection
- While still logged in as the student, type `http://localhost:5173/admin/payments` in the address bar.
- The app redirects to the student dashboard. Same in reverse for an admin opening a student page.
- Backend still returns `403` for direct API calls with the wrong role.

### 5. Admin — Dashboard and Payments
- Log in as the admin.
- On **Dashboard**, point out the flat summary band — the four figures are plain, non-clickable text. Use **Quick Actions → Review Payments** or the sidebar to open **Payments**.
- On **Admin Payments**, click **Pending** / **Failed** / **Success** cards to filter. The **Filtered Total** updates, and the old duplicate Status dropdown is gone.

### 6. Admin — Students
- Open **Students**. Use **Quick View** on a row, then **View Complete History**.
- Point out the three row actions have tooltips: View Complete History, Quick View, Edit Student.

### 7. Admin — Fee details and validation
- Open **Fees** and click the eye icon on a row.
- Show the **Fee Details** modal: Total Assessment, Total Paid, Outstanding Balance, Status, and the period ledger.
- Click **Create Fee**, enter a total, change one period so the periods no longer add up, and submit.
- Show the inline error and the red `Periods total` line; then cancel. This proves the system protects financial data.

### 8. Optional — non-tuition Full Payment
- Create a **Laboratory** fee for the student (no periods needed).
- Log in as that student, open **My Balance**, click **Pay Now**.
- Show the single **Full Payment** period. **Stop here** — do not enter the external PayMongo sandbox during the defense.

## What not to click

- **Do not complete a live PayMongo checkout** unless test keys are confirmed working. Stop at the confirmation screen; use the existing successful payment for the receipt demo.
- **Fee Management has no edit/delete.** The API does not support it. Use the eye icon for details; do not promise editing.
- **Do not refresh the Make Payment page.** The selected fee is passed in navigation state; a refresh returns to My Balance.
- **Do not wait for an abandoned payment.** The cleanup job runs every five minutes and marks stale pending payments `Abandoned`; they are visible under All but do not have their own stat card.

## Panelist Q&A — prepared answers

**“How do you stop a student from opening admin pages?”**
Route guards redirect by role, and every admin API also checks the role server-side. Direct API calls return `403`; the redirect is only for a clean user experience.

**“How do you force a first-login password change?”**
The JWT carries a `mustChangePassword` claim, and middleware blocks every API except `/api/auth/change-password` until it is cleared. Typing a dashboard URL directly also redirects back to the change-password page.

**“What if the installment periods don’t add up to the fee total?”**
The server rejects the request in `FeesController.CreateFee`; the fee is not persisted. The frontend mirrors the same message so the admin sees it immediately.

**“How do you correct a fee created with the wrong amount?”**
“There is no in-place amount edit in this build because changing an assessed fee after payments would break the ledger. The faulty fee is cancelled and re-created with the correct amount, and the balance is reconciled. A scoped edit path with an audit trail is the next enhancement.”

**“Why is there no fee edit/delete?”**
The current API only supports create and read, and the team chose not to fake a destructive workflow the backend cannot audit. This is a deliberate scope decision, not an oversight.

## If something fails

- If the backend is down: rerun the backend command above and check http://localhost:5000/swagger.
- If the frontend is down: rerun `npm run dev` and open http://localhost:5173.
- If login fails, use the account credentials you prepared. If a demo account password is unknown, an admin can reset it to `stud123` from **Students → Edit Student → Reset Password**; do this before the defense, not during it.
- If PayMongo fails, skip the checkout step and demo the existing success record and receipt PDF.
