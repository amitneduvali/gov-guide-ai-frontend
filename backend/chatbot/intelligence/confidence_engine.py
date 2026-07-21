class ConfidenceEngine:
    """
    Computes a mathematical confidence score for an AI response or recommendation.
    Avoids arbitrary LLM confidence outputs by computing it based on grounding metrics.
    """

    def compute_confidence(self, semantic_similarity: float, profile_completeness: float, rule_certainty: float, retrieval_score: float) -> float:
        """
        Calculate confidence out of 1.0 (or 100%)
        """
        # Weighting factors
        weights = {
            'semantic': 0.3,
            'completeness': 0.3,
            'rule': 0.2,
            'retrieval': 0.2
        }

        confidence = (
            (semantic_similarity * weights['semantic']) +
            (profile_completeness * weights['completeness']) +
            (rule_certainty * weights['rule']) +
            (retrieval_score * weights['retrieval'])
        )
        
        return round(confidence, 2)
