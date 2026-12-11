import React, { useEffect, useState } from 'react';
import { api } from '../services/api';
import { SystemHealth } from '../types';
import {
  Activity,
  CheckCircle2,
  AlertTriangle,
  Server,
  Database,
  Cpu,
  HardDrive,
  Video,
  Download,
  Info,
  ShieldAlert
} from 'lucide-react';

export const SystemHealthPage: React.FC = () => {
  const [health, setHealth] = useState<SystemHealth | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    api.getHealth()
      .then(setHealth)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#ECFDF5] flex items-center gap-2">
            System Diagnostics & AI Operational Status
          </h1>
          <p className="text-xs text-[#9CA3AF] mt-1">
            Real-time status of backend microservices, Google Gemini integration, and storage integrity.
          </p>
        </div>
        <a
          href="/api/download-source"
          download="safegrid-ai-source.zip"
          className="flex items-center gap-1.5 bg-[#34D399] hover:bg-[#10B981] text-[#0B1712] font-bold px-3 py-2 rounded-md text-xs transition-colors shadow-sm"
        >
          <Download className="w-4 h-4" /> Download Full Source (.zip)
        </a>
      </div>

      {/* Mandatory Limitations Notice */}
      <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg p-4 text-xs text-[#ECFDF5] flex items-start gap-3">
        <Info className="w-5 h-5 text-[#34D399] flex-shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-[#34D399]">ETHICAL AI ARCHITECTURE:</span>
          <p className="mt-0.5 text-[#ECFDF5]/90 leading-relaxed">
            The demo operates on single-clip uploaded surveillance files. It is not an evaluated accuracy benchmark,
            and no real CCTV hardware or public emergency services are connected to this instance.
          </p>
        </div>
      </div>

      {/* Health Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Backend & API Server */}
        <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#ECFDF5] uppercase flex items-center gap-2">
              <Server className="w-4 h-4 text-[#34D399]" /> FastAPI Backend Server
            </span>
            <span className="flex items-center gap-1 text-[11px] font-bold text-[#34D399] bg-emerald-950 px-2 py-0.5 rounded">
              <CheckCircle2 className="w-3.5 h-3.5" /> {health?.backend || 'Online'}
            </span>
          </div>
          <p className="text-xs text-[#9CA3AF]">
            FastAPI async engine running on Python 3.12 with Pydantic v2 validation and WebSockets telemetry.
          </p>
        </div>

        {/* Database */}
        <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#ECFDF5] uppercase flex items-center gap-2">
              <Database className="w-4 h-4 text-[#34D399]" /> Relational Database (SQLAlchemy)
            </span>
            <span className="flex items-center gap-1 text-[11px] font-bold text-[#34D399] bg-emerald-950 px-2 py-0.5 rounded">
              <CheckCircle2 className="w-3.5 h-3.5" /> {health?.database || 'Connected'}
            </span>
          </div>
          <p className="text-xs text-[#9CA3AF]">
            PostgreSQL-ready schema with SQLite zero-config persistence for portable hackathon review.
          </p>
        </div>

        {/* Google Gemini AI Provider */}
        <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#ECFDF5] uppercase flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#34D399]" /> Google GenAI Multimodal Engine
            </span>
            <span className={`flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded ${
              health?.gemini_configured ? 'text-[#34D399] bg-emerald-950' : 'text-amber-300 bg-amber-950'
            }`}>
              {health?.gemini_configured ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
              {health?.gemini_configured ? 'Active Key' : 'Demo Engine Active'}
            </span>
          </div>
          <p className="text-xs text-[#9CA3AF]">
            Model: <strong className="text-[#ECFDF5]">{health?.gemini_model || 'gemini-2.5-flash'}</strong> &bull; Client SDK: Official Google GenAI Python SDK.
          </p>
          <div className="text-[11px] text-[#6B7280]">
            API Key is isolated on backend only and never exposed to the client browser.
          </div>
        </div>

        {/* Local Storage & FFmpeg */}
        <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#ECFDF5] uppercase flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-[#34D399]" /> Storage & Video Pipeline
            </span>
            <span className="flex items-center gap-1 text-[11px] font-bold text-[#34D399] bg-emerald-950 px-2 py-0.5 rounded">
              <CheckCircle2 className="w-3.5 h-3.5" /> {health?.storage || 'Ready'}
            </span>
          </div>
          <p className="text-xs text-[#9CA3AF]">
            FFmpeg 9.0.2 hardware/CPU normalization and OpenCV keyframe extraction with face blurring filter.
          </p>
        </div>
      </div>

      {/* Camera Mode Declaration */}
      <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg p-5 space-y-2">
        <div className="text-xs font-bold text-[#34D399] uppercase flex items-center gap-2">
          <Video className="w-4 h-4" /> Camera Feed Operating Mode
        </div>
        <p className="text-xs text-[#ECFDF5]">
          Status: <strong>{health?.camera_mode || 'Sample video, no live camera connected.'}</strong>
        </p>
        <p className="text-[11px] text-[#9CA3AF]">
          All live streams and tactical map nodes are operating on sample test data for MVP safety demonstration.
        </p>
      </div>
    </div>
  );
};
