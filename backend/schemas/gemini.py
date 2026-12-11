from typing import List, Literal
from pydantic import BaseModel, Field

EventCategoryLiteral = Literal[
    "UNWANTED_PHYSICAL_CONTACT",
    "BLOCKING_OR_FOLLOWING",
    "PHYSICAL_ALTERCATION",
    "VISIBLE_DISTRESS_RESPONSE",
    "NO_EVENT_DETECTED"
]

ReviewPriorityLiteral = Literal["low", "medium", "high"]

class FlaggedEvent(BaseModel):
    start_seconds: float = Field(..., ge=0, description="Start timestamp of the event in seconds")
    end_seconds: float = Field(..., ge=0, description="End timestamp of the event in seconds")
    category: EventCategoryLiteral = Field(..., description="Observable behavior category")
    observable_description: str = Field(..., description="Objective description of observable physical movements only")
    people_involved_count: int = Field(default=2, ge=1, description="Count of distinct persons observable in the event")
    visible_distress_cues: List[str] = Field(default_factory=list, description="Specific visible distress cues observed (e.g. recoiling, running)")
    confidence: float = Field(..., ge=0.0, le=1.0, description="Confidence score from 0.0 to 1.0 reflecting visual clarity")
    uncertainty_notes: str = Field(..., description="Explicit notes on what is unclear, occluded, or uncertain")
    recommended_review_priority: ReviewPriorityLiteral = Field(..., description="Recommended human review urgency")

class GeminiAnalysisResult(BaseModel):
    events: List[FlaggedEvent] = Field(default_factory=list, description="List of detected observable events")
    overall_summary: str = Field(..., description="High level summary of the observable video actions")
    limitations: str = Field(..., description="Explicit visual and environmental limitations (e.g., angle, lighting, occlusion)")
