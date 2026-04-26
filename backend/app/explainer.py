# Component 3 - Patch Recommendation & Risk Prediction
# Author: Ramin
# Part of: Smart Contract Vulnerability Analysis System

"""Explanation builders for patch and risk outputs."""


class Explainer:
    """Generate plain-English explanations for API responses."""

    def build_risk_explanation(
        self,
        vulnerability_type: str,
        risk_level: str,
        estimated_loss: float,
        attack_probability: float,
        severity_score: float,
    ) -> str:
        """Build a concise natural-language risk explanation.

        Args:
            vulnerability_type: Vulnerability type being evaluated.
            risk_level: Final qualitative level.
            estimated_loss: Predicted loss in USD.
            attack_probability: Computed attack probability in [0, 1].
            severity_score: Weighted score used for risk buckets.

        Returns:
            A formatted explanation paragraph.
        """
        return (
            f"The contract appears exposed to {vulnerability_type}. "
            f"Based on model features and detector confidence, the predicted financial impact is "
            f"approximately ${estimated_loss:,.2f}. The attack probability is {attack_probability * 100:.2f}% "
            f"and the severity score is {severity_score:.2f}, resulting in a {risk_level} risk classification. "
            "Prioritize patching and post-fix verification before deployment."
        )
