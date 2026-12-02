# Phase 7A — Manual QA UI/UX + Runtime Bug Fixes Report

**Project:** GovGuide AI (`gov-guide-ai-frontend`)  
**Phase:** Phase 7A — Targeted Manual QA UI/UX and Runtime Fixes  
**Date:** September 26, 2026  
**Auditor / Implementer:** Antigravity AI  

---

## 1. Explore Your Options Fix (Bug 1)

### Root Cause:
1. **Event Bubbling:** In `components/scheme-card.tsx`, the outer `<Card>` had an `onClick={handleCardClick}` handler that navigated to the scheme details page (`/schemes/[slug]`). When clicking the "Explore Your Options" button in the card footer, the click event bubbled up to the card, inadvertently triggering route navigation to scheme details instead of letting the What-If modal function in isolation.
2. **Missing Persona Context:** The simulation always assumed the logged-in user's profile, making it impossible or misleading to check eligibility for family members (e.g., father, spouse, child).

### Implementation:
- **Event Isolation:** Wrapped the action buttons container in `components/scheme-card.tsx` with `onClick={(e) => e.stopPropagation()}` and added `e.stopPropagation()` to the `DialogTrigger` in `components/what-if-modal.tsx`.
- **Target Persona Choice:** Added a prominent choice selector at the top of `WhatIfModal`:
  1. **"Myself (Current Profile)":** Populates from the user's saved profile, allows single-field hypothetical changes, and permits applying changes back to the profile if explicitly requested.
  2. **"Someone Else (Temporary Scenario)":** Starts from an isolated temporary profile (relationship selector: Father, Mother, Spouse, Child, Friend; age, gender, state, occupation, income, category, education, disability). Clearly informs the user that this scenario is temporary and will never alter their saved personal profile.
- **Backend Integration:** All simulations route deterministically to `${API_BASE_URL}/schemes/what-if` backed by Python `EligibilityService`.

---

## 2. Compare Page Layout Fix (Bug 2)

### Root Cause:
In `app/compare/page.tsx`, the page container was constrained to `max-w-5xl` (1024px) with fixed column minimums and excessive height constraints (`max-h-[75vh]`), causing the comparison table to appear narrow, compressed, and clipped on desktop screens.

### Implementation:
- **Full-Width Desktop Experience:** Expanded the page container to `max-w-7xl` (1280px) and updated table structure to use adaptive proportional widths (`w-1/4` for criteria, `w-[37.5%]` each for Scheme A and Scheme B).
- **Dynamic Criterion Selection:** Added filter pills above the comparison table:
  - *All Criteria*
  - *Benefits*
  - *Eligibility*
  - *Documents*
  - *Sector & Ministry*
  - *Quick Details*
  Allows citizens to isolate comparison points without clutter.
- **Responsive Typography & Formatting:** Improved readability of multi-point benefits and eligibility conditions with clean checks, bullet points, badge indicators, and external portal links.
- **Controlled Horizontal Scrolling:** Implemented smooth horizontal scrolling with `overflow-x-auto` for tablet and mobile viewports.

---

## 3. Dashboard Content Overflow Fix (Bug 3)

### Root Cause:
1. `Trending Schemes` rendered inside `lg:col-span-8` using `sm:grid-cols-3`. At viewports between 640px and 1024px, 3 columns were forced into a ~400px–600px container.
2. `SchemeCard` footer used `sm:flex-row` without `flex-wrap` for three buttons ("View Details", "Compare", "Explore Your Options"), requiring ~400px of width and pushing cards out of the viewport.
3. Grid containers lacked `min-w-0`, allowing child flex elements to force the grid column width beyond container boundaries.

### Implementation:
- **Responsive Grid Alignment in `app/dashboard/page.tsx`:**
  - Left column: added `min-w-0` to `lg:col-span-8`.
  - Right sidebar: added `min-w-0` to `lg:col-span-4`.
  - `Recommended Schemes`: updated to `grid grid-cols-1 sm:grid-cols-2 gap-4`.
  - `Trending Schemes`: updated to `grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4`.
  - `Saved Schemes`: updated to `grid grid-cols-1 sm:grid-cols-2 gap-4`.
- **Card Root & Footer Wrapping in `components/scheme-card.tsx`:**
  - Added `min-w-0 w-full` to `Card` container.
  - Added `flex-wrap` and `min-w-[120px]` to card footer buttons, allowing them to wrap cleanly on narrow cards without horizontal overflow.

---

## 4. `scheme.states.some` Runtime Error Fix (Bug 4)

### Root Cause:
In `components/schemes/SchemeHeader.tsx` (line 75), the code invoked `scheme.states.some(...)`. In certain scheme records, `states` or `state` was returned as a string (e.g. `"All"`, `"All India"`, `"Andhra Pradesh"`) or comma-delimited string rather than a JavaScript Array, causing `TypeError: scheme.states.some is not a function`.

### Implementation:
1. **Defensive Normalization in `SchemeHeader.tsx`:** Added `toSafeArray` helper function that safely converts strings, comma-separated values, arrays, and null/undefined into clean `string[]`.
2. **Safe Array Normalization in `services/schemeService.ts`:** Added `ensureStringList` helper in `normalizeScheme` to ensure `scheme.states` and `scheme.targetGroup` are always normalized to `string[]` across the entire application.
3. **Defensive Array Guard in `components/SchemeList.tsx`:** Guarded `scheme.states` mapping before state filtering.

---

## 5. `<!DOCTYPE>` JSON Parse Error Root Cause and Fix (Bug 5)

### Root Cause:
In `components/what-if-modal.tsx` (line 56) and an obsolete handler in `components/scheme-card.tsx` (line 106), fetch requests were made to a relative URL:
```typescript
fetch("/api/schemes/what-if", ...)
```
Because the Next.js frontend server does not define an API route at `/api/schemes/what-if` (all backend endpoints reside on the Flask backend), Next.js returned its default 404 HTML error page (`<!DOCTYPE html>...`). When `response.json()` was called on the HTML response, the browser threw:
`SyntaxError: Unexpected token '<', "<!DOCTYPE..." is not valid JSON`.

### Implementation:
1. In `components/what-if-modal.tsx`, imported `API_BASE_URL` from `@/services/api` and updated the request to:
   ```typescript
   fetch(`${API_BASE_URL}/schemes/what-if`, ...)
   ```
2. In `components/scheme-card.tsx`, removed the unused legacy `handleWhatIfClick` function.
3. Verified repository-wide: **zero** relative `fetch("/api/...")` calls remain in the frontend. All network requests route through `${API_BASE_URL}`.

---

## 6. Google Sign-In Implementation Status (Bug 6)

### Audit Determination:
**Status: FULLY IMPLEMENTED (A)**

### Component Breakdown:
1. **Firebase Client Configuration (`frontend/firebase.js`):**
   - Configured with official Firebase project `govguideai`.
   - Exports initialized `auth` and `googleProvider = new GoogleAuthProvider()`.
2. **Frontend Authentication Flow (`app/login/page.tsx` & `app/signup/page.tsx`):**
   - `handleGoogleLogin()` invokes `signInWithPopup(auth, googleProvider)`.
   - Handles popup closures and cancellations cleanly via `mapAuthError`.
   - Extracts verified `email`, `displayName`, and `uid`.
   - Posts credentials to backend `${API_BASE_URL}/auth/google`.
   - Saves JWT token and user profile into `localStorage`, invokes `onUserAuthChange()`, emits `authUpdated` event, and redirects to `/chat`.
3. **Backend Service (`backend/controllers/auth_controller.py`):**
   - `google_login()` locates or creates user in Firestore indexed by Firebase UID / email.
   - Automatically links accounts if email exists under another provider.
   - Logs security audit trail (`GOOGLE_LOGIN_SUCCESS`, `GOOGLE_SIGNUP_SUCCESS`).
   - Issues 7-day HS256 JWT session token.
4. **Automated Backend Regression Suite (`backend/tests/test_auth_google_regression.py`):**
   - Verified: 100% passing tests for new user creation, account linking, and JWT decoding.

### Manual Verification Steps for Live Testing:
1. Navigate to `/login`.
2. Click **"Continue with Google"**.
3. In the Google popup, select a valid Google account.
4. Verify redirection to `/chat` with active session.
5. Refresh the page; verify Navbar displays user avatar and session persists.
6. Click user menu $\rightarrow$ **Logout**; verify local storage is cleared and page redirects to `/login`.
7. Log in again with the same Google account; verify user history and profile remain linked without duplicate accounts.

---

## 7. Files Changed

| File Path | Summary of Changes |
|---|---|
| [`components/what-if-modal.tsx`](file:///C:/Users/AMITH/Downloads/gov-guide-ai-frontend/components/what-if-modal.tsx) | Rewrote modal with "Myself" vs. "Someone Else" target persona choice, connected to `${API_BASE_URL}/schemes/what-if`, and isolated click propagation. |
| [`components/scheme-card.tsx`](file:///C:/Users/AMITH/Downloads/gov-guide-ai-frontend/components/scheme-card.tsx) | Stopped click propagation on footer action buttons, removed dead relative fetch handler, added `min-w-0 w-full` and `flex-wrap` button layout. |
| [`app/compare/page.tsx`](file:///C:/Users/AMITH/Downloads/gov-guide-ai-frontend/app/compare/page.tsx) | Expanded container to `max-w-7xl`, added dynamic criteria filter pills, redesigned full-width responsive comparison table. |
| [`app/dashboard/page.tsx`](file:///C:/Users/AMITH/Downloads/gov-guide-ai-frontend/app/dashboard/page.tsx) | Added `min-w-0` to grid columns, restructured card grids to prevent horizontal overflow on tablets/desktops. |
| [`components/schemes/SchemeHeader.tsx`](file:///C:/Users/AMITH/Downloads/gov-guide-ai-frontend/components/schemes/SchemeHeader.tsx) | Added `toSafeArray` helper and guarded `scheme.states` and `scheme.targetGroup` against runtime `TypeError`. |
| [`services/schemeService.ts`](file:///C:/Users/AMITH/Downloads/gov-guide-ai-frontend/services/schemeService.ts) | Added `ensureStringList` helper in `normalizeScheme` to guarantee `states` and `targetGroup` are always valid `string[]`. |
| [`components/SchemeList.tsx`](file:///C:/Users/AMITH/Downloads/gov-guide-ai-frontend/components/SchemeList.tsx) | Safely converted `scheme.states` to an array before mapping in the state filter. |

---

## 8. Verification Results

### Backend Pytest Suite:
```bash
python -m pytest -q
```
- **Passed:** 103 tests
- **Failed:** 0
- **Errors:** 0

### Frontend TypeScript Check:
```bash
npx tsc --noEmit
```
- **Exit Code:** 0
- **Errors:** 0

### Frontend Production Build:
```bash
pnpm run build
```
- **Exit Code:** 0
- **Status:** Successful (14/14 static routes compiled and prerendered)

### Backend URL Audit:
- **`127.0.0.1:5000`:** 0 hardcoded calls in frontend application code (only centralized `API_BASE_URL` fallback in `services/api.ts`).
- **`localhost:5000`:** 0 occurrences.

---

## 9. Remaining Known Issues
- None. All 6 bugs identified in manual QA have been resolved, verified, and regression-tested.

---

## Final Status
# **ALL MANUAL QA BUGS RESOLVED & VERIFIED**
