import json
import datetime
from services.eligibility_service import EligibilityService

class ResponseBuilder:
    SCHEMA_VERSION = "v2"
    FIELD_QUESTIONS = {
        "age": "What is your age?",
        "gender": "What is your gender (Male/Female)?",
        "state": "Which state do you reside in?",
        "occupation": "What is your occupation (e.g. Student, Farmer, Unemployed, Salaried, Business)?",
        "income": "What is your family's annual income?",
        "category": "What is your social category (e.g. General, OBC, SC, ST, EWS, Minority)?",
        "education_level": "What is your education level (e.g. Secondary, Intermediate, Graduation, Post Graduation)?",
        "land_required": "Do you own agricultural/cultivable land (Yes/No)?"
    }

    @staticmethod
    def _detect_missing_fields(profile):
        required = ["gender", "state", "occupation", "income", "category", "education_level", "land_required", "age"]
        missing = []
        for f in required:
            if not profile.get(f) or str(profile.get(f)).strip() == "" or str(profile.get(f)).strip().upper() == "N/A":
                missing.append(f)
        return missing

    @staticmethod
    def build_response(profile, matched_schemes, missing_fields):
        """
        Builds a professional, clean response returning a JSON string with a conversational 'message' 
        and structured 'schemes' data for rich frontend rendering.
        """
        if not profile:
            profile = {}

        # 1. Generate the Profile Completeness Tracker
        completed_fields = []
        all_possible_fields = ["gender", "state", "occupation", "income", "category", "education_level", "land_required", "age"]
        
        for field in all_possible_fields:
            val = profile.get(field)
            if val is not None and str(val).strip() != "" and str(val).strip().upper() != "N/A":
                # User-friendly name mapping
                name_map = {
                    "gender": "Gender",
                    "state": "State",
                    "occupation": "Occupation",
                    "income": "Annual Income",
                    "category": "Social Category",
                    "education_level": "Education Level",
                    "land_required": "Land Ownership",
                    "age": "Age"
                }
                completed_fields.append(name_map.get(field, field.title()))

        tracker_section = ""
        if completed_fields:
            tracker_section = "### Profile Memory Scopes:\n"
            for c in completed_fields:
                tracker_section += f"✓ **{c}**\n"
            tracker_section += "\n"

        # 2. Missing fields handling (legacy) – keep for backward compatibility
        if missing_fields:
            response = tracker_section
            response += "To check your precise eligibility, please provide the remaining details:\n\n"
            for idx, field in enumerate(missing_fields, 1):
                question = ResponseBuilder.FIELD_QUESTIONS.get(field, f"Please specify your {field}.")
                response += f"{idx}. **{question}**\n"
            if matched_schemes:
                names = [s.get("scheme_name") for s in matched_schemes[:3]]
                response += f"\n*(Based on your profile, you may qualify for: {', '.join(names)})*\n"
            return json.dumps({"message": response}, ensure_ascii=False)

        # 3. No matches
        if not matched_schemes:
            response = tracker_section
            response += (
                "Based on your profile, there are currently no government schemes matching your specific criteria in our database.\n\n"
                "Please verify your details or double check with your local state guidelines for newly introduced programs."
            )
            return json.dumps({"message": response}, ensure_ascii=False)

        # 4. Matches present – legacy text response
        response_msg = tracker_section
        response_msg += "Based on your verified profile, here are the most relevant schemes for you:"
        
        schemes_list = []
        for s in matched_schemes:
            pct = s.get('match_percent')
            if pct is not None:
                if pct >= 75:
                    label = f"High Compatibility ({pct}%)"
                else:
                    label = f"Moderate Compatibility ({pct}%)"
            else:
                label = "High Compatibility (95%)"
            state_val = s.get('state', 'All India')
            if isinstance(state_val, list):
                state_str = ", ".join(state_val)
            else:
                state_str = str(state_val)
                
            # Standardize benefits formatting to prevent undefined messages
            benefits_raw = s.get('benefits')
            benefits_str = ""
            if isinstance(benefits_raw, list):
                processed_benefits = []
                for b in benefits_raw:
                    if isinstance(b, str):
                        processed_benefits.append(b.strip())
                    elif isinstance(b, dict):
                        title = b.get('title') or b.get('course_type') or b.get('category') or b.get('description')
                        amount = b.get('amount') or b.get('total_amount')
                        if title and amount:
                            processed_benefits.append(f"{title}: ₹{amount}")
                        elif title:
                            processed_benefits.append(title)
                        elif amount:
                            processed_benefits.append(f"₹{amount}")
                        else:
                            processed_benefits.append(str(b))
                benefits_str = "; ".join(processed_benefits) if processed_benefits else "Available as per scheme rules."
            elif isinstance(benefits_raw, dict):
                processed_benefits = []
                for k, v in benefits_raw.items():
                    processed_benefits.append(f"{k}: {v}")
                benefits_str = "; ".join(processed_benefits)
            elif isinstance(benefits_raw, str):
                benefits_str = benefits_raw
            else:
                benefits_str = "Available as per scheme rules."

            schemes_list.append({
                "name": s.get('scheme_name'),
                "match_label": label,
                "benefits": benefits_str,
                "state": state_str,
                "link": s.get('official_link') or s.get('official_url'),
                "match_percent": pct,
                "reasoning": s.get('reasoning')
            })
        return json.dumps({"message": response_msg, "schemes": schemes_list}, ensure_ascii=False)

    @staticmethod
    def build_scheme_details_response(scheme):
        """Formats detailed scheme information conversationally when matching a scheme."""
        name = scheme.get("scheme_name") or scheme.get("title")
        desc = scheme.get("description") or scheme.get("overview") or ""
        
        # Format benefits list
        benefits_raw = scheme.get("benefits")
        benefits_list = []
        if isinstance(benefits_raw, list):
            for b in benefits_raw:
                if isinstance(b, str):
                    benefits_list.append(f"- {b}")
                elif isinstance(b, dict):
                    title = b.get("title") or b.get("course_type") or b.get("category") or b.get("description")
                    amount = b.get("amount") or b.get("total_amount")
                    if title and amount:
                        benefits_list.append(f"- {title}: ₹{amount}")
                    elif title:
                        benefits_list.append(f"- {title}")
                    elif amount:
                        benefits_list.append(f"- ₹{amount}")
                    else:
                        benefits_list.append(f"- {b}")
        elif isinstance(benefits_raw, str):
            benefits_list.append(f"- {benefits_raw}")
        else:
            benefits_list.append("- Available as per scheme rules.")
        benefits_str = "\n".join(benefits_list)
        
        # Format eligibility list
        elig_raw = scheme.get("eligibility")
        elig_list = []
        if isinstance(elig_raw, list):
            for e in elig_raw:
                elig_list.append(f"- {e}")
        elif isinstance(elig_raw, str):
            elig_list.append(f"- {elig_raw}")
        elig_str = "\n".join(elig_list)
        
        # Format documents required
        docs_raw = scheme.get("documents_required") or scheme.get("required_documents") or scheme.get("documents")
        if isinstance(docs_raw, list):
            docs_str = ", ".join(docs_raw)
        elif isinstance(docs_raw, str):
            docs_str = docs_raw
        else:
            docs_str = "Aadhaar Card, Identity Proof, Address Proof"
            
        link = scheme.get("official_url") or scheme.get("official_link") or "#"
        
        msg = f"""Here are the details for **{name}**:

{desc}

**Key Benefits:**
{benefits_str}

**Eligibility Criteria:**
{elig_str}

**Required Documents:** {docs_str}
"""
        
        return json.dumps({
            "message": msg.strip(),
            "schemes": [{
                "name": name,
                "match_label": "Verified Scheme",
                "benefits": "; ".join([b[2:] for b in benefits_list]) if benefits_list else "Standard benefits",
                "state": scheme.get("state", "All India") if isinstance(scheme.get("state"), str) else ", ".join(scheme.get("state", ["All India"])),
                "link": link
            }]
        }, ensure_ascii=False)

    @staticmethod
    def build_structured_response(profile, matched_schemes):
        """Constructs the new API response adhering to the v2 schema.
        Includes evaluated_at timestamp, profile completeness flag, and detailed scheme info.
        """
        missing = ResponseBuilder._detect_missing_fields(profile)
        profile_complete = len(missing) == 0
        result = {
            "schema_version": ResponseBuilder.SCHEMA_VERSION,
            "evaluated_at": datetime.datetime.utcnow().isoformat() + "Z",
            "profile_complete": profile_complete,
            "schemes": []
        }
        for s in matched_schemes:
            pct = s.get('match_percent')
            if pct is None:
                continue
            # Compatibility label
            if pct >= 75:
                comp_label = f"High Compatibility ({pct}%)"
            else:
                comp_label = f"Moderate Compatibility ({pct}%)"
            # Score breakdown based on matched dimensions
            breakdown = {}
            weighting = getattr(EligibilityService, 'SCORING_WEIGHTS', {})
            matched_on = s.get('reasoning', {}).get('matched_on', [])
            for dim in matched_on:
                key = dim.lower().replace(' ', '_')
                if key in weighting:
                    breakdown[key] = weighting[key]
            result["schemes"].append({
                "name": s.get('scheme_name'),
                "compatibility_score": pct,
                "compatibility_label": comp_label,
                "reasoning": s.get('reasoning'),
                "score_breakdown": breakdown
            })
        return result
