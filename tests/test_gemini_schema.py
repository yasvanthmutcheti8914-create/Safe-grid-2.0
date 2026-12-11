import pytest
from pydantic import ValidationError
from backend.schemas.gemini import GeminiAnalysisResult, FlaggedEvent

def test_valid_gemini_schema():
    data = {
        "events": [
            {
                "start_seconds": 10.5,
                "end_seconds": 15.0,
                "category": "UNWANTED_PHYSICAL_CONTACT",
                "observable_description": "Subject A grabs Subject B's wrist while Subject B recoils.",
                "people_involved_count": 2,
                "visible_distress_cues": ["wrist pull-back", "recoiling stance"],
                "confidence": 0.89,
                "uncertainty_notes": "Optical glare on camera dome at top-left.",
                "recommended_review_priority": "high"
            }
        ],
        "overall_summary": "Observable physical altercation with clear withdrawal movements.",
        "limitations": "Wide-angle lens distortion at outer perimeter."
    }
    result = GeminiAnalysisResult.model_validate(data)
    assert len(result.events) == 1
    assert result.events[0].category == "UNWANTED_PHYSICAL_CONTACT"
    assert result.events[0].confidence == 0.89

def test_invalid_category_rejected():
    data = {
        "events": [
            {
                "start_seconds": 5.0,
                "end_seconds": 8.0,
                "category": "CRIMINAL_SUSPICIOUS_INTENT",  # Prohibited category
                "observable_description": "Looks suspicious",
                "confidence": 0.9,
                "uncertainty_notes": "None",
                "recommended_review_priority": "high"
            }
        ],
        "overall_summary": "Summary",
        "limitations": "None"
    }
    with pytest.raises(ValidationError):
        GeminiAnalysisResult.model_validate(data)

def test_malformed_confidence_range_rejected():
    data = {
        "events": [
            {
                "start_seconds": 2.0,
                "end_seconds": 4.0,
                "category": "PHYSICAL_ALTERCATION",
                "observable_description": "Pushing observed",
                "confidence": 1.5,  # Must be <= 1.0
                "uncertainty_notes": "None",
                "recommended_review_priority": "medium"
            }
        ],
        "overall_summary": "Summary",
        "limitations": "None"
    }
    with pytest.raises(ValidationError):
        GeminiAnalysisResult.model_validate(data)
