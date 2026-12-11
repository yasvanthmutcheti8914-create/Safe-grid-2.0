import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import { api } from '../services/api';
import { VideoRecord } from '../types';
import {
  UploadCloud,
  Film,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Shield,
  EyeOff,
  ArrowRight,
  Info
} from 'lucide-react';

export const UploadPage: React.FC = () => {
  const { cameras, refreshVideos, refreshIncidents } = useData();
  const navigate = useNavigate();

  const [file, setFile] = useState<File | null>(null);
  const [cameraId, setCameraId] = useState<string>('CAM-01');
  const [faceBlur, setFaceBlur] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const [status, setStatus] = useState<'IDLE' | 'UPLOADING' | 'PROCESSING' | 'ANALYSING' | 'COMPLETED' | 'FAILED' | 'BLOCKED'>('IDLE');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [uploadedVideo, setUploadedVideo] = useState<VideoRecord | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const validateAndSetFile = (selectedFile: File) => {
    const ext = selectedFile.name.split('.').pop()?.toLowerCase();
    if (!['mp4', 'mov', 'webm'].includes(ext || '')) {
      setErrorMessage('Invalid file type. Please upload an MP4, MOV, or WEBM CCTV clip.');
      return;
    }
    if (selectedFile.size > 100 * 1024 * 1024) {
      setErrorMessage('File size exceeds the 100MB limit.');
      return;
    }
    setErrorMessage('');
    setFile(selectedFile);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;

    try {
      setStatus('UPLOADING');
      setErrorMessage('');

      const formData = new FormData();
      formData.append('file', file);
      formData.append('camera_id', cameraId);
      const selectedCam = cameras.find(c => c.id === cameraId);
      formData.append('camera_location', selectedCam ? selectedCam.location_label : 'Main Station Concourse');
      formData.append('face_blur_requested', faceBlur ? 'true' : 'false');

      const video = await api.uploadVideo(formData);
      setUploadedVideo(video);

      // Trigger Analysis Pipeline
      setStatus('PROCESSING');
      await api.analyzeVideo(video.id);

      // Poll video analysis state
      setStatus('ANALYSING');
      const pollInterval = setInterval(async () => {
        try {
          const updated = await api.getVideo(video.id);
          if (updated.analysis_status === 'COMPLETED') {
            clearInterval(pollInterval);
            setStatus('COMPLETED');
            setUploadedVideo(updated);
            await refreshVideos();
            await refreshIncidents();
          } else if (updated.analysis_status === 'FAILED') {
            clearInterval(pollInterval);
            setStatus('FAILED');
            setErrorMessage(updated.error_message || 'Video analysis failed.');
          } else if (updated.analysis_status === 'BLOCKED') {
            clearInterval(pollInterval);
            setStatus('BLOCKED');
            setErrorMessage(updated.error_message || 'Analysis blocked by AI provider safety filters; manual review required.');
          }
        } catch (_) {}
      }, 1500);

    } catch (err: any) {
      setStatus('FAILED');
      setErrorMessage(err.message || 'Video upload failed.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#ECFDF5] flex items-center gap-2">
          Upload CCTV Footage & Run AI Behaviour Analysis
        </h1>
        <p className="text-xs text-[#9CA3AF] mt-1">
          Upload security video to inspect for observable physical distress, following, or altercation.
        </p>
      </div>

      {/* Mandatory Limitations Notice */}
      <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg p-4 text-xs text-[#ECFDF5] flex items-start gap-3">
        <Info className="w-5 h-5 text-[#34D399] flex-shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-[#34D399]">OPERATOR GUIDELINE:</span>
          <p className="mt-0.5 text-[#ECFDF5]/90 leading-relaxed">
            The AI engine only evaluates observable physical movements and does not perform facial recognition,
            judge emotions, or determine guilt. All flags require verified human review before any intervention.
          </p>
        </div>
      </div>

      {/* Upload Form */}
      <form onSubmit={handleSubmit} className="bg-[#12241C] border border-[#1F3A2E] rounded-lg p-6 space-y-5">
        {/* Drag and Drop Box */}
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${
            isDragging
              ? 'border-[#34D399] bg-[#183025]'
              : 'border-[#1F3A2E] hover:border-[#34D399]/60 bg-[#0B1712]'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".mp4,.mov,.webm"
            className="hidden"
            onChange={(e) => e.target.files && validateAndSetFile(e.target.files[0])}
          />
          <UploadCloud className="w-12 h-12 text-[#34D399] mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-[#ECFDF5]">
            {file ? file.name : 'Click to select or drag and drop CCTV video'}
          </h3>
          <p className="text-xs text-[#9CA3AF] mt-1">
            Supported formats: MP4, MOV, WEBM (Max 100MB, up to 5 minutes duration)
          </p>
          {file && (
            <div className="mt-3 inline-flex items-center gap-2 px-3 py-1 rounded bg-[#1F3A2E] text-xs text-[#34D399] font-medium">
              <Film className="w-4 h-4" /> {(file.size / (1024 * 1024)).toFixed(2)} MB Selected
            </div>
          )}
        </div>

        {/* Configuration Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Select Camera */}
          <div>
            <label className="block text-xs font-semibold text-[#9CA3AF] uppercase mb-1.5">
              Assigned Demo Camera Station
            </label>
            <select
              value={cameraId}
              onChange={(e) => setCameraId(e.target.value)}
              className="w-full bg-[#0B1712] border border-[#1F3A2E] rounded-md px-3 py-2 text-xs text-[#ECFDF5] focus:outline-none focus:border-[#34D399]"
            >
              {cameras.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id} &bull; {c.location_label}
                </option>
              ))}
            </select>
            <span className="text-[11px] text-[#6B7280] mt-1 block">
              Sample camera coordinates labelled &ldquo;demo data&rdquo;.
            </span>
          </div>

          {/* Privacy Toggle: Face Blur */}
          <div className="flex flex-col justify-center">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#ECFDF5] cursor-pointer">
              <input
                type="checkbox"
                checked={faceBlur}
                onChange={(e) => setFaceBlur(e.target.checked)}
                className="rounded border-[#1F3A2E] text-[#34D399] focus:ring-[#34D399] w-4 h-4 bg-[#0B1712]"
              />
              <span className="flex items-center gap-1.5">
                <EyeOff className="w-4 h-4 text-[#34D399]" />
                Enable Privacy Face Blurring on Evidence Clips & Thumbnails
              </span>
            </label>
            <span className="text-[11px] text-[#9CA3AF] mt-1.5 ml-6">
              Note: Uses automated visual blur; may miss some faces or extreme angles.
            </span>
          </div>
        </div>

        {/* Error Feedback */}
        {errorMessage && (
          <div className="bg-red-950/80 border border-red-800 rounded-md p-3.5 flex items-center gap-2.5 text-xs text-red-200">
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Progress Display */}
        {status !== 'IDLE' && (
          <div className="bg-[#0B1712] border border-[#1F3A2E] rounded-md p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[#ECFDF5] flex items-center gap-2">
                {status === 'UPLOADING' && <Loader2 className="w-4 h-4 text-[#34D399] animate-spin" />}
                {status === 'PROCESSING' && <Loader2 className="w-4 h-4 text-[#34D399] animate-spin" />}
                {status === 'ANALYSING' && <Loader2 className="w-4 h-4 text-[#34D399] animate-spin" />}
                {status === 'COMPLETED' && <CheckCircle2 className="w-4 h-4 text-[#34D399]" />}
                {status === 'BLOCKED' && <AlertCircle className="w-4 h-4 text-amber-400" />}
                {status === 'FAILED' && <AlertCircle className="w-4 h-4 text-red-400" />}
                
                {status === 'UPLOADING' && 'Step 1/3: Uploading footage to secure local storage...'}
                {status === 'PROCESSING' && 'Step 2/3: Normalizing video stream with FFmpeg faststart...'}
                {status === 'ANALYSING' && 'Step 3/3: Gemini inspecting video for observable physical behavior...'}
                {status === 'COMPLETED' && 'Analysis Complete! Incidents generated and ready for review.'}
                {status === 'BLOCKED' && 'Analysis Blocked by AI Provider Safety Filter (Requires Manual Review)'}
                {status === 'FAILED' && 'Analysis Pipeline Encountered an Error'}
              </span>
              <span className="text-[#34D399] font-mono">
                {status === 'UPLOADING' && '30%'}
                {status === 'PROCESSING' && '65%'}
                {status === 'ANALYSING' && '85%'}
                {status === 'COMPLETED' && '100%'}
              </span>
            </div>

            {status === 'COMPLETED' && uploadedVideo && (
              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => navigate(`/review?videoId=${uploadedVideo.id}`)}
                  className="flex items-center gap-1.5 bg-[#34D399] hover:bg-[#10B981] text-[#0B1712] font-bold px-4 py-2 rounded-md text-xs transition-colors"
                >
                  Open Video Review & Timeline <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}

        {/* Submit Button */}
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={!file || status === 'UPLOADING' || status === 'PROCESSING' || status === 'ANALYSING'}
            className="flex items-center gap-2 bg-[#34D399] hover:bg-[#10B981] text-[#0B1712] font-bold px-5 py-2.5 rounded-md text-xs transition-colors disabled:opacity-40"
          >
            <UploadCloud className="w-4 h-4" />
            Upload & Start AI Analysis
          </button>
        </div>
      </form>
    </div>
  );
};
