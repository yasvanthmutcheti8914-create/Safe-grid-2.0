import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { api } from '../services/api';
import { VideoRecord, Incident } from '../types';
import {
  Film,
  Play,
  Pause,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Shield,
  Info,
  ChevronRight,
  ExternalLink
} from 'lucide-react';

export const VideoReviewPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { videos, refreshIncidents } = useData();

  const [selectedVideo, setSelectedVideo] = useState<VideoRecord | null>(null);
  const [videoIncidents, setVideoIncidents] = useState<Incident[]>([]);
  const [activeIncident, setActiveIncident] = useState<Incident | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);

  const videoRef = useRef<HTMLVideoElement>(null);

  // Load video by query param or default to most recent
  useEffect(() => {
    const videoId = searchParams.get('videoId');
    if (videoId) {
      const found = videos.find(v => v.id === videoId);
      if (found) setSelectedVideo(found);
    } else if (videos.length > 0 && !selectedVideo) {
      setSelectedVideo(videos[0]);
    }
  }, [searchParams, videos, selectedVideo]);

  // Fetch incidents for the selected video
  useEffect(() => {
    if (selectedVideo) {
      api.getIncidents({ video_id: selectedVideo.id })
        .then(incs => {
          setVideoIncidents(incs);
          if (incs.length > 0) setActiveIncident(incs[0]);
        })
        .catch(console.error);
    }
  }, [selectedVideo]);

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration || selectedVideo?.duration_seconds || 30);
    }
  };

  const jumpToTime = (seconds: number, incident: Incident) => {
    if (videoRef.current) {
      videoRef.current.currentTime = seconds;
      videoRef.current.play();
      setIsPlaying(true);
      setActiveIncident(incident);
    }
  };

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const handleVerify = async (incidentId: string) => {
    try {
      await api.reviewIncident(incidentId, 'VERIFY', 'Operator verified observable behaviour in timeline player.');
      await refreshIncidents();
      if (selectedVideo) {
        const updated = await api.getIncidents({ video_id: selectedVideo.id });
        setVideoIncidents(updated);
        const curr = updated.find(i => i.id === incidentId);
        if (curr) setActiveIncident(curr);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleDismiss = async (incidentId: string) => {
    const reason = window.prompt('Enter reason for dismissing this flag:');
    if (!reason) return;
    try {
      await api.reviewIncident(incidentId, 'DISMISS', reason);
      await refreshIncidents();
      if (selectedVideo) {
        const updated = await api.getIncidents({ video_id: selectedVideo.id });
        setVideoIncidents(updated);
        const curr = updated.find(i => i.id === incidentId);
        if (curr) setActiveIncident(curr);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const videoStreamSrc = selectedVideo
    ? `/storage/videos/${selectedVideo.normalized_path ? selectedVideo.normalized_path.split(/[\\/]/).pop() : selectedVideo.stored_path.split(/[\\/]/).pop()}`
    : '';

  return (
    <div className="space-y-6">
      {/* Header & Video Selector */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#ECFDF5] flex items-center gap-2">
            Video Evidence Review & Behaviour Timeline
          </h1>
          <p className="text-xs text-[#9CA3AF] mt-1">
            Review surveillance playback with synchronized Gemini behavioral detection timestamps.
          </p>
        </div>

        {/* Video selector */}
        {videos.length > 0 && (
          <select
            value={selectedVideo?.id || ''}
            onChange={(e) => {
              const v = videos.find(x => x.id === e.target.value);
              if (v) setSelectedVideo(v);
            }}
            className="bg-[#12241C] border border-[#1F3A2E] rounded-md px-3 py-1.5 text-xs text-[#ECFDF5] focus:outline-none focus:border-[#34D399]"
          >
            {videos.map(v => (
              <option key={v.id} value={v.id}>
                {v.original_filename} &bull; {v.camera_id} ({new Date(v.created_at).toLocaleTimeString()})
              </option>
            ))}
          </select>
        )}
      </div>

      {/* Mandatory Limitations Notice */}
      <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg p-3.5 text-xs text-[#ECFDF5] flex items-start gap-3">
        <Info className="w-4 h-4 text-[#34D399] flex-shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-[#34D399]">AI LIMITATION NOTICE:</span>
          <span className="text-[#ECFDF5]/90 ml-1">
            AI-generated observation, may be wrong. Requires human review. No facial identification or emotion scoring is performed.
          </span>
        </div>
      </div>

      {/* Video Player & Interactive Timeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Main Player & Timeline */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg overflow-hidden">
            {/* HTML5 Video Player */}
            <div className="relative aspect-video bg-black flex items-center justify-center">
              {selectedVideo ? (
                <video
                  ref={videoRef}
                  src={videoStreamSrc}
                  controls
                  onTimeUpdate={handleTimeUpdate}
                  onLoadedMetadata={handleLoadedMetadata}
                  onPlay={() => setIsPlaying(true)}
                  onPause={() => setIsPlaying(false)}
                  className="w-full h-full object-contain"
                />
              ) : (
                <div className="text-center text-xs text-[#9CA3AF]">
                  <Film className="w-10 h-10 mx-auto mb-2 text-[#1F3A2E]" />
                  No video selected for review.
                </div>
              )}
            </div>

            {/* Event Timeline Bar */}
            <div className="p-4 bg-[#0E1E17] border-t border-[#1F3A2E] space-y-3">
              <div className="flex items-center justify-between text-xs text-[#9CA3AF]">
                <span className="font-semibold uppercase tracking-wider text-[#34D399]">
                  Flagged Incident Timeline
                </span>
                <span className="font-mono">
                  {currentTime.toFixed(1)}s / {(duration || selectedVideo?.duration_seconds || 0).toFixed(1)}s
                </span>
              </div>

              {/* Graphical Timeline Track */}
              <div className="relative h-9 bg-[#0B1712] border border-[#1F3A2E] rounded-md overflow-hidden flex items-center px-1">
                {/* Playhead marker */}
                <div
                  className="absolute top-0 bottom-0 w-1 bg-[#ECFDF5] z-20 pointer-events-none transition-all duration-75 shadow"
                  style={{
                    left: `${Math.min(100, Math.max(0, (currentTime / (duration || 30)) * 100))}%`
                  }}
                />

                {/* Event Markers */}
                {videoIncidents.map((inc) => {
                  const total = duration || selectedVideo?.duration_seconds || 30;
                  const left = (inc.start_seconds / total) * 100;
                  const width = Math.max(4, ((inc.end_seconds - inc.start_seconds) / total) * 100);
                  const isSelected = activeIncident?.id === inc.id;

                  return (
                    <div
                      key={inc.id}
                      onClick={() => jumpToTime(inc.start_seconds, inc)}
                      title={`Jump to ${inc.event_category} (${inc.start_seconds.toFixed(1)}s)`}
                      className={`absolute h-7 rounded cursor-pointer transition-all flex items-center justify-center text-[10px] font-bold px-1.5 z-10 ${
                        isSelected
                          ? 'bg-[#34D399] text-[#0B1712] border border-white shadow-lg'
                          : 'bg-red-900/80 hover:bg-red-700 text-red-200 border border-red-500/50'
                      }`}
                      style={{ left: `${left}%`, width: `${width}%` }}
                    >
                      <span className="truncate">{inc.start_seconds.toFixed(0)}s</span>
                    </div>
                  );
                })}
              </div>

              <div className="text-[11px] text-[#6B7280]">
                Click any highlighted timestamp block to seek the playback directly to the flagged physical event.
              </div>
            </div>
          </div>
        </div>

        {/* Right Col: Active Event Inspection Panel */}
        <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg p-5 flex flex-col justify-between space-y-4">
          {activeIncident ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase font-bold text-[#34D399] tracking-wider">
                  Event Analysis #{activeIncident.id.slice(0, 8)}
                </span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                  activeIncident.status === 'VERIFIED'
                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                    : activeIncident.status === 'DISMISSED'
                    ? 'bg-gray-800 text-gray-300'
                    : 'bg-amber-950 text-amber-300 border border-amber-800'
                }`}>
                  {activeIncident.status}
                </span>
              </div>

              <div className="space-y-1">
                <div className="text-sm font-bold text-[#ECFDF5]">
                  {activeIncident.event_category.replace(/_/g, ' ')}
                </div>
                <div className="text-xs text-[#9CA3AF]">
                  Timestamp: {activeIncident.start_seconds.toFixed(1)}s - {activeIncident.end_seconds.toFixed(1)}s &bull; Confidence: {Math.round(activeIncident.confidence * 100)}%
                </div>
              </div>

              {/* Observable Description */}
              <div className="bg-[#0B1712] border border-[#1F3A2E] rounded-md p-3 text-xs space-y-1">
                <span className="font-semibold text-[#34D399] text-[11px] uppercase">Observable Movement:</span>
                <p className="text-[#ECFDF5] leading-relaxed">
                  {activeIncident.description}
                </p>
              </div>

              {/* Uncertainty Notes */}
              <div className="bg-[#0B1712] border border-[#1F3A2E] rounded-md p-3 text-xs space-y-1">
                <span className="font-semibold text-amber-400 text-[11px] uppercase">Uncertainty Notes:</span>
                <p className="text-[#D1D5DB] leading-relaxed">
                  {activeIncident.uncertainty_notes}
                </p>
              </div>

              {/* Visible Distress Indicators */}
              {activeIncident.visible_distress_cues.length > 0 && (
                <div className="text-xs space-y-1.5">
                  <span className="font-semibold text-[#9CA3AF] text-[11px] uppercase">Observed Distress Cues:</span>
                  <div className="flex flex-wrap gap-1">
                    {activeIncident.visible_distress_cues.map((cue, idx) => (
                      <span key={idx} className="bg-[#1F3A2E] text-[#34D399] px-2 py-0.5 rounded text-[11px]">
                        {cue}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="pt-2 border-t border-[#1F3A2E] space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => handleVerify(activeIncident.id)}
                    className="flex items-center justify-center gap-1.5 bg-[#34D399] hover:bg-[#10B981] text-[#0B1712] font-bold px-3 py-2 rounded text-xs transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Verify Evidence
                  </button>
                  <button
                    onClick={() => handleDismiss(activeIncident.id)}
                    className="flex items-center justify-center gap-1.5 bg-[#1F3A2E] hover:bg-red-950 text-red-300 font-semibold px-3 py-2 rounded text-xs border border-red-800/40 transition-colors"
                  >
                    <XCircle className="w-4 h-4" /> Dismiss Flag
                  </button>
                </div>
                <button
                  onClick={() => navigate(`/incidents/${activeIncident.id}`)}
                  className="w-full flex items-center justify-center gap-1.5 text-xs text-[#34D399] hover:underline font-semibold py-1"
                >
                  Open Full Incident Details &bull; Evidence Clip <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-xs text-[#9CA3AF]">
              Select an incident block from the timeline to review its visual evidence description.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
