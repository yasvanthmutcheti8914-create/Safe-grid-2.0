import json
import logging
from typing import Optional, Protocol
from backend.config import settings
from backend.schemas.gemini import GeminiAnalysisResult, FlaggedEvent

logger = logging.getLogger(__name__)

SYSTEM_INSTRUCTION = """You are SafeGrid AI, an objective, visual-only public safety observation tool.
Your sole role is to inspect the uploaded video footage and identify time-stamped moments of possible harassment, obstruction, or physical distress.

STRICT OBSERVATIONAL CONSTRAINTS:
1. Detect ONLY OBSERVABLE physical events within these exact allowed categories:
   - UNWANTED_PHYSICAL_CONTACT: one person touching, grabbing or restraining another who appears to resist or move away.
   - BLOCKING_OR_FOLLOWING: persistent obstruction or following of a person who is trying to leave.
   - PHYSICAL_ALTERCATION: pushing, striking, or an active struggle.
   - VISIBLE_DISTRESS_RESPONSE: a person recoiling, pushing someone away, running, or calling for help.
   - NO_EVENT_DETECTED: use if no clear, observable incident occurs.

2. STRICTLY PROHIBITED INFERENCES:
   - NO facial recognition, personal identification, or identity speculation.
   - NO judging 'bad behaviour' or guilt from facial expressions alone. (Expressions may only be mentioned as weak secondary context).
   - NO inferences regarding gender-based stereotypes, clothing, social identity, caste, religion, or criminal intent.
   - Never determine guilt. Never suggest legal conclusions. Never command hardware or emergency response.
   - All findings are probabilistic visual evidence for a human reviewer.

3. UNCERTAINTY:
   - Explicitly note visual occlusions, bad angles, poor lighting, or camera distance in 'uncertainty_notes'.
   - If nothing clear is observed, return NO_EVENT_DETECTED.
"""

class GeminiClientProtocol(Protocol):
    def analyze_video(self, video_path: str, duration_seconds: float) -> GeminiAnalysisResult:
        ...

class RealGeminiService:
    def __init__(self, api_key: str = settings.GEMINI_API_KEY, model_name: str = settings.GEMINI_MODEL):
        self.api_key = api_key
        self.model_name = model_name
        self.client = None
        if self.api_key:
            try:
                from google import genai
                self.client = genai.Client(api_key=self.api_key)
            except Exception as e:
                logger.warning(f"Failed to initialize Google GenAI SDK: {e}")

    def analyze_video(self, video_path: str, duration_seconds: float) -> GeminiAnalysisResult:
        if not self.client:
            raise ValueError("GEMINI_API_KEY is not configured on the backend.")

        from google.genai import types

        # Upload video via Gemini Files API
        try:
            uploaded_file = self.client.files.upload(file=video_path)
        except Exception as e:
            raise RuntimeError(f"Failed to upload video to Gemini Files API: {str(e)}")

        prompt_text = (
            "Analyze the attached CCTV footage. Detect only observable physical behaviors matching "
            "UNWANTED_PHYSICAL_CONTACT, BLOCKING_OR_FOLLOWING, PHYSICAL_ALTERCATION, or VISIBLE_DISTRESS_RESPONSE. "
            "Return valid structured JSON adhering strictly to the schema."
        )

        # Attempt call with structured schema, retry once if invalid JSON returned
        last_error = None
        for attempt in range(2):
            try:
                response = self.client.models.generate_content(
                    model=self.model_name,
                    contents=[uploaded_file, prompt_text],
                    config=types.GenerateContentConfig(
                        system_instruction=SYSTEM_INSTRUCTION,
                        response_mime_type="application/json",
                        response_schema=GeminiAnalysisResult,
                    ),
                )
                
                # Check for safety / filter blocks
                if not response.text:
                    if hasattr(response, "candidates") and response.candidates:
                        candidate = response.candidates[0]
                        if candidate.finish_reason and "SAFETY" in str(candidate.finish_reason):
                            raise PermissionError("Analysis blocked by AI safety filters; manual human review mandatory.")
                    raise ValueError("Empty response returned by Gemini model.")

                # Parse and validate with Pydantic
                parsed = GeminiAnalysisResult.model_validate_json(response.text)
                return parsed

            except PermissionError:
                raise
            except Exception as e:
                last_error = e
                logger.warning(f"Gemini analysis attempt {attempt + 1} failed: {e}")

        raise RuntimeError(f"Gemini analysis failed after retry: {str(last_error)}")

class MockGeminiService:
    """
    Mock Gemini service for deterministic automated testing and offline hackathon demonstrations.
    Returns high-fidelity behavioral detection adhering strictly to ethical constraints.
    """
    def __init__(self, model_name: str = "mock-gemini-2.5-flash"):
        self.model_name = model_name

    def analyze_video(self, video_path: str, duration_seconds: float) -> GeminiAnalysisResult:
        dur = max(duration_seconds, 15.0)
        
        # Realistic CCTV demonstration scenario:
        # At ~25% through footage: person blocking hallway
        # At ~45% through footage: unwanted physical contact with distress recoil
        event1_start = round(dur * 0.20, 1)
        event1_end = round(dur * 0.38, 1)
        event2_start = round(dur * 0.45, 1)
        event2_end = round(dur * 0.65, 1)

        events = [
            FlaggedEvent(
                start_seconds=event1_start,
                end_seconds=event1_end,
                category="BLOCKING_OR_FOLLOWING",
                observable_description=(
                    "Individual 1 steps repeatedly into the movement vector of Individual 2, "
                    "restricting egress toward the exit corridor."
                ),
                people_involved_count=2,
                visible_distress_cues=["abrupt stopping", "repeatedly changing direction to bypass"],
                confidence=0.82,
                uncertainty_notes="Angle is elevated ~30 degrees; subject faces partially turned away from camera.",
                recommended_review_priority="medium"
            ),
            FlaggedEvent(
                start_seconds=event2_start,
                end_seconds=event2_end,
                category="UNWANTED_PHYSICAL_CONTACT",
                observable_description=(
                    "Individual 1 extends arm and grasps Individual 2's forearm. "
                    "Individual 2 visibly pulls backwards, recoils, and increases physical distance."
                ),
                people_involved_count=2,
                visible_distress_cues=["abrupt arm pull-back", "recoiling torso", "accelerated backward steps"],
                confidence=0.91,
                uncertainty_notes="Brief optical occlusion when passing behind structural pillar between key frames.",
                recommended_review_priority="high"
            )
        ]

        return GeminiAnalysisResult(
            events=events,
            overall_summary=(
                "Footage displays a sequential interpersonal interaction where initial physical pathway "
                "obstruction transitions into unwanted forearm contact and visible recoil response."
            ),
            limitations=(
                "Elevated focal perspective and overhead fluorescent glare limit fine depth estimation; "
                "facial expressions cannot be validated and are excluded from analysis."
            )
        )

def get_gemini_service() -> GeminiClientProtocol:
    """Dependency injection factory for Gemini service."""
    if settings.GEMINI_API_KEY and len(settings.GEMINI_API_KEY.strip()) > 10:
        try:
            return RealGeminiService(api_key=settings.GEMINI_API_KEY, model_name=settings.GEMINI_MODEL)
        except Exception:
            return MockGeminiService()
    return MockGeminiService()
