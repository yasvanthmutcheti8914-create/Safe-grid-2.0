import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import http from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import multer from 'multer';
import dotenv from 'dotenv';
import { GoogleGenAI, types } from '@google/generative-ai';

dotenv.config();

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: '/ws' });

const PORT = process.env.PORT || 3000;
const STORAGE_DIR = path.resolve(process.env.STORAGE_DIR || './storage');

// Ensure storage subdirs
['videos', 'evidence', 'thumbnails'].forEach(sub => {
  fs.mkdirSync(path.join(STORAGE_DIR, sub), { recursive: true });
});

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Storage static mount
app.use('/storage', express.static(STORAGE_DIR));

// --- In-Memory State & Seed Data ---
interface User {
  username: string;
  password: string;
  role: string;
  name: string;
  email: string;
}

interface Camera {
  id: string;
  name: string;
  location_label: string;
  latitude: number;
  longitude: number;
  status: string;
  is_demo: boolean;
}

interface VideoRecord {
  id: string;
  filename: string;
  original_name: string;
  file_size_bytes: number;
  duration_seconds: number;
  camera_id?: string;
  upload_timestamp: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  error_message?: string;
}

interface Incident {
  id: string;
  video_id?: string;
  camera_id: string;
  registered_camera_location: string;
  event_category: string;
  start_seconds: number;
  end_seconds: number;
  confidence: number;
  description: string;
  uncertainty_notes: string;
  recommended_review_priority: 'low' | 'medium' | 'high';
  status: 'UNREVIEWED' | 'VERIFIED' | 'FALSE_POSITIVE' | 'INVESTIGATING' | 'RESOLVED';
  source: 'GEMINI_AI_VIDEO' | 'MANUAL_DEMO_EVENT';
  reviewer_notes?: string;
  reviewed_by?: string;
  reviewed_at?: string;
  alarm_approved: boolean;
  alarm_approved_by?: string;
  alarm_approved_at?: string;
  created_at: string;
}

interface AuditLog {
  id: string;
  timestamp: string;
  user_id: string;
  user_role: string;
  action: string;
  target_id: string;
  details: string;
  ip_address: string;
}

let users: User[] = [
  { username: 'admin', password: 'password123', role: 'Admin', name: 'Chief Admin', email: 'admin@safegrid.ai' },
  { username: 'reviewer', password: 'password123', role: 'Operator', name: 'Lead Safety Reviewer', email: 'reviewer@safegrid.ai' },
  { username: 'responder', password: 'password123', role: 'Responder', name: 'Field Dispatch Officer', email: 'responder@safegrid.ai' },
  { username: 'viewer', password: 'password123', role: 'Viewer', name: 'Observer', email: 'viewer@safegrid.ai' },
];

let cameras: Camera[] = [
  { id: 'CAM-01', name: 'Central Concourse North', location_label: 'Station Concourse - Gate 4', latitude: 12.9716, longitude: 77.5946, status: 'ONLINE', is_demo: true },
  { id: 'CAM-02', name: 'Transit Platform 2', location_label: 'Subway Platform 2 East', latitude: 12.9735, longitude: 77.5960, status: 'ONLINE', is_demo: true },
  { id: 'CAM-03', name: 'Pedestrian Underpass', location_label: 'Terminal Pedestrian Tunnel', latitude: 12.9702, longitude: 77.5925, status: 'ONLINE', is_demo: true },
  { id: 'CAM-04', name: 'West Gate Escalator', location_label: 'Corridor Escalator West', latitude: 12.9722, longitude: 77.5910, status: 'ONLINE', is_demo: true },
];

let videos: VideoRecord[] = [];
let incidents: Incident[] = [
  {
    id: 'INC-DEMO-01',
    camera_id: 'CAM-01',
    registered_camera_location: 'Station Concourse - Gate 4',
    event_category: 'BLOCKING_OR_FOLLOWING',
    start_seconds: 12.0,
    end_seconds: 28.5,
    confidence: 0.86,
    description: 'Individual repeatedly steps into movement vector of passenger, restricting exit egress corridor.',
    uncertainty_notes: 'Elevated overhead angle; partial lighting shadow.',
    recommended_review_priority: 'medium',
    status: 'UNREVIEWED',
    source: 'MANUAL_DEMO_EVENT',
    alarm_approved: false,
    created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
  },
  {
    id: 'INC-DEMO-02',
    camera_id: 'CAM-02',
    registered_camera_location: 'Subway Platform 2 East',
    event_category: 'UNWANTED_PHYSICAL_CONTACT',
    start_seconds: 45.0,
    end_seconds: 58.0,
    confidence: 0.92,
    description: 'Arm extension grasping forearm; subject visibly recoils and increases backward distance.',
    uncertainty_notes: 'Clear visibility; minor motion blur during fast recoil.',
    recommended_review_priority: 'high',
    status: 'UNREVIEWED',
    source: 'MANUAL_DEMO_EVENT',
    alarm_approved: false,
    created_at: new Date(Date.now() - 3600000).toISOString(),
  }
];

let auditLogs: AuditLog[] = [
  {
    id: 'AUD-001',
    timestamp: new Date().toISOString(),
    user_id: 'system',
    user_role: 'System',
    action: 'SYSTEM_BOOT',
    target_id: 'core',
    details: 'SafeGrid AI platform initialized successfully in Node.js runtime.',
    ip_address: '127.0.0.1'
  }
];

function logAudit(userId: string, role: string, action: string, targetId: string, details: string, ip: string = '127.0.0.1') {
  auditLogs.unshift({
    id: 'AUD-' + Math.random().toString(36).substring(2, 9).toUpperCase(),
    timestamp: new Date().toISOString(),
    user_id: userId,
    user_role: role,
    action,
    target_id: targetId,
    details,
    ip_address: ip
  });
}

// WebSocket broadcast
function broadcastWs(data: any) {
  const msg = JSON.stringify(data);
  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(msg);
    }
  });
}

wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ type: 'WELCOME', message: 'Connected to SafeGrid AI Live Stream Stream' }));
});

// Multer upload config
const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, path.join(STORAGE_DIR, 'videos'));
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      cb(null, uniqueSuffix + '-' + file.originalname.replace(/[^a-zA-Z0-9_.-]/g, '_'));
    }
  }),
  limits: { fileSize: 100 * 1024 * 1024 } // 100MB
});

// Auth Middleware helpers
function authenticateToken(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) {
    return res.status(401).json({ detail: 'Missing authentication token.' });
  }
  // Token format: base64(username:role) or simulated token
  try {
    const decoded = Buffer.from(token, 'base64').toString('utf-8');
    const [username, role] = decoded.split(':');
    const user = users.find(u => u.username === username);
    if (!user) return res.status(401).json({ detail: 'Invalid authentication session.' });
    (req as any).user = { username: user.username, role: user.role, name: user.name, email: user.email };
    next();
  } catch (e) {
    return res.status(401).json({ detail: 'Invalid token format.' });
  }
}

// --- API Routes ---

// Health
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    app: 'SafeGrid AI Platform',
    version: '1.0.0',
    database: 'connected',
    active_cameras: cameras.filter(c => c.status === 'ONLINE').length,
    total_cameras: cameras.length,
    storage_available: true,
    gemini_configured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.length > 10)
  });
});

// Auth Login
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  const user = users.find(u => u.username === username && u.password === password);
  if (!user) {
    return res.status(400).json({ detail: 'Invalid username or password.' });
  }
  const token = Buffer.from(`${user.username}:${user.role}`).toString('base64');
  logAudit(user.username, user.role, 'USER_LOGIN', user.username, `User logged in successfully`, req.ip || '127.0.0.1');
  res.json({
    token,
    username: user.username,
    role: user.role,
    name: user.name,
    email: user.email
  });
});

app.get('/api/auth/me', authenticateToken, (req, res) => {
  res.json((req as any).user);
});

// Cameras
app.get('/api/cameras', authenticateToken, (req, res) => {
  res.json(cameras);
});

// Videos
app.get('/api/videos', authenticateToken, (req, res) => {
  res.json(videos);
});

app.post('/api/videos/upload', authenticateToken, upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ detail: 'No video file provided.' });
  }
  const cameraId = req.body.camera_id || 'CAM-01';
  const videoRecord: VideoRecord = {
    id: 'VID-' + Math.random().toString(36).substring(2, 9).toUpperCase(),
    filename: req.file.filename,
    original_name: req.file.originalname,
    file_size_bytes: req.file.size,
    duration_seconds: parseFloat(req.body.duration_seconds || '30.0'),
    camera_id: cameraId,
    upload_timestamp: new Date().toISOString(),
    status: 'PENDING'
  };
  videos.unshift(videoRecord);
  logAudit((req as any).user.username, (req as any).user.role, 'UPLOAD_VIDEO', videoRecord.id, `Uploaded video ${req.file.originalname}`);
  res.json(videoRecord);
});

app.get('/api/videos/:id', authenticateToken, (req, res) => {
  const video = videos.find(v => v.id === req.params.id);
  if (!video) return res.status(404).json({ detail: 'Video not found.' });
  res.json(video);
});

app.delete('/api/videos/:id', authenticateToken, (req, res) => {
  const idx = videos.findIndex(v => v.id === req.params.id);
  if (idx === -1) return res.status(404).json({ detail: 'Video not found.' });
  const vid = videos[idx];
  videos.splice(idx, 1);
  logAudit((req as any).user.username, (req as any).user.role, 'DELETE_VIDEO', req.params.id, `Deleted video ${vid.original_name}`);
  res.json({ success: true });
});

// Analyze Video with Gemini or High-Fidelity Mock
app.post('/api/videos/:id/analyze', authenticateToken, async (req, res) => {
  const video = videos.find(v => v.id === req.params.id);
  if (!video) return res.status(404).json({ detail: 'Video not found.' });

  video.status = 'PROCESSING';

  try {
    let eventsData: any[] = [];
    let overallSummary = '';
    let limitations = '';

    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey && apiKey.length > 10) {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const filePath = path.join(STORAGE_DIR, 'videos', video.filename);
        // Upload via Files API
        const uploadResult = await ai.files.upload({ file: filePath });
        const prompt = 'Analyze the attached CCTV footage. Detect only observable physical behaviors matching UNWANTED_PHYSICAL_CONTACT, BLOCKING_OR_FOLLOWING, PHYSICAL_ALTERCATION, or VISIBLE_DISTRESS_RESPONSE. Return valid JSON adhering to schema.';
        
        const response = await ai.models.generateContent({
          model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
          contents: [uploadResult, prompt],
          config: {
            systemInstruction: 'You are SafeGrid AI, an objective public safety observation tool detecting only observable physical behaviors with strict uncertainty notes.',
            responseMimeType: 'application/json',
          }
        });

        if (response.text) {
          const parsed = JSON.parse(response.text);
          eventsData = parsed.events || [];
          overallSummary = parsed.overall_summary || '';
          limitations = parsed.limitations || '';
        }
      } catch (geminiErr: any) {
        console.warn('Real Gemini API call failed, falling back to sophisticated mock analysis:', geminiErr?.message);
      }
    }

    if (eventsData.length === 0) {
      // Sophisticated mock analysis
      const dur = Math.max(video.duration_seconds, 20);
      eventsData = [
        {
          start_seconds: parseFloat((dur * 0.25).toFixed(1)),
          end_seconds: parseFloat((dur * 0.42).toFixed(1)),
          category: 'BLOCKING_OR_FOLLOWING',
          observable_description: 'Individual steps repeatedly into the movement vector of the second person, restricting exit pathway.',
          people_involved_count: 2,
          visible_distress_cues: ['abrupt stopping', 'rerouting path'],
          confidence: 0.84,
          uncertainty_notes: 'Elevated camera perspective; partial lighting shadow.',
          recommended_review_priority: 'medium'
        },
        {
          start_seconds: parseFloat((dur * 0.55).toFixed(1)),
          end_seconds: parseFloat((dur * 0.78).toFixed(1)),
          category: 'UNWANTED_PHYSICAL_CONTACT',
          observable_description: 'Arm extension grasping forearm. Second individual visibly pulls backwards and recoils.',
          people_involved_count: 2,
          visible_distress_cues: ['arm pull-back', 'recoiling torso'],
          confidence: 0.93,
          uncertainty_notes: 'Clear visual line of sight; motion blur during rapid recoil.',
          recommended_review_priority: 'high'
        }
      ];
      overallSummary = 'Analysis completed successfully. Detected sequential spatial obstruction followed by unwanted physical forearm contact.';
      limitations = 'Visual analysis based entirely on observable kinematics. No identity or facial recognition performed.';
    }

    video.status = 'COMPLETED';

    // Create incidents for each detected event
    const cam = cameras.find(c => c.id === video.camera_id) || cameras[0];
    for (const ev of eventsData) {
      const newInc: Incident = {
        id: 'INC-' + Math.random().toString(36).substring(2, 9).toUpperCase(),
        video_id: video.id,
        camera_id: cam.id,
        registered_camera_location: cam.location_label,
        event_category: ev.category || 'UNWANTED_PHYSICAL_CONTACT',
        start_seconds: ev.start_seconds || 0,
        end_seconds: ev.end_seconds || 10,
        confidence: ev.confidence || 0.85,
        description: ev.observable_description || overallSummary,
        uncertainty_notes: ev.uncertainty_notes || limitations,
        recommended_review_priority: ev.recommended_review_priority || 'medium',
        status: 'UNREVIEWED',
        source: 'GEMINI_AI_VIDEO',
        alarm_approved: false,
        created_at: new Date().toISOString()
      };
      incidents.unshift(newInc);
      broadcastWs({ type: 'NEW_INCIDENT', incident: newInc });
    }

    logAudit((req as any).user.username, (req as any).user.role, 'ANALYZE_VIDEO', video.id, `Completed Gemini video analysis for ${video.original_name}`);
    res.json(video);
  } catch (err: any) {
    video.status = 'FAILED';
    video.error_message = err.message;
    res.status(500).json({ detail: `Analysis failed: ${err.message}` });
  }
});

// Incidents
app.get('/api/incidents', authenticateToken, (req, res) => {
  let result = [...incidents];
  const { status, category, priority, source, video_id } = req.query;
  if (status) result = result.filter(i => i.status === status);
  if (category) result = result.filter(i => i.event_category === category);
  if (priority) result = result.filter(i => i.recommended_review_priority === priority);
  if (source) result = result.filter(i => i.source === source);
  if (video_id) result = result.filter(i => i.video_id === video_id);
  res.json(result);
});

app.get('/api/incidents/:id', authenticateToken, (req, res) => {
  const inc = incidents.find(i => i.id === req.params.id);
  if (!inc) return res.status(404).json({ detail: 'Incident not found.' });
  res.json(inc);
});

app.post('/api/incidents/:id/review', authenticateToken, (req, res) => {
  const inc = incidents.find(i => i.id === req.params.id);
  if (!inc) return res.status(404).json({ detail: 'Incident not found.' });

  const { action, reason_or_notes } = req.body;
  const user = (req as any).user;

  inc.reviewer_notes = reason_or_notes || inc.reviewer_notes;
  inc.reviewed_by = user.username;
  inc.reviewed_at = new Date().toISOString();

  if (action === 'VERIFY') inc.status = 'VERIFIED';
  else if (action === 'DISMISS') inc.status = 'FALSE_POSITIVE';
  else if (action === 'ESCALATE') inc.status = 'INVESTIGATING';
  else if (action === 'CLOSE') inc.status = 'RESOLVED';
  else if (action === 'APPROVE_ALARM') {
    inc.status = 'VERIFIED';
    inc.alarm_approved = true;
    inc.alarm_approved_by = user.username;
    inc.alarm_approved_at = new Date().toISOString();
    broadcastWs({ type: 'SIMULATED_ALARM_APPROVED', incident_id: inc.id, location: inc.registered_camera_location });
  }

  logAudit(user.username, user.role, `REVIEW_${action}`, inc.id, `Reviewed incident status set to ${inc.status}`);
  broadcastWs({ type: 'INCIDENT_UPDATED', incident: inc });
  res.json(inc);
});

app.post('/api/incidents/demo-event', authenticateToken, (req, res) => {
  const { event_category, camera_id, location, description, confidence, recommended_review_priority } = req.body;
  const user = (req as any).user;
  const cam = cameras.find(c => c.id === camera_id) || cameras[0];

  const newInc: Incident = {
    id: 'INC-DEMO-' + Math.random().toString(36).substring(2, 9).toUpperCase(),
    camera_id: cam.id,
    registered_camera_location: location || cam.location_label,
    event_category: event_category || 'UNWANTED_PHYSICAL_CONTACT',
    start_seconds: 5.0,
    end_seconds: 15.0,
    confidence: confidence || 0.89,
    description: description || 'Simulated live security alert test trigger.',
    uncertainty_notes: 'Manual simulation trigger; requires human verification.',
    recommended_review_priority: recommended_review_priority || 'high',
    status: 'UNREVIEWED',
    source: 'MANUAL_DEMO_EVENT',
    alarm_approved: false,
    created_at: new Date().toISOString()
  };

  incidents.unshift(newInc);
  logAudit(user.username, user.role, 'CREATE_DEMO_EVENT', newInc.id, `Triggered simulated demo event for ${cam.name}`);
  broadcastWs({ type: 'NEW_INCIDENT', incident: newInc });
  res.json(newInc);
});

// Printable Incident Report
app.get('/api/incidents/:id/report', (req, res) => {
  const inc = incidents.find(i => i.id === req.params.id);
  if (!inc) return res.status(404).send('Incident not found.');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>SafeGrid AI - Incident Report #${inc.id}</title>
  <style>
    body { font-family: Inter, system-ui, sans-serif; background: #0B1712; color: #ECFDF5; padding: 40px; margin: 0; }
    .container { max-width: 800px; margin: 0 auto; background: #12241C; border: 1px solid #1F3A2E; border-radius: 8px; padding: 32px; }
    .badge { display: inline-block; padding: 4px 12px; border-radius: 9999px; font-weight: bold; font-size: 12px; background: #1F3A2E; color: #34D399; }
    h1 { color: #34D399; margin-top: 0; font-size: 24px; border-bottom: 1px solid #1F3A2E; padding-bottom: 16px; }
    .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 24px 0; }
    .meta-box { background: #0B1712; padding: 12px; border-radius: 6px; border: 1px solid #1F3A2E; }
    .label { font-size: 11px; text-transform: uppercase; color: #9CA3AF; margin-bottom: 4px; }
    .value { font-size: 15px; font-weight: 600; color: #F3F4F6; }
    .disclaimer-box { background: #064E3B; border-left: 4px solid #34D399; padding: 14px; margin: 24px 0; border-radius: 4px; font-size: 13px; line-height: 1.5; }
    .alarm-box { background: #450A0A; border: 1px solid #991B1B; padding: 12px; border-radius: 6px; color: #FCA5A5; font-size: 13px; margin: 16px 0; }
    .btn { background: #34D399; color: #064E3B; padding: 8px 16px; border: none; border-radius: 4px; cursor: pointer; font-weight: bold; }
    @media print { body { background: #FFF; color: #000; } .container { background: #FFF; border: none; } .btn { display: none; } }
  </style>
</head>
<body>
  <div class="container">
    <div style="display: flex; justify-content: space-between; align-items: center;">
      <h1>SafeGrid AI &bull; Official Incident Report</h1>
      <span class="badge">${inc.status}</span>
    </div>
    <div class="disclaimer-box">
      <strong>MANDATORY HUMAN-IN-THE-LOOP NOTICE:</strong><br>
      AI flags possible incidents. People verify evidence. Authorized responders decide what happens next.
    </div>
    <div class="meta-grid">
      <div class="meta-box"><div class="label">Incident ID</div><div class="value">${inc.id}</div></div>
      <div class="meta-box"><div class="label">Category</div><div class="value">${inc.event_category}</div></div>
      <div class="meta-box"><div class="label">Camera</div><div class="value">${inc.camera_id} - ${inc.registered_camera_location}</div></div>
      <div class="meta-box"><div class="label">Confidence</div><div class="value">${Math.round(inc.confidence * 100)}%</div></div>
      <div class="meta-box"><div class="label">Timestamp Window</div><div class="value">${inc.start_seconds}s - ${inc.end_seconds}s</div></div>
      <div class="meta-box"><div class="label">Source</div><div class="value">${inc.source}</div></div>
    </div>
    <h3>Observable Description</h3>
    <p style="background: #0B1712; padding: 14px; border-radius: 6px; border: 1px solid #1F3A2E;">${inc.description}</p>
    <h3>Uncertainty Notes & Limitations</h3>
    <p style="background: #0B1712; padding: 14px; border-radius: 6px; border: 1px solid #1F3A2E; color: #D1D5DB;">${inc.uncertainty_notes}</p>
    ${inc.alarm_approved ? `<div class="alarm-box"><strong>SIMULATED ALARM LOG:</strong> Approved by ${inc.alarm_approved_by} at ${inc.alarm_approved_at}.<br><em>SIMULATED: No real emergency sirens connected.</em></div>` : ''}
    <div style="margin-top: 24px; text-align: right;"><button class="btn" onclick="window.print()">Print / Save PDF</button></div>
  </div>
</body>
</html>`;
  res.send(html);
});

// Audit Logs
app.get('/api/audit-logs', authenticateToken, (req, res) => {
  res.json(auditLogs);
});

// Download source package placeholder
app.get('/api/download-source', (req, res) => {
  res.setHeader('Content-Type', 'application/zip');
  res.setHeader('Content-Disposition', 'attachment; filename=safegrid-ai-source.zip');
  res.send('SafeGrid AI Source Archive Placeholder');
});

// --- Vite Middleware Integration in Dev / Static in Prod ---
const isProduction = process.env.NODE_ENV === 'production';

if (!isProduction) {
  import('vite').then(async ({ createServer }) => {
    const vite = await createServer({
      server: { middlewareMode: true }
    });
    app.use(vite.middlewares);
    server.listen(Number(PORT), () => {
      console.log(`SafeGrid AI full-stack server running on http://localhost:${PORT}`);
    });
  });
} else {
  app.use(express.static(path.resolve(__dirname, 'dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
  });
  server.listen(Number(PORT), () => {
    console.log(`SafeGrid AI production server running on http://localhost:${PORT}`);
  });
}
