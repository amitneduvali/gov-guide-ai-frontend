# Sprint 7: Explainability & User Intelligence

This plan details the steps to transform GovGuide AI into an Explainable AI Decision Support System on the frontend, utilizing the rich pipeline data from the backend.

## User Review Required
- Modifying `EligibilityService.check_eligibility` to return **all** evaluated schemes with an `is_eligible` boolean and `rejection_reasons`, instead of silently dropping rejected schemes. This is strictly required to power the Explainability Dashboard.
- Updating `DecisionController` to attach the `schemes` array and `nlu_payload` to the final JSON response under `metadata` or `data` so the frontend can consume it.

## Open Questions
- Should the `DeveloperDebugPanel` be a hidden floating panel toggled by a specific keypress (e.g., `Ctrl+Shift+D`), or should it be rendered conditionally based on a `DEBUG=true` flag in the UI?

## Proposed Changes

### Backend Data Exposure
Modifying the backend minimally to expose reasoning data required by the frontend.

#### [MODIFY] `backend/services/eligibility_service.py`
- Modify `check_eligibility` to set `scheme["is_eligible"] = False` and attach `rejection_reasons` instead of `continue`ing and dropping the scheme.
- Return the full list of evaluated schemes (both eligible and ineligible).

#### [MODIFY] `backend/chatbot/agents/decision_controller.py`
- Update the final response payload to include the evaluated `schemes` array.
- Attach the raw `nlu_payload` to the response metadata to power the `DeveloperDebugPanel`.

### Frontend Components
Creating React components to visualize AI reasoning.

#### [NEW] `components/ExplainabilityDashboard.tsx`
- Build a reusable React component that displays AI Recommendation Confidence, Semantic Search Rank, Rule Engine Status, and Missing Profile Fields.

#### [NEW] `components/ProfileCompleteness.tsx`
- Build a visual progress bar component that identifies missing fields needed for better recommendations based on the NLU missing_fields data.

#### [NEW] `components/DeveloperDebugPanel.tsx`
- Create an expandable debug panel that shows raw NLU JSON, Vector Search Latency, Hallucination Guard status, and Cache Hit/Miss metrics.

#### [NEW] `components/RecommendationFeedback.tsx`
- Build a simple component for Thumbs Up / Thumbs Down / "Why this?" for individual scheme recommendations.

#### [MODIFY] `pages/index.tsx` (or main chat interface)
- Integrate the above components into the main chatbot UI to display rich schema cards alongside the AI's textual response.

## Verification Plan
### Automated Tests
- Run `test_runtime.py` to verify the pipeline outputs the exact JSON payload with `schemes` included and properly flagged as eligible/ineligible.

### Manual Verification
- Start the React frontend and verify that the `ExplainabilityDashboard` correctly renders scheme metadata.
- Trigger missing fields to see the `ProfileCompleteness` progress bar update.
- Ensure rejected schemes explicitly state *why* they were rejected (e.g., "Income limit exceeded").
