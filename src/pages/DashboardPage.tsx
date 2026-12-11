import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import {
  Film,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowRight,
  UploadCloud,
  Shield,
  Info,
  Play
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { incidents, videos, loading } = useData();
  const navigate = useNavigate();

  // Calculate real metrics strictly from database records
  const totalVideosAnalysed = videos.filter(v => v.analysis_status === 'COMPLETED').length;
  const pendingIncidents = incidents.filter(i => i.status === 'PENDING_REVIEW').length;
  const verifiedIncidents = incidents.filter(i => i.status === 'VERIFIED').length;
  const dismissedIncidents = incidents.filter(i => i.status === 'DISMISSED').length;

  const lastAnalysis = videos.length > 0 ? videos[0].created_at : null;

  return (
    <div className="space-y-6">
      {/* Top Banner & Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#ECFDF5] flex items-center gap-2">
            SafeGrid AI &bull; Control Room Dashboard
          </h1>
          <p className="text-xs text-[#9CA3AF] mt-1">
            Real-time observable behaviour detection for public transit, platforms, and municipal safety.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => navigate('/upload')}
            className="flex items-center gap-1.5 bg-[#34D399] hover:bg-[#10B981] text-[#0B1712] font-bold px-3 py-2 rounded-md text-xs transition-colors shadow-sm"
          >
            <UploadCloud className="w-4 h-4" />
            Upload New Video
          </button>
        </div>
      </div>

      {/* Mandatory Limitations & Human-in-the-Loop Card */}
      <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg p-4 text-xs text-[#ECFDF5] flex items-start gap-3">
        <Info className="w-5 h-5 text-[#34D399] flex-shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-[#34D399]">SYSTEM SAFETY PRINCIPLE:</span>
          <p className="mt-0.5 text-[#ECFDF5]/90 leading-relaxed">
            AI flags possible incidents. People verify evidence. Authorized responders decide what happens next.
            All AI detections represent uncertain observational evidence needing human review before any action.
          </p>
        </div>
      </div>

      {/* Real Statistics Metric Cards (Real counts only, no fake metrics) */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg p-4">
          <div className="flex items-center justify-between text-[#9CA3AF] mb-2">
            <span className="text-xs uppercase font-medium">Videos Analysed</span>
            <Film className="w-4 h-4 text-[#34D399]" />
          </div>
          <div className="text-2xl font-bold text-[#ECFDF5]">{totalVideosAnalysed}</div>
          <div className="text-[11px] text-[#6B7280] mt-1">Verified footage files</div>
        </div>

        <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg p-4">
          <div className="flex items-center justify-between text-[#9CA3AF] mb-2">
            <span className="text-xs uppercase font-medium">Pending Review</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-300">{pendingIncidents}</div>
          <div className="text-[11px] text-[#6B7280] mt-1">Awaiting operator review</div>
        </div>

        <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg p-4">
          <div className="flex items-center justify-between text-[#9CA3AF] mb-2">
            <span className="text-xs uppercase font-medium">Verified Events</span>
            <CheckCircle2 className="w-4 h-4 text-[#34D399]" />
          </div>
          <div className="text-2xl font-bold text-[#34D399]">{verifiedIncidents}</div>
          <div className="text-[11px] text-[#6B7280] mt-1">Confirmed by human reviewer</div>
        </div>

        <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg p-4">
          <div className="flex items-center justify-between text-[#9CA3AF] mb-2">
            <span className="text-xs uppercase font-medium">Dismissed</span>
            <XCircle className="w-4 h-4 text-[#9CA3AF]" />
          </div>
          <div className="text-2xl font-bold text-[#9CA3AF]">{dismissedIncidents}</div>
          <div className="text-[11px] text-[#6B7280] mt-1">Marked non-incident with audit</div>
        </div>

        <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg p-4 col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-[#9CA3AF] mb-2">
            <span className="text-xs uppercase font-medium">Last Analysis</span>
            <Clock className="w-4 h-4 text-[#34D399]" />
          </div>
          <div className="text-sm font-semibold text-[#ECFDF5] truncate">
            {lastAnalysis ? new Date(lastAnalysis).toLocaleTimeString() : 'None logged'}
          </div>
          <div className="text-[11px] text-[#6B7280] mt-1">
            {lastAnalysis ? new Date(lastAnalysis).toLocaleDateString() : 'Awaiting video'}
          </div>
        </div>
      </div>

      {/* Recent Incidents Needing Attention */}
      <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-bold uppercase tracking-wider text-[#34D399]">
            Recent Flagged Incidents Stream
          </h2>
          <button
            onClick={() => navigate('/incidents')}
            className="text-xs text-[#34D399] hover:underline flex items-center gap-1 font-semibold"
          >
            View All ({incidents.length}) <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {incidents.length === 0 ? (
          <div className="text-center py-10 text-xs text-[#9CA3AF]">
            <Film className="w-8 h-8 text-[#1F3A2E] mx-auto mb-2" />
            No incidents logged yet. Upload a video clip or click &ldquo;Trigger Demo Event&rdquo; to test the review workflow.
          </div>
        ) : (
          <div className="space-y-3">
            {incidents.slice(0, 5).map((inc) => (
              <div
                key={inc.id}
                onClick={() => navigate(`/incidents/${inc.id}`)}
                className="bg-[#0B1712] border border-[#1F3A2E] hover:border-[#34D399]/60 rounded-md p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 cursor-pointer transition-colors"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      inc.source === 'MANUAL_DEMO_EVENT'
                        ? 'bg-amber-950 text-amber-300 border border-amber-800'
                        : 'bg-[#1F3A2E] text-[#34D399]'
                    }`}>
                      {inc.source === 'MANUAL_DEMO_EVENT' ? 'DEMO TEST EVENT' : 'AI OBSERVATION'}
                    </span>
                    <span className="text-xs font-semibold text-[#ECFDF5]">
                      {inc.event_category.replace(/_/g, ' ')}
                    </span>
                    <span className="text-[11px] text-[#9CA3AF]">
                      &bull; {inc.camera_id} ({inc.registered_camera_location})
                    </span>
                  </div>
                  <p className="text-xs text-[#9CA3AF] line-clamp-1">
                    {inc.description}
                  </p>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-center">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                    inc.status === 'VERIFIED'
                      ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                      : inc.status === 'DISMISSED'
                      ? 'bg-gray-800 text-gray-300'
                      : 'bg-amber-950 text-amber-300 border border-amber-800'
                  }`}>
                    {inc.status.replace(/_/g, ' ')}
                  </span>
                  <span className="text-xs text-[#34D399] font-medium">
                    {Math.round(inc.confidence * 100)}% Conf
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
