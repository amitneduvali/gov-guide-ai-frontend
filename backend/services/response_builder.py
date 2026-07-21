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

        # Check for minimum profile fields for recommendations (Occupation, State, Income)
        has_min_profile = (
            profile.get("occupation") and str(profile.get("occupation")).strip() != "" and str(profile.get("occupation")).strip().upper() != "N/A"
            and profile.get("state") and str(profile.get("state")).strip() != "" and str(profile.get("state")).strip().upper() != "N/A"
            and profile.get("income") is not None and str(profile.get("income")).strip() != "" and str(profile.get("income")).strip().upper() != "N/A"
        )

        # 2. Missing fields handling
        if missing_fields:
            if not completed_fields:
                response = "I don't have enough information yet. To check your precise eligibility, please provide the remaining details:\n\n"
                for idx, field in enumerate(missing_fields, 1):
                    question = ResponseBuilder.FIELD_QUESTIONS.get(field, f"Please specify your {field}.")
                    response += f"{idx}. **{question}**\n"
                return json.dumps({"message": response}, ensure_ascii=False)
            
            response = tracker_section
            response += "To check your precise eligibility, please provide the remaining details:\n\n"
            for idx, field in enumerate(missing_fields, 1):
                question = ResponseBuilder.FIELD_QUESTIONS.get(field, f"Please specify your {field}.")
                response += f"{idx}. **{question}**\n"
            if matched_schemes and has_min_profile:
                names = [s.get("scheme_name") for s in matched_schemes[:3]]
                response += f"\n*(Based on your profile, you may qualify for: {', '.join(names)})*\n"
            return json.dumps({"message": response}, ensure_ascii=False)

        # 3. No matches
        if not matched_schemes:
            response = tracker_section
            if completed_fields:
                response += (
                    "Based on your profile, there are currently no government schemes matching your specific criteria in our database.\n\n"
                    "Please verify your details or double check with your local state guidelines for newly introduced programs."
                )
            else:
                response += (
                    "I don't have enough information yet.\n\n"
                    "Please verify your details or double check with your local state guidelines for newly introduced programs."
                )
            return json.dumps({"message": response}, ensure_ascii=False)

        # 4. Matches present – legacy text response
        response_msg = tracker_section
        if completed_fields:
            response_msg += "Based on your verified profile, here are the most relevant schemes for you:"
        else:
            response_msg += "I don't have enough information yet."
        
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
    def build_profile_update_response(extracted_fields, missing_fields):
        """Acknowledges ONLY fields extracted from the current message."""
        if not extracted_fields:
            extracted_fields = {}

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

        saved_labels = []
        for field, val in extracted_fields.items():
            if field == "is_other_person":
                continue
            if val is not None and str(val).strip() != "" and str(val).strip().upper() != "N/A":
                saved_labels.append(name_map.get(field, field.replace("_", " ").title()))

        if not saved_labels:
            return json.dumps({"message": "I couldn't detect any profile details in your message. Please share your age, gender, state, occupation, or income."}, ensure_ascii=False)

        response = "I've saved the following from your message:\n\n"
        for label in saved_labels:
            response += f"✓ **{label}**\n"

        if missing_fields:
            response += "\nTo check your precise eligibility, please provide the remaining details:\n\n"
            for idx, field in enumerate(missing_fields, 1):
                question = ResponseBuilder.FIELD_QUESTIONS.get(field, f"Please specify your {field}.")
                response += f"{idx}. **{question}**\n"

        return json.dumps({"message": response.strip()}, ensure_ascii=False)

    @staticmethod
    def _format_application_response(scheme, name, link):
        app_mode = scheme.get("application_mode", "Online & Offline")
        app_url = scheme.get("application_url") or scheme.get("official_url") or scheme.get("official_link") or link
        process_raw = scheme.get("application_process") or scheme.get("how_to_apply") or {}

        lines = [f"Here is how to apply for **{name}**:\n"]
        lines.append(f"**Application Mode:** {app_mode}")
        if app_url and app_url != "#":
            lines.append(f"**Official Portal:** {app_url}\n")

        if isinstance(process_raw, dict):
            online = process_raw.get("online") or process_raw.get("online_process") or []
            offline = process_raw.get("offline") or process_raw.get("offline_process") or []
            if online:
                lines.append("**Online Process:**")
                for idx, step in enumerate(online, 1):
                    if isinstance(step, dict):
                        lines.append(f"{idx}. {step.get('title') or step.get('step') or 'Step'}: {step.get('description', '')}")
                    else:
                        lines.append(f"{idx}. {step}")
            if offline:
                lines.append("\n**Offline Process:**")
                for idx, step in enumerate(offline, 1):
                    if isinstance(step, dict):
                        lines.append(f"{idx}. {step.get('title') or step.get('step') or 'Step'}: {step.get('description', '')}")
                    else:
                        lines.append(f"{idx}. {step}")
        elif isinstance(process_raw, list):
            lines.append("**Application Steps:**")
            for idx, step in enumerate(process_raw, 1):
                lines.append(f"{idx}. {step}")

        if len(lines) <= 2:
            lines.append("\nVisit the official portal or your nearest Common Service Centre to apply.")

        return "\n".join(lines)

    @staticmethod
    def _format_faq_response(scheme, name):
        faq_raw = scheme.get("faq") or scheme.get("faqs") or []
        if not faq_raw:
            return f"No FAQs are available for **{name}** at the moment."

        lines = [f"Here are frequently asked questions about **{name}**:\n"]
        for item in faq_raw:
            if isinstance(item, dict):
                q = item.get("question", "")
                a = item.get("answer", "")
                lines.append(f"**Q:** {q}\n**A:** {a}\n")
            else:
                lines.append(f"- {item}")
        return "\n".join(lines).strip()

    @staticmethod
    def build_scheme_intent_response(scheme, intent):
        """Formats specific scheme details based on the user's intent."""
        name = scheme.get("scheme_name") or scheme.get("title")
        link = scheme.get("official_url") or scheme.get("official_link") or "#"
        desc = scheme.get("description") or scheme.get("overview") or ""
        state_val = scheme.get("state", "All India")
        state_str = state_val if isinstance(state_val, str) else ", ".join(state_val)

        # 1. Format benefits list
        benefits_raw = scheme.get("benefits")
        benefits_list = []
        if isinstance(benefits_raw, list):
            for b in benefits_raw:
                if isinstance(b, str):
                    benefits_list.append(f"- {b}")
                elif isinstance(b, dict):
                    title = b.get("title") or b.get("course_type") or b.get("category") or b.get("description")
                    amount = b.get("amount") or b.get("total_amount")
                    desc_text = b.get("description") or ""
                    if title and amount and desc_text:
                        benefits_list.append(f"- {title} (₹{amount}): {desc_text}")
                    elif title and amount:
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

        # 2. Format eligibility list
        elig_raw = scheme.get("eligibility")
        elig_list = []
        if isinstance(elig_raw, list):
            for e in elig_raw:
                elig_list.append(f"- {e}")
        elif isinstance(elig_raw, str):
            elig_list.append(f"- {elig_raw}")
        else:
            elig_list.append("- Criteria not specified.")
        elig_str = "\n".join(elig_list)

        # 3. Format documents required
        docs_raw = scheme.get("documents_required") or scheme.get("required_documents") or scheme.get("documents")
        docs_list = []
        if isinstance(docs_raw, list):
            for d in docs_raw:
                docs_list.append(f"- {d}")
        elif isinstance(docs_raw, str):
            docs_list.append(f"- {docs_raw}")
        else:
            docs_list.append("- Aadhaar Card")
            docs_list.append("- Identity Proof")
            docs_list.append("- Address Proof")
        docs_str = "\n".join(docs_list)

        # 4. Filter amount-related info
        amount_keywords = ["₹", "rs", "rupee", "amount", "assistance", "financial", "fee", "cost", "scholarship", "grant", "sum", "stipend", "pay"]
        amount_list = []
        for b in benefits_list:
            b_clean = b.lower()
            if any(kw in b_clean for kw in amount_keywords) or any(char.isdigit() for char in b_clean):
                amount_list.append(b)
        # Check FAQs as well for amount info
        faq_raw = scheme.get("faq", [])
        if faq_raw:
            for item in faq_raw:
                q = item.get("question", "").lower()
                a = item.get("answer", "").lower()
                if any(kw in q or kw in a for kw in ["amount", "how much", "financial", "rupee", "₹", "scholarship", "stipend", "grant"]):
                    amount_list.append(f"- {item.get('question')}: {item.get('answer')}")
        if not amount_list:
            amount_list.append("- Standard financial assistance as per scheme guidelines.")
        amount_str = "\n".join(amount_list)

        if intent == "documents":
            msg = f"Here are the required documents for **{name}**:\n\n{docs_str}"
        elif intent == "eligibility":
            msg = f"Here is the eligibility criteria for **{name}**:\n\n{elig_str}"
        elif intent == "benefits":
            msg = f"Here are the benefits of **{name}**:\n\n{benefits_str}"
        elif intent == "amount":
            msg = f"Here is the amount-related information for **{name}**:\n\n{amount_str}"
        elif intent == "application":
            msg = ResponseBuilder._format_application_response(scheme, name, link)
        elif intent == "faq":
            msg = ResponseBuilder._format_faq_response(scheme, name)
        else:
            msg = f"Information for **{name}**:\n\n{desc}"

        return json.dumps({
            "message": msg.strip(),
            "schemes": [{
                "name": name,
                "match_label": "Verified Scheme",
                "benefits": "; ".join([b[2:] for b in benefits_list]) if benefits_list else "Standard benefits",
                "state": state_str,
                "link": link
            }]
        }, ensure_ascii=False)

    @staticmethod
    def build_category_response(category_name, schemes, custom_message=None):
        """Builds a deterministic response for category-based scheme searches."""
        schemes_list = []
        msg = custom_message if custom_message else f"Here are the government schemes for **{category_name}**:\n\n"
        for s in schemes:
            name = s.get("scheme_name") or s.get("title")
            desc = s.get("description") or s.get("overview") or ""
            if not custom_message:
                msg += f"- **{name}**: {desc}\n"
            
            # format benefits list for cards
            benefits_raw = s.get("benefits")
            processed = []
            if isinstance(benefits_raw, list):
                for b in benefits_raw:
                    if isinstance(b, str):
                        processed.append(b)
                    elif isinstance(b, dict):
                        title = b.get("title") or b.get("description")
                        amount = b.get("amount")
                        if title and amount:
                            processed.append(f"{title}: ₹{amount}")
                        elif title:
                            processed.append(title)
            elif isinstance(benefits_raw, str):
                processed.append(benefits_raw)
            benefits_str = "; ".join(processed) if processed else "Available as per scheme rules."
                
            link = s.get("official_url") or s.get("official_link") or "#"
            state_val = s.get("state", "All India")
            state_str = state_val if isinstance(state_val, str) else ", ".join(state_val)
            
            schemes_list.append({
                "name": name,
                "match_label": "Category Match",
                "benefits": benefits_str,
                "state": state_str,
                "link": link
            })
            
        return json.dumps({
            "message": msg.strip(),
            "schemes": schemes_list
        }, ensure_ascii=False)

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

            semantic_similarity = s.get('semantic_similarity')
            raw_confidence = s.get('confidence')
            confidence_pct = None
            if raw_confidence is not None:
                try:
                    confidence_pct = float(raw_confidence)
                    if confidence_pct <= 1.0:
                        confidence_pct *= 100
                except Exception:
                    confidence_pct = None

            if confidence_pct is None:
                if semantic_similarity is not None:
                    profile_complete_score = 100 if len(ResponseBuilder._detect_missing_fields(profile)) == 0 else 70
                    confidence_pct = round((semantic_similarity * 0.5 + pct / 100 * 0.3 + profile_complete_score / 100 * 0.2) * 100, 2)
                else:
                    confidence_pct = pct

            sources = []
            if semantic_similarity is not None:
                sources.append({
                    "title": "Semantic Retrieval",
                    "section": "Vector Search",
                    "score": round(semantic_similarity * 100, 2)
                })
            if matched_on:
                sources.append({
                    "title": "Eligibility Rules",
                    "section": "Rule Engine",
                    "score": pct
                })
            if len(ResponseBuilder._detect_missing_fields(profile)) == 0:
                sources.append({
                    "title": "Profile Completeness",
                    "section": "Profile",
                    "score": 100
                })
            if s.get('rank') is not None or breakdown:
                sources.append({
                    "title": "Ranking Score",
                    "section": "Ranking",
                    "score": round(100 - (s.get('rank', 1) - 1) * 5, 2)
                })

            scheme_payload = {**s}
            scheme_payload["compatibility_score"] = pct
            scheme_payload["compatibility_label"] = comp_label
            scheme_payload["score_breakdown"] = breakdown
            scheme_payload["match_percent"] = pct
            scheme_payload["confidence"] = confidence_pct
            scheme_payload["semantic_similarity"] = semantic_similarity
            scheme_payload["explainability_sources"] = sources
            result["schemes"].append(scheme_payload)
        return result
