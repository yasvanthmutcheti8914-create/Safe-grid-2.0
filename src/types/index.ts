export type UserRole = 'Operator' | 'Admin' | 'Viewer';

export interface UserProfile {
  username: string;
  role: UserRole;
  display_name: string;
  token?: string;
}

export type EventCategory =
  | 'UNWANTED_PHYSICAL_CONTACT'
  | 'BLOCKING_OR_FOLLOWING'
  | 'PHYSICAL_ALTERCATION'
  | 'VISIBLE_DISTRESS_RESPONSE'
  | 'NO_EVENT_DETECTED';

export type IncidentStatus =
  | 'PENDING_REVIEW'
  | 'VERIFIED'
  | 'ESCALATED'
  | 'DISMISSED'
  | 'CLOSED';

export type IncidentSource = 'UPLOADED_VIDEO_AI_ANALYSIS' | 'MANUAL_DEMO_EVENT';

export type ReviewPriority = 'low' | 'medium' | 'high';

export interface Incident {
  id: string;
  source: IncidentSource;
  video_id?: string | null;
  camera_id: string;
  registered_camera_location: string;
  latitude: number;
  longitude: number;
  event_category: EventCategory;
  start_seconds: number;
  end_seconds: number;
  description: string;
  people_involved_count: number;
  visible_distress_cues: string[];
  confidence: number;
  uncertainty_notes: string;
  recommended_review_priority: ReviewPriority;
  evidence_clip_path?: string | null;
  thumbnail_paths: string[];
  face_blur_applied: boolean;
  status: IncidentStatus;
  dismiss_reason?: string | null;
  escalation_notes?: string | null;
  alarm_approved: boolean;
  alarm_approved_at?: string | null;
  alarm_approved_by?: string | null;
  created_at: string;
  updated_at: string;
}

export type VideoAnalysisStatus =
  | 'UPLOADED'
  | 'PROCESSING'
  | 'ANALYSING'
  | 'COMPLETED'
  | 'FAILED'
  | 'BLOCKED';

export interface VideoRecord {
  id: string;
  original_filename: string;
  stored_path: string;
  normalized_path?: string | null;
  duration_seconds?: number | null;
  file_size_bytes: number;
  camera_id: string;
  camera_location: string;
  latitude: number;
  longitude: number;
  face_blur_requested: boolean;
  analysis_status: VideoAnalysisStatus;
  overall_summary?: string | null;
  limitations?: string | null;
  error_message?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Camera {
  id: string;
  name: string;
  location_label: string;
  latitude: number;
  longitude: number;
  status: string;
  is_demo: boolean;
}

export interface AuditLogEntry {
  id: string;
  user_id: string;
  user_role: string;
  action: string;
  entity_type: string;
  entity_id: string;
  outcome: string;
  details?: Record<string, any>;
  created_at: string;
}

export interface SystemHealth {
  status: string;
  backend: string;
  database: string;
  gemini_configured: boolean;
  gemini_model: string;
  storage: string;
  camera_mode: string;
  limitations_notice: string;
  evidence_disclaimer: string;
  alarm_notice: string;
  timestamp: string;
}
