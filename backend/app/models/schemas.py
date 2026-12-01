from datetime import datetime
from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


# ---- Tracker / Progress ----
CodingPlatform = Literal["github", "leetcode", "hackerrank", "codechef"]


class TrackerRequest(BaseModel):
    github_username: Optional[str] = None
    leetcode_username: Optional[str] = None
    codechef_username: Optional[str] = None
    hackerrank_username: Optional[str] = None


class CodingProfileSnapshotResponse(BaseModel):
    platform: CodingPlatform
    username: str
    stats: Dict[str, Any]
    fetched_at: datetime


class TrackerResponse(BaseModel):
    github: Optional[Dict[str, Any]] = None
    leetcode: Optional[Dict[str, Any]] = None
    codechef: Optional[Dict[str, Any]] = None
    hackerrank: Optional[Dict[str, Any]] = None
    ai_analysis: str


# ---- Resume ----
class ResumeTailorRequest(BaseModel):
    aimed_role: str
    target_company: Optional[str] = ""
    resume_text: str
    github_username: Optional[str] = None
    leetcode_username: Optional[str] = None


class SuggestionItem(BaseModel):
    id: str
    title: str
    why: str
    course: bool = False


class RoadmapSource(BaseModel):
    title: str
    url: str
    snippet: str = ""


class ResumeTailorResponse(BaseModel):
    id: int
    aimed_role: str
    summary_original: str
    summary_tailored: str
    matched_skills: List[str]
    added_skills: List[str]
    skill_gaps: List[str]
    bullet_improvements: List[Dict[str, str]]
    suggestions: List[SuggestionItem]
    full_tailored_text: str
    roadmap_sources: List[RoadmapSource] = Field(default_factory=list)


class SaveTailoredResumeRequest(BaseModel):
    aimed_role: str
    target_company: Optional[str] = ""
    tailored_text: str
    applied_edits: Optional[str] = ""


# ---- Interview ----
class InterviewStartRequest(BaseModel):
    aimed_role: str
    company: Optional[str] = "Google"
    round_type: str = "coding"  # coding, design, behavioral
    resume_text: Optional[str] = None
    with_voice: bool = False


class InterviewStartResponse(BaseModel):
    session_id: int
    company: str
    round_type: str
    question_index: int
    total_questions: int
    interviewer_message: str
    audio_base64: Optional[str] = None
    degraded: bool = False  # True when practice questions are used because the AI is unavailable
    notice: Optional[str] = None


class InterviewAnswerRequest(BaseModel):
    session_id: int
    answer_text: str
    with_voice: bool = False


class InterviewAnswerResponse(BaseModel):
    session_id: int
    question_index: int
    is_finished: bool
    feedback: str
    score: int
    next_question: Optional[str] = None
    final_report: Optional[Dict[str, Any]] = None
    audio_base64: Optional[str] = None
    degraded: bool = False
    notice: Optional[str] = None


# ---- Discovery ----
class DiscoveryRequest(BaseModel):
    query: str
    aimed_role: Optional[str] = None
    platform: Optional[str] = None
    location: Optional[str] = Field(default=None, max_length=120)


class JobSearchRequest(BaseModel):
    keyword: str = ""
    query: Optional[str] = None
    aimed_role: Optional[str] = None
    location: str = ""
    remote_only: bool = False
    skills: List[str] = Field(default_factory=list)
    preferences: List[str] = Field(default_factory=list)
    limit: int = 20


# ---- Voice (ElevenLabs TTS / STT / Navigation) ----
class TTSRequest(BaseModel):
    text: str
    voice_id: Optional[str] = None
    model_id: Optional[str] = None
    format: str = "mp3"  # "mp3" | "base64"


class STTResponse(BaseModel):
    text: str
    language_code: Optional[str] = None
    model_id: str
    provider: str = "elevenlabs"


class VoiceNavigateRequest(BaseModel):
    text: str
    with_voice: bool = True


class VoiceNavigateResponse(BaseModel):
    transcript: str
    route: str
    label: str
    reply: str
    params: Dict[str, Any] = {}
    audio_base64: Optional[str] = None
    provider: str = "elevenlabs"
