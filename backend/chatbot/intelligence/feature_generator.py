class FeatureGenerator:
    """
    Computes deterministic metrics/features for each eligible scheme
    before they are passed to the Recommendation Engine.
    """

    def __init__(self, user_profile, conversation_context):
        self.user_profile = user_profile
        self.conversation_context = conversation_context

    def generate_features(self, scheme) -> dict:
        """
        Calculate mathematical alignment between user profile and scheme.
        """
        features = {}
        
        # 1. Occupation Match (0.0 to 1.0)
        features['occupation_match'] = self._calculate_occupation_match(scheme)
        
        # 2. Education Match (0.0 to 1.0)
        features['education_match'] = self._calculate_education_match(scheme)
        
        # 3. Income Priority (Higher priority for lower income brackets if scheme targets them)
        features['income_priority'] = self._calculate_income_priority(scheme)
        
        # 4. Conversation Priority (Did the user explicitly mention keywords from this scheme recently?)
        features['conversation_priority'] = self._calculate_conversation_priority(scheme)
        
        # 5. Semantic Similarity (Computed upstream via embeddings/ChromaDB, we just pass it along or retrieve it here)
        features['semantic_similarity'] = scheme.get('semantic_similarity', 0.5)

        # 6. Urgency Score (e.g., scheme application deadline is approaching)
        features['urgency_score'] = self._calculate_urgency_score(scheme)

        return features

    def _calculate_occupation_match(self, scheme) -> float:
        user_occ = self.user_profile.get("occupation", "").lower()
        target_occs = [occ.lower() for occ in scheme.get("target_occupations", [])]
        if not user_occ or not target_occs:
            return 0.5  # Neutral if unknown
        return 1.0 if user_occ in target_occs else 0.0

    def _calculate_education_match(self, scheme) -> float:
        user_edu = self.user_profile.get("education", "").lower()
        target_edus = [edu.lower() for edu in scheme.get("target_education", [])]
        if not user_edu or not target_edus:
            return 0.5
        return 1.0 if user_edu in target_edus else 0.0

    def _calculate_income_priority(self, scheme) -> float:
        # Placeholder deterministic logic
        return 0.8

    def _calculate_conversation_priority(self, scheme) -> float:
        # Placeholder deterministic logic
        return 0.5

    def _calculate_urgency_score(self, scheme) -> float:
        # Placeholder deterministic logic
        return 0.5
