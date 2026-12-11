import { Incident, VideoRecord, Camera, AuditLogEntry, SystemHealth, UserProfile } from '../types';

const BASE_URL = '/api';

function getAuthHeader(): Record<string, string> {
  const token = localStorage.getItem('safegrid_token');
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export const api = {
  // Health
  getHealth: async (): Promise<SystemHealth> => {
    const res = await fetch(`${BASE_URL}/health`);
    if (!res.ok) throw new Error('Failed to fetch system health');
    return res.json();
  },

  // Auth
  login: async (username: string, password: string): Promise<UserProfile> => {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Authentication failed' }));
      throw new Error(err.detail || 'Authentication failed');
    }
    const data = await res.json();
    localStorage.setItem('safegrid_token', data.token);
    return data;
  },

  getCurrentUser: async (): Promise<UserProfile> => {
    const res = await fetch(`${BASE_URL}/auth/me`, {
      headers: getAuthHeader(),
    });
    if (!res.ok) throw new Error('Session invalid');
    return res.json();
  },

  logout: () => {
    localStorage.removeItem('safegrid_token');
  },

  // Videos
  uploadVideo: async (formData: FormData): Promise<VideoRecord> => {
    const res = await fetch(`${BASE_URL}/videos/upload`, {
      method: 'POST',
      headers: getAuthHeader(),
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Upload failed' }));
      throw new Error(err.detail || 'Upload failed');
    }
    return res.json();
  },

  analyzeVideo: async (videoId: string): Promise<VideoRecord> => {
    const res = await fetch(`${BASE_URL}/videos/${videoId}/analyze`, {
      method: 'POST',
      headers: getAuthHeader(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Analysis trigger failed' }));
      throw new Error(err.detail || 'Analysis trigger failed');
    }
    return res.json();
  },

  getVideos: async (): Promise<VideoRecord[]> => {
    const res = await fetch(`${BASE_URL}/videos`, {
      headers: getAuthHeader(),
    });
    if (!res.ok) throw new Error('Failed to fetch videos');
    return res.json();
  },

  getVideo: async (videoId: string): Promise<VideoRecord> => {
    const res = await fetch(`${BASE_URL}/videos/${videoId}`, {
      headers: getAuthHeader(),
    });
    if (!res.ok) throw new Error('Failed to fetch video');
    return res.json();
  },

  deleteVideo: async (videoId: string): Promise<void> => {
    const res = await fetch(`${BASE_URL}/videos/${videoId}`, {
      method: 'DELETE',
      headers: getAuthHeader(),
    });
    if (!res.ok) throw new Error('Failed to delete video');
  },

  // Incidents
  getIncidents: async (filters?: { status?: string; category?: string; priority?: string; source?: string; video_id?: string }): Promise<Incident[]> => {
    const params = new URLSearchParams();
    if (filters?.status) params.set('status', filters.status);
    if (filters?.category) params.set('category', filters.category);
    if (filters?.priority) params.set('priority', filters.priority);
    if (filters?.source) params.set('source', filters.source);
    if (filters?.video_id) params.set('video_id', filters.video_id);

    const res = await fetch(`${BASE_URL}/incidents?${params.toString()}`, {
      headers: getAuthHeader(),
    });
    if (!res.ok) throw new Error('Failed to fetch incidents');
    return res.json();
  },

  getIncident: async (incidentId: string): Promise<Incident> => {
    const res = await fetch(`${BASE_URL}/incidents/${incidentId}`, {
      headers: getAuthHeader(),
    });
    if (!res.ok) throw new Error('Failed to fetch incident');
    return res.json();
  },

  reviewIncident: async (
    incidentId: string,
    action: 'VERIFY' | 'DISMISS' | 'ESCALATE' | 'CLOSE' | 'APPROVE_ALARM',
    reasonOrNotes?: string
  ): Promise<Incident> => {
    const res = await fetch(`${BASE_URL}/incidents/${incidentId}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader(),
      },
      body: JSON.stringify({ action, reason_or_notes: reasonOrNotes }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ detail: 'Review action failed' }));
      throw new Error(err.detail || 'Review action failed');
    }
    return res.json();
  },

  createDemoEvent: async (payload: {
    event_category: string;
    camera_id: string;
    location: string;
    description: string;
    confidence: number;
    recommended_review_priority: string;
  }): Promise<Incident> => {
    const res = await fetch(`${BASE_URL}/incidents/demo-event`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...getAuthHeader(),
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Failed to trigger demo event');
    return res.json();
  },

  // Cameras
  getCameras: async (): Promise<Camera[]> => {
    const res = await fetch(`${BASE_URL}/cameras`, {
      headers: getAuthHeader(),
    });
    if (!res.ok) throw new Error('Failed to fetch cameras');
    return res.json();
  },

  // Audit Logs
  getAuditLogs: async (): Promise<AuditLogEntry[]> => {
    const res = await fetch(`${BASE_URL}/audit-logs?limit=100`, {
      headers: getAuthHeader(),
    });
    if (!res.ok) throw new Error('Failed to fetch audit logs');
    return res.json();
  },

  getDownloadZipUrl: (): string => {
    return '/api/download-source';
  }
};
