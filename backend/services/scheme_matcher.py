import re
from difflib import SequenceMatcher


GENERIC_CATEGORY_TERMS = {
    "pension", "pensions", "pension scheme", "pension schemes",
    "healthcare", "health", "healthcare scheme", "healthcare schemes",
    "health scheme", "health schemes", "medical", "medical scheme", "medical schemes",
    "medical assistance", "treatment assistance", "medical treatment", "hospital treatment",
    "cancer", "cancer treatment", "cancer scheme", "cancer schemes",
    "education", "scholarship", "scholarships", "education scholarship", "education scholarships",
    "student scholarship", "student scholarships", "scholarships for students", "scholarship for students",
    "student", "students", "schemes for students", "schemes for student", "scholarship for student",
    "teacher", "teachers", "teaching", "schemes for teachers", "schemes related to teachers", "schemes for teaching",
    "farmer", "farmers", "farmer scheme", "farmer schemes", "farming scheme", "farming schemes",
    "agriculture", "farming", "crop", "crops", "kisan", "krishi", "fasal",
    "agriculture scheme", "agriculture schemes", "government schemes for farmers", "schemes for farmers",
    "business", "business loan", "business loans", "business loan scheme", "business loan schemes",
    "business scheme", "business schemes", "msme scheme", "msme schemes", "startup scheme",
    "business people", "schemes related to business", "schemes related to business people", "business owners",
    "disability", "disability scheme", "disability schemes", "disabled scheme",
    "women", "women welfare", "women welfare scheme", "women welfare schemes", "women scheme", "women schemes",
    "schemes for women", "are there any schemes for women",
    "loan", "loans", "loan scheme", "loan schemes", "housing", "housing scheme", "housing schemes"
}


def normalize(text):
    if not text:
        return ""
    t = text.lower().strip()
    t = t.replace("pradhan mantri", "pm")
    t = re.sub(r'[^a-z0-9]+', ' ', t)
    return " ".join(t.split())


def similarity_ratio(a, b):
    return SequenceMatcher(None, a, b).ratio()


def find_matching_scheme(query, schemes):
    """
    Robust scheme matching with ranking and fuzzy spelling variations:
    1. Exact scheme name match (Normalized)
    2. Exact alias match
    3. Exact abbreviation match
    4. Space-removed exact matching (e.g. pmkisan -> pm kisan)
    5. Fuzzy similarity matching on name/abbr/aliases (SequenceMatcher ratio >= 0.80)
    6. Fuzzy token subset matching with spelling tolerance (SequenceMatcher ratio >= 0.75 per word)
    """
    if not query or not schemes:
        return None

    # Clean query: lowercase and remove punctuation
    q = query.lower().strip()
    q = re.sub(r'[^\w\s\-]', ' ', q)
    
    # Remove common prefixes/noises
    prefixes = [
        "what are the benefits of", "what is the benefit of", "what are benefits of", "benefits of", "benefit of",
        "what are the documents required for", "what documents are required for", "what documents do i need for",
        "what documents are needed for", "documents required for", "documents needed for", "documents for",
        "how do i apply for", "how to apply for", "how can i apply for", "how do we apply for",
        "application process for", "application procedure for", "application details for", "apply for",
        "who is eligible for", "who can apply for", "what is the eligibility for", "what is the eligibility criteria for",
        "eligibility criteria for", "eligibility requirements for", "eligibility for", "eligibility of",
        "what is the amount of", "what is the assistance under",
        "what is the", "what is", "tell me about the", "tell me about", 
        "explain the", "explain", "details on", "details of", "details about",
        "info about", "information about", "show me", "about"
    ]
    prefixes.sort(key=len, reverse=True)
    for p in prefixes:
        if q.startswith(p + " ") or q == p:
            q = q[len(p):].strip()
            break
            
    # Remove suffix "scheme" or "yojana"
    if q.endswith(" scheme"):
        q = q[:-7].strip()
    elif q == "scheme":
        q = ""
    if q.endswith(" yojana"):
        q = q[:-7].strip()
    elif q == "yojana":
        q = ""

    q_norm = normalize(q)
    if not q_norm:
        return None

    # Broad category and discovery queries must NEVER match a single scheme
    if q_norm in GENERIC_CATEGORY_TERMS or normalize(query) in GENERIC_CATEGORY_TERMS:
        return None

    q_words = q_norm.split()
    candidates = []

    for s in schemes:
        name_val = s.get("scheme_name", "") or s.get("title", "")
        name_norm = normalize(name_val)
        abbr_val = s.get("abbreviation", "")
        abbr_norm = normalize(abbr_val)
        aliases = s.get("aliases", [])
        keywords = s.get("keywords", [])
        tags = s.get("tags", [])

        # 1. Exact Name Match
        if q_norm == name_norm:
            candidates.append((s, 100))
            continue

        # 2. Exact Abbreviation Match
        if abbr_norm and q_norm == abbr_norm:
            candidates.append((s, 95))
            continue

        # 3. Exact Alias Match
        alias_matched = False
        for alias in aliases:
            if q_norm == normalize(alias):
                candidates.append((s, 90))
                alias_matched = True
                break
        if alias_matched:
            continue

        # 4. Space-removed exact matching
        q_no_space = q_norm.replace(" ", "")
        if q_no_space == name_norm.replace(" ", ""):
            candidates.append((s, 85))
            continue
        if abbr_norm and q_no_space == abbr_norm.replace(" ", ""):
            candidates.append((s, 80))
            continue
        alias_no_space_matched = False
        for alias in aliases:
            if q_no_space == normalize(alias).replace(" ", ""):
                candidates.append((s, 75))
                alias_no_space_matched = True
                break
        if alias_no_space_matched:
            continue

        # 5. Fuzzy string similarity matching
        best_ratio = similarity_ratio(q_norm, name_norm)
        best_ratio = max(best_ratio, similarity_ratio(q_no_space, name_norm.replace(" ", "")))
        
        if abbr_norm:
            best_ratio = max(best_ratio, similarity_ratio(q_norm, abbr_norm), similarity_ratio(q_no_space, abbr_norm.replace(" ", "")))
            
        for alias in aliases:
            alias_norm = normalize(alias)
            best_ratio = max(best_ratio, similarity_ratio(q_norm, alias_norm), similarity_ratio(q_no_space, alias_norm.replace(" ", "")))

        if best_ratio >= 0.80:
            candidates.append((s, best_ratio * 70))
            continue

        # 6. Fuzzy token subset matching (token spelling correction tolerance)
        GENERIC_WORDS = {"scheme", "schemes", "yojana", "pension", "pensions", "health", "healthcare", "medical", "scholarship", "scholarships", "education", "farmer", "farmers", "business", "loan", "loans", "disability", "women", "welfare", "for", "in", "of", "and", "the", "a", "an", "pm", "government", "central", "state", "support", "card"}
        non_generic_q_words = [w for w in q_words if w not in GENERIC_WORDS]
        if not non_generic_q_words:
            continue

        name_words = name_norm.split()
        matched_words_count = 0
        for qw in q_words:
            word_matched = False
            for nw in name_words:
                if qw == nw or similarity_ratio(qw, nw) >= 0.75:
                    word_matched = True
                    break
            if not word_matched:
                for alias in aliases:
                    alias_words = normalize(alias).split()
                    for aw in alias_words:
                        if qw == aw or similarity_ratio(qw, aw) >= 0.75:
                            word_matched = True
                            break
                    if word_matched:
                        break
            if word_matched:
                matched_words_count += 1

        if matched_words_count == len(q_words):
            ratio = len(q_words) / max(len(name_words), 1)
            candidates.append((s, 40 + ratio * 20))
            continue

    if not candidates:
        return None

    candidates.sort(key=lambda item: (item[1], item[0].get("priority_score", 0)), reverse=True)
    return candidates[0][0]
