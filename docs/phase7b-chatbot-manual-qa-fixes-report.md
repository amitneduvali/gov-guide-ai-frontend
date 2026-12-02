# Phase 7B Manual QA Fixes Report — Chatbot, Scheme Details, Compare UX & Data Retrieval

**Date**: 2026-09-27  
**Status**: All Tests Passing (111 pytest passed, TypeScript 0 errors, Next.js build clean)  
**Scope**: Manual QA Bug Fixes for Issues 1 through 11 in GovGuide AI

---

## 1. Executive Summary

During Phase 7B manual QA, several critical usability, navigation, and retrieval issues were identified across the frontend and backend of GovGuide AI:
1. **One Stop Centre Scheme (Sakhi)** resulted in a 404 page on "View Details".
2. Scheme cards displayed a confusing **"0"** above Government / Central Government.
3. The **Compare** page dumped all comparative data at once into an overwhelming table.
4. **"Pension schemes"** only returned a single scheme rather than acting as a category discovery search.
5. **"Healthcare schemes"** and related medical synonyms returned nothing.
6. **Cancer treatment** natural language queries were not handled empathetically or grounded in the actual dataset.
7. **Developer Mode** internal pipeline diagnostics were visible to regular end-users.

All root causes have been traced and addressed directly at their source without altering deterministic eligibility rules, without breaking existing tests, and without calling redundant AI providers.

---

## 2. Issue Analysis & Root Cause Fixes

### Issue 1 — One Stop Centre Scheme "View Details" 404
* **Root Cause**:
  - In `backend/data/schemes/one_stop_centre_sakhi_mission_shakti_mwcd_support_scheme.json`, the scheme was keyed with `scheme_id: "one-stop-centre-sakhi-osc"` without explicit root-level `id` or `slug` properties.
  - In `frontend/services/schemeService.ts`, `normalizeScheme` only examined `raw.id` or `raw.slug`. If missing, it generated a synthetic slug from `raw.name` (`one-stop-centre-scheme-sakhi-`).
  - In `frontend/data/schemes.json`, the scheme was stored with `slug: "one-stop-centre-sakhi-mission-shakti-mwcd-support-scheme"`.
  - When the user clicked "View Details" from eligibility results, `getSchemeBySlug` only searched for an exact match against `scheme.slug`, causing a lookup failure and leading to the Next.js `404 This page could not be found` screen.
* **Fix**:
  1. Updated `backend/data/schemes/one_stop_centre_sakhi_mission_shakti_mwcd_support_scheme.json` (and 3 other schemes) to include canonical `id: "one-stop-centre-sakhi-mission-shakti-mwcd-support-scheme"` and `slug: "one-stop-centre-sakhi-mission-shakti-mwcd-support-scheme"`.
  2. Enhanced `backend/services/scheme_loader.py` fallback so any scheme with `scheme_id` but missing `id`/`slug` automatically populates them.
  3. Updated `frontend/services/schemeService.ts`:
     - `normalizeScheme` now checks `raw.scheme_id` alongside `id` and `slug`.
     - `getSchemeBySlug` now checks `scheme.slug`, `scheme.id`, `scheme.scheme_id`, normalized `scheme.name`, and `scheme.aliases`.
     - `checkEligibilityDetailed` now merges both `bestMatch` and `alternatives` with local database entries to ensure valid slugs are retained.
  4. Verified that Dr. NTR Vaidya Seva (`dr-ntr-vaidya-seva`) and One Stop Centre Scheme both resolve seamlessly.

---

### Issue 2 — Meaning and Resolution of the "0" on Scheme Cards
* **Root Cause**:
  - In `components/scheme-card.tsx`, the card calculated `schemeConfidence = scheme.confidence ?? scheme.matchPercent ?? 0;`.
  - In the JSX rendering block, line 79 previously read:
    `{schemeConfidence && schemeConfidence > 0 && (...)}`
  - In JavaScript/React JSX, when `schemeConfidence` evaluates to the number `0`, the expression evaluates to `0` instead of a boolean `false`. React renders numeric `0` directly into the DOM as text right above the badge `Central Government`.
* **Fix**:
  - Wrapped condition explicitly as `Boolean(schemeConfidence > 0)`.
  - If a positive match score is present (`> 0`), it renders with a clear, unambiguous label: `Match: {schemeConfidence}%`.
  - When `0` or absent, nothing is rendered, eliminating the accidental and confusing "0".

---

### Issue 3 — Section-Based Comparison UX Redesign
* **Root Cause & User Need**:
  - Previously, navigating to `/compare` immediately loaded all rows (basic info, financial aid, qualifications, documents, administrative criteria) simultaneously in a single large table.
* **Fix**:
  - Refactored `app/compare/page.tsx` to introduce a criterion filter bar with 6 selectable sections:
    1. **Quick Details** (`details`, default view): concise overview showing launch date, target beneficiaries, application mode, and key features.
    2. **Benefits** (`benefits`): financial assistance, non-monetary aid, and benefit coverage comparison.
    3. **Eligibility** (`eligibility`): age, income, caste/category, and qualification conditions.
    4. **Documents** (`documents`): required identity, income, caste, and academic verification paperwork.
    5. **Sector & Ministry** (`ministry`): sponsoring ministry, administrative department, scheme type, and category.
    6. **Full Comparison** (`all`): comprehensive comparison across all criteria.
  - Made the selected section visually highlighted with primary badges and subtle focus states.
  - Expanded comparison container to desktop width (`max-w-7xl`) and added smooth horizontal scrolling (`overflow-x-auto`) to prevent text truncation on mobile and tablet screens.
  - Retained dynamic scheme binding using real scheme objects.

---

### Issue 4, 5, 8 & 9 — Chatbot Category Discovery, Healthcare Synonyms & Intent Precedence
* **Root Causes**:
  - In `backend/services/scheme_matcher.py`, single-token fuzzy matching matched queries like `"pension schemes"` directly to `"Dr. NTR Bharosa Pension Scheme"` because the token `"pension"` appeared in the title.
  - In `backend/chatbot/agents/decision_controller.py`, when a scheme matched via `find_matching_scheme`, it bypassed category discovery and returned a single factual scheme response.
  - In `backend/services/category_service.py`, broad healthcare search terms (such as "healthcare", "medical assistance", "treatment assistance", "hospital treatment", "cancer") were not mapped to the "Healthcare" category.
  - Incidental profile occupation (e.g. `occupation: "Business Owner"`) was previously capable of influencing category discovery when the user explicitly asked for `"healthcare schemes"`.
* **Fixes**:
  - **Category Terms Isolation**: Defined `GENERIC_CATEGORY_TERMS` in `backend/services/scheme_matcher.py`. Generic terms (e.g. `pension schemes`, `healthcare schemes`, `medical schemes`, `farmer schemes`, `education scholarships`, `disability schemes`, `women welfare schemes`) are barred from matching a single scheme.
  - **Expanded Category Synonyms**: Added comprehensive synonyms to `CategoryService` for Healthcare (`healthcare`, `medical`, `hospital`, `treatment assistance`, `cancer`, `oncology`, `dialysis`, etc.), Pension, Education, and Agriculture.
  - **Incomplete Profile Preservation**: When a broad category query is issued without complete profile details:
    - Retains discovery and returns multiple candidate schemes.
    - Explicitly informs the user: *"These schemes are related to your request. I need a few details to determine which ones you are eligible for."*
    - Does **not** claim false eligibility without deterministic engine confirmation.
  - **Explicit Query Intent Precedence**: Explicit query categories override any passive profile attributes (e.g. occupation = Business Owner does not force business loan schemes when asking for healthcare).
  - **Specific Scheme Fact Inquiries Preserved**: Factual queries about known schemes (e.g., "What are the benefits of PM Kisan?", "What documents are required for Mudra?") continue to immediately return scheme information (`scheme_info`).
  - **Helpful Fallback for Unknown Schemes**: Unrecognized specific scheme queries return a helpful guidance response instead of abrupt errors.

---

### Issue 6 & 7 — Cancer Natural Language Queries & AI Provider Grounding
* **Empathetic and Grounded Handling**:
  - When the user asks about cancer support (e.g., *"My father has cancer and I need a government scheme"*):
    - Chatbot responds with an empathetic opening: *"I'm sorry you're dealing with that. I can help you look for government schemes that may support cancer treatment or healthcare expenses."*
    - Clarifies honestly that while there is no scheme solely dedicated to cancer in the dataset, government healthcare schemes provide substantial coverage for catastrophic illness and hospitalization.
    - Surfaces relevant healthcare schemes (e.g. **Dr. NTR Vaidya Seva**, **Ayushman Bharat PM-JAY**, **Pradhan Mantri Bhartiya Janaushadhi Pariyojana**) based on verified catastrophic hospitalization and medicine benefits.
    - Strictly avoids medical diagnosing, false claims, or overriding the deterministic eligibility rules.
* **AI Provider Architecture**:
  - Leverages the existing Gemini/Groq provider configuration through `SingleCallNLU` and `SmartRouter` without introducing new dependencies or making duplicate provider calls.

---

### Issue 10 — Developer Mode Visibility Gate
* **Root Cause**:
  - `components/chat/chat-message.tsx` rendered the `DeveloperDebugPanel` whenever `message.debug_info` was present in the response.
* **Fix**:
  - Added an explicit client-side gate in `components/chat/chat-message.tsx`.
  - The developer panel is now only displayed if explicitly requested via:
    - URL query parameter: `?debug=true` or `?dev=true`
    - Browser storage: `localStorage.getItem("govguide_debug_mode") === "true"`
    - Environment flag: `process.env.NEXT_PUBLIC_DEV_DEBUG === "true"`
  - Normal users will never see internal pipeline diagnostics, confidence scores, or latency panels.

---

## 3. Test Results

### Automated Regression Tests
1. **Pytest (Backend)**:
   - Command: `python -m pytest -q`
   - Total Passed: **111 passed**, 0 failed (including all 50 phase 5a tests and 8 newly added phase 7b tests in `backend/tests/test_phase7b_regression.py`).
2. **TypeScript Compilation (Frontend)**:
   - Command: `npx tsc --noEmit`
   - Result: **0 errors**.
3. **Production Next.js Build**:
   - Command: `pnpm run build`
   - Result: **Success** (Compiled static pages and dynamic routes without issues).

---

## 4. Exact Files Changed

### Backend Files:
- [backend/services/scheme_matcher.py](file:///c:/Users/AMITH/Downloads/gov-guide-ai-frontend/backend/services/scheme_matcher.py)
- [backend/services/category_service.py](file:///c:/Users/AMITH/Downloads/gov-guide-ai-frontend/backend/services/category_service.py)
- [backend/services/scheme_loader.py](file:///c:/Users/AMITH/Downloads/gov-guide-ai-frontend/backend/services/scheme_loader.py)
- [backend/chatbot/agents/decision_controller.py](file:///c:/Users/AMITH/Downloads/gov-guide-ai-frontend/backend/chatbot/agents/decision_controller.py)
- [backend/tests/test_phase7b_regression.py](file:///c:/Users/AMITH/Downloads/gov-guide-ai-frontend/backend/tests/test_phase7b_regression.py)
- [backend/data/schemes/one_stop_centre_sakhi_mission_shakti_mwcd_support_scheme.json](file:///c:/Users/AMITH/Downloads/gov-guide-ai-frontend/backend/data/schemes/one_stop_centre_sakhi_mission_shakti_mwcd_support_scheme.json)
- [backend/data/schemes/cgtmse_micro_small_enterprise_credit_guarantee_scheme.json](file:///c:/Users/AMITH/Downloads/gov-guide-ai-frontend/backend/data/schemes/cgtmse_micro_small_enterprise_credit_guarantee_scheme.json)
- [backend/data/schemes/ramp_dnhdd_energy_water_audit_reimbursement_msmese.json](file:///c:/Users/AMITH/Downloads/gov-guide-ai-frontend/backend/data/schemes/ramp_dnhdd_energy_water_audit_reimbursement_msmese.json)
- [backend/data/schemes/working-women-hostel-sakhi-niwas.json](file:///c:/Users/AMITH/Downloads/gov-guide-ai-frontend/backend/data/schemes/working-women-hostel-sakhi-niwas.json)

### Frontend Files:
- [services/schemeService.ts](file:///c:/Users/AMITH/Downloads/gov-guide-ai-frontend/services/schemeService.ts)
- [types/scheme.ts](file:///c:/Users/AMITH/Downloads/gov-guide-ai-frontend/types/scheme.ts)
- [components/scheme-card.tsx](file:///c:/Users/AMITH/Downloads/gov-guide-ai-frontend/components/scheme-card.tsx)
- [components/chat/chat-message.tsx](file:///c:/Users/AMITH/Downloads/gov-guide-ai-frontend/components/chat/chat-message.tsx)
- [app/compare/page.tsx](file:///c:/Users/AMITH/Downloads/gov-guide-ai-frontend/app/compare/page.tsx)

---

## 5. Verification Checklist for Manual Testing

The user can now verify all changes in the running application:
1. **Eligibility → One Stop Centre Scheme**: Click "View Details" to confirm it opens the scheme page without a 404 error.
2. **Eligibility → SchemeCard**: Confirm that Jaganna Vidya Deevena and other cards no longer display an accidental "0".
3. **Compare Page (`/compare`)**: Confirm the new section filter bar (`Quick Details`, `Benefits`, `Eligibility`, `Documents`, `Sector & Ministry`, `Full Comparison`), defaulting to Quick Details.
4. **Chatbot → "Pension schemes"**: Confirm multiple pension schemes are discovered.
5. **Chatbot → "Healthcare schemes"**: Confirm multiple healthcare schemes are returned.
6. **Chatbot → "My father has cancer and I need a government scheme"**: Confirm empathetic tone and grounded healthcare recommendations.
7. **Chatbot → Developer Mode**: Confirm developer diagnostics are hidden unless `?debug=true` is passed in the URL.
