# GovGuide AI — Scheme Data Schema

This document defines the standard JSON structure used for all government scheme files inside:

backend/data/schemes/

---

# Basic Information

| Field | Type | Description |
|---|---|---|
| id | string | Unique scheme identifier |
| slug | string | URL-friendly scheme name |
| title | string | Official scheme title |
| description | string | Short scheme description |
| ministry | string | Ministry running the scheme |
| scheme_type | string | Central or State Government |
| status | string | Active / Inactive |
| launch_date | string | Scheme launch date |
| last_updated | string | Last data update date |

---

# Classification

| Field | Type | Description |
|---|---|---|
| category | array | Main categories |
| tags | array | Additional searchable tags |
| keywords | array | Search keywords |
| target_beneficiaries | array | Intended beneficiaries |

---

# Eligibility Information

| Field | Type | Description |
|---|---|---|
| gender | array | Allowed genders |
| state | array | Eligible states |
| social_categories | array | SC/ST/OBC/EWS/etc |
| education_levels | array | Allowed education levels |
| income_limit | number | Maximum annual income |
| occupation_categories | array | Eligible occupations |
| eligibility | array | General eligibility conditions |
| exclusions | array | Ineligible conditions |

---

# Healthcare Fields

| Field | Type | Description |
|---|---|---|
| coverage_amount | number | Insurance/coverage amount |
| coverage_type | string | Insurance type |
| rural_eligibility | array | Rural eligibility rules |
| urban_eligibility | array | Urban eligibility rules |

---

# Benefits

| Field | Type | Description |
|---|---|---|
| benefits | array | Scheme benefits list |

Benefit Object Structure:

```json
{
  "title": "Benefit Name",
  "amount": 5000,
  "description": "Benefit description"
}