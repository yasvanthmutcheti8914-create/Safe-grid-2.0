import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useData } from '../context/DataContext';
import { Incident, AuditLogEntry } from '../types';
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ArrowLeft,
  FileText,
  Clock,
  Printer,
  Bell,
  Eye,
  Info
} from 'lucide-react';

export const IncidentDetailPage: React.FC = () => {
  const { incidentId } = useParams<{ incidentId: string }>();
  const navigate = useNavigate();
  const { refreshIncidents } = useData();

  const [incident, setIncident] = useState<Incident | null>(null);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionError, setActionError] = useState<string>('');

  const loadIncidentData = async () => {
    if (!incidentId) return;
    try {
      setLoading(true);
      const inc = await api.getIncident(incidentId);
      setIncident(inc);
      const logs = await api.getAuditLogs();
      setAuditLogs(logs.filter(l => l.entity_id === incidentId));
    } catch (e: any) {
      setActionError(e.message || 'Failed to load incident details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIncidentData();
  }, [incidentId]);

  const handleReviewAction = async (action: 'VERIFY' | 'DISMISS' | 'ESCALATE' | 'CLOSE' | 'APPROVE_ALARM') => {
    if (!incident) return;
    setActionError('');

    let reason: string | undefined = undefined;
    if (action === 'DISMISS') {
      const promptRes = window.prompt('Provide required justification for dismissing this incident flag:');
      if (!promptRes) return;
      reason = promptRes;
    } else if (action === 'APPROVE_ALARM') {
      if (incident.status !== 'VERIFIED') {
        setActionError('Simulated Alarm rejected: Incident must be in VERIFIED status before approving simulated alarm.');
        return;
      }
      const confirmAlarm = window.confirm(
        'Confirm dispatching SIMULATED ALARM?\n\nNOTE: SIMULATED, no real alarm or emergency service is connected.'
      );
      if (!confirmAlarm) return;
      reason = 'Operator authorized simulated drill alarm.';
    }

    try {
      const updated = await api.reviewIncident(incident.id, action, reason);
      setIncident(updated);
      await refreshIncidents();
      await loadIncidentData();
    } catch (e: any) {
      setActionError(e.message || 'Action failed');
    }
  };

  if (loading) {
    return <div className="text-center py-20 text-xs text-[#9CA3AF]">Loading incident evidence...</div>;
  }

  if (!incident) {
    return (
      <div className="text-center py-20 text-xs text-red-400">
        Incident not found. <button onClick={() => navigate('/incidents')} className="underline">Back to Queue</button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Top Navigation & Action Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <button
          onClick={() => navigate('/incidents')}
          className="flex items-center gap-1.5 text-xs text-[#9CA3AF] hover:text-[#ECFDF5] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Incident Queue
        </button>

        <div className="flex items-center gap-2">
          {/* Printable Report Export */}
          <a
            href={`/api/incidents/${incident.id}/report`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 bg-[#1F3A2E] hover:bg-[#2D5543] text-[#34D399] px-3 py-1.5 rounded-md text-xs font-semibold border border-[#34D399]/40 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" /> Export Incident Report
          </a>
        </div>
      </div>

      {/* Mandatory Limitations Notice */}
      <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg p-3.5 text-xs text-[#ECFDF5] flex items-start gap-3">
        <Info className="w-4 h-4 text-[#34D399] flex-shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-[#34D399]">MANDATORY HUMAN REVIEW:</span>
          <span className="text-[#ECFDF5]/90 ml-1">
            AI-generated observation, may be wrong. Requires human review. Gemini never determines guilt,
            never executes hardware commands, and never makes emergency decisions.
          </span>
        </div>
      </div>

      {/* Error Alert if any */}
      {actionError && (
        <div className="bg-red-950/90 border border-red-800 rounded-lg p-3 text-xs text-red-200">
          <strong>Action Blocked:</strong> {actionError}
        </div>
      )}

      {/* Alarm State Banner */}
      {incident.alarm_approved && (
        <div className="bg-[#450A0A] border border-[#991B1B] rounded-lg p-4 text-[#FCA5A5] flex items-center gap-3">
          <ShieldAlert className="w-6 h-6 text-red-400 flex-shrink-0" />
          <div className="text-xs">
            <span className="font-bold text-sm block">SIMULATED ALARM APPROVED</span>
            <span>Authorized by {incident.alarm_approved_by} at {incident.alarm_approved_at}.</span>
            <span className="block mt-0.5 text-red-300 font-semibold">
              SIMULATED, no real alarm or emergency service is connected.
            </span>
          </div>
        </div>
      )}

      {/* Main Grid: Evidence Clip & Metadata */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Media & Detailed Notes */}
        <div className="lg:col-span-2 space-y-5">
          {/* Evidence Clip Player */}
          <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg overflow-hidden">
            <div className="p-3 bg-[#0E1E17] border-b border-[#1F3A2E] flex items-center justify-between">
              <span className="text-xs font-bold text-[#34D399] uppercase tracking-wider flex items-center gap-2">
                <Eye className="w-4 h-4" /> Evidence Clip ({incident.start_seconds.toFixed(1)}s - {incident.end_seconds.toFixed(1)}s)
              </span>
              {incident.face_blur_applied && (
                <span className="text-[10px] bg-[#1F3A2E] text-[#34D399] px-2 py-0.5 rounded">
                  Privacy Face Blur Active
                </span>
              )}
            </div>

            <div className="aspect-video bg-black flex items-center justify-center">
              {incident.evidence_clip_path ? (
                <video
                  src={incident.evidence_clip_path}
                  controls
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="text-center text-xs text-[#9CA3AF] p-8">
                  Evidence clip not available for synthetic drill events. Review observable notes below.
                </div>
              )}
            </div>

            {/* Thumbnail Keyframes Gallery */}
            {incident.thumbnail_paths && incident.thumbnail_paths.length > 0 && (
              <div className="p-4 bg-[#0E1E17] border-t border-[#1F3A2E] space-y-2">
                <span className="text-[11px] font-bold text-[#9CA3AF] uppercase">
                  OpenCV Extracted Keyframes
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {incident.thumbnail_paths.map((thumbUrl, idx) => (
                    <img
                      key={idx}
                      src={thumbUrl}
                      alt={`Thumbnail ${idx + 1}`}
                      className="rounded border border-[#1F3A2E] object-cover h-20 w-full"
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* AI Observable Description */}
          <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg p-5 space-y-3">
            <h3 className="text-xs font-bold text-[#34D399] uppercase tracking-wider">
              Objective Observable Behavior Description
            </h3>
            <p className="text-xs text-[#ECFDF5] leading-relaxed bg-[#0B1712] p-3.5 rounded border border-[#1F3A2E]">
              {incident.description}
            </p>

            <h3 className="text-xs font-bold text-amber-400 uppercase tracking-wider pt-2">
              Uncertainty Notes & Limitations
            </h3>
            <p className="text-xs text-[#D1D5DB] leading-relaxed bg-[#0B1712] p-3.5 rounded border border-[#1F3A2E]">
              {incident.uncertainty_notes}
            </p>

            {incident.visible_distress_cues.length > 0 && (
              <div className="pt-2">
                <span className="text-[11px] font-bold text-[#9CA3AF] uppercase block mb-1.5">
                  Observed Physical Distress Indicators:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {incident.visible_distress_cues.map((cue, idx) => (
                    <span key={idx} className="bg-[#1F3A2E] text-[#34D399] px-2.5 py-1 rounded text-xs">
                      {cue}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Col: Metadata, Review Actions & Audit Trail */}
        <div className="space-y-5">
          {/* Metadata Card */}
          <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[#1F3A2E] pb-3">
              <span className="font-bold text-[#34D399] uppercase">Status</span>
              <span className={`px-2.5 py-1 rounded text-[11px] font-bold uppercase ${
                incident.status === 'VERIFIED'
                  ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                  : incident.status === 'DISMISSED'
                  ? 'bg-gray-800 text-gray-300'
                  : 'bg-amber-950 text-amber-300 border border-amber-800'
              }`}>
                {incident.status}
              </span>
            </div>

            <div className="space-y-2 text-[#9CA3AF]">
              <div>
                <span className="uppercase text-[10px] font-bold block text-[#6B7280]">Source</span>
                <span className="font-semibold text-[#ECFDF5]">{incident.source}</span>
              </div>
              <div>
                <span className="uppercase text-[10px] font-bold block text-[#6B7280]">Category</span>
                <span className="font-semibold text-[#ECFDF5]">{incident.event_category}</span>
              </div>
              <div>
                <span className="uppercase text-[10px] font-bold block text-[#6B7280]">Camera Location</span>
                <span className="font-semibold text-[#ECFDF5]">{incident.camera_id} &bull; {incident.registered_camera_location}</span>
              </div>
              <div>
                <span className="uppercase text-[10px] font-bold block text-[#6B7280]">Confidence (Visual Clarity)</span>
                <span className="font-semibold text-[#34D399]">{Math.round(incident.confidence * 100)}%</span>
              </div>
              {incident.dismiss_reason && (
                <div className="bg-gray-900 p-2 rounded text-gray-300">
                  <span className="uppercase text-[10px] font-bold block text-gray-500">Dismissal Reason</span>
                  {incident.dismiss_reason}
                </div>
              )}
            </div>
          </div>

          {/* Operator Action Panel */}
          <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg p-5 space-y-3">
            <h4 className="text-xs font-bold text-[#34D399] uppercase tracking-wider">
              Operator Review Controls
            </h4>

            <div className="space-y-2">
              <button
                onClick={() => handleReviewAction('VERIFY')}
                className="w-full flex items-center justify-center gap-2 bg-[#34D399] hover:bg-[#10B981] text-[#0B1712] font-bold py-2 px-3 rounded text-xs transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" /> Mark as Verified Incident
              </button>

              <button
                onClick={() => handleReviewAction('DISMISS')}
                className="w-full flex items-center justify-center gap-2 bg-[#0B1712] hover:bg-red-950 text-red-300 border border-red-800/40 py-2 px-3 rounded text-xs transition-colors"
              >
                <XCircle className="w-4 h-4" /> Dismiss Flag with Justification
              </button>

              <button
                onClick={() => handleReviewAction('ESCALATE')}
                className="w-full flex items-center justify-center gap-2 bg-[#1F3A2E] hover:bg-[#2D5543] text-amber-300 py-2 px-3 rounded text-xs transition-colors"
              >
                <AlertTriangle className="w-4 h-4" /> Escalate for Senior Review
              </button>
            </div>

            {/* Simulated Alarm Trigger (Strictly locked to Verified incidents only!) */}
            <div className="pt-3 border-t border-[#1F3A2E] space-y-1.5">
              <span className="text-[10px] font-bold text-[#6B7280] uppercase block">
                Safety Simulation Action:
              </span>
              <button
                onClick={() => handleReviewAction('APPROVE_ALARM')}
                disabled={incident.status !== 'VERIFIED' || incident.alarm_approved}
                className="w-full flex items-center justify-center gap-2 bg-red-900/80 hover:bg-red-800 text-white font-bold py-2.5 px-3 rounded text-xs transition-colors disabled:opacity-40 disabled:cursor-not-allowed shadow-sm"
              >
                <Bell className="w-4 h-4" />
                {incident.alarm_approved ? 'Simulated Alarm Already Dispatched' : 'Approve Simulated Alarm'}
              </button>
              <span className="text-[10px] text-[#9CA3AF] block leading-tight">
                {incident.status !== 'VERIFIED'
                  ? '🔒 Requires incident to be VERIFIED first before simulated alarm can be approved.'
                  : 'SIMULATED, no real alarm or emergency service is connected.'}
              </span>
            </div>
          </div>

          {/* Audit History Card */}
          <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg p-5 space-y-3">
            <h4 className="text-xs font-bold text-[#34D399] uppercase tracking-wider flex items-center gap-2">
              <Clock className="w-4 h-4" /> Incident Audit History
            </h4>
            <div className="space-y-2 text-xs">
              {auditLogs.length === 0 ? (
                <div className="text-[#6B7280] text-[11px]">No audit logs recorded for this entity yet.</div>
              ) : (
                auditLogs.map((log) => (
                  <div key={log.id} className="bg-[#0B1712] p-2.5 rounded border border-[#1F3A2E] text-[11px] space-y-1">
                    <div className="flex justify-between text-[#34D399] font-semibold">
                      <span>{log.action}</span>
                      <span className="text-[#6B7280]">{new Date(log.created_at).toLocaleTimeString()}</span>
                    </div>
                    <div className="text-[#9CA3AF]">
                      Actor: {log.user_id} ({log.user_role}) &bull; Outcome: {log.outcome}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
