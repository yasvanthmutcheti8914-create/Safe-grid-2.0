import React, { useState } from 'react';
import { Menu, Play, Radio, Download, ShieldCheck, UserCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { api } from '../../services/api';

interface TopbarProps {
  onOpenMobileSidebar: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onOpenMobileSidebar }) => {
  const { user, login } = useAuth();
  const { wsConnected, refreshIncidents } = useData();
  const [triggeringDemo, setTriggeringDemo] = useState(false);

  const handleTriggerDemo = async () => {
    try {
      setTriggeringDemo(true);
      await api.createDemoEvent({
        event_category: 'UNWANTED_PHYSICAL_CONTACT',
        camera_id: 'CAM-DEMO-01',
        location: 'Concourse Gate 4 North (DEMO TEST EVENT)',
        description: 'Simulated control room drill: physical restraint and visible recoil response.',
        confidence: 0.88,
        recommended_review_priority: 'high',
      });
      await refreshIncidents();
    } catch (e) {
      console.error(e);
    } finally {
      setTriggeringDemo(false);
    }
  };

  const handleRoleSwitch = async (newRole: 'Operator' | 'Admin' | 'Viewer') => {
    const creds = {
      Operator: { u: 'operator', p: 'operator123' },
      Admin: { u: 'admin', p: 'admin123' },
      Viewer: { u: 'viewer', p: 'viewer123' },
    }[newRole];
    try {
      await login(creds.u, creds.p);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <header className="h-16 bg-[#12241C] border-b border-[#1F3A2E] px-4 flex items-center justify-between sticky top-0 z-30 select-none">
      {/* Left: Mobile menu trigger & status */}
      <div className="flex items-center space-x-3">
        <button
          onClick={onOpenMobileSidebar}
          className="md:hidden text-[#9CA3AF] hover:text-[#ECFDF5] p-1.5 rounded transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3">
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-[#1F3A2E] text-[#34D399] border border-[#34D399]/40">
            <Radio className={`w-3 h-3 mr-1.5 ${wsConnected ? 'text-[#34D399] animate-pulse' : 'text-amber-400'}`} />
            {wsConnected ? 'LIVE TELEMETRY' : 'CONNECTING...'}
          </span>
          <div className="hidden md:block text-xs text-[#9CA3AF]">
            SafeGrid Observation Control Room
          </div>
        </div>
      </div>

      {/* Right: Quick Actions */}
      <div className="flex items-center space-x-3">
        {/* Trigger Demo Event Button */}
        <button
          onClick={handleTriggerDemo}
          disabled={triggeringDemo}
          className="flex items-center space-x-1.5 bg-[#1F3A2E] hover:bg-[#2D5543] text-[#34D399] border border-[#34D399]/40 px-3 py-1.5 rounded-md text-xs font-semibold transition-all disabled:opacity-50"
          title="Triggers synthetic test event clearly flagged as DEMO TEST EVENT"
        >
          <Play className="w-3.5 h-3.5 text-[#34D399]" />
          <span>{triggeringDemo ? 'Injecting Drill...' : 'Trigger Demo Event'}</span>
        </button>

        {/* Download Source ZIP */}
        <a
          href="/api/download-source"
          download="safegrid-ai-source.zip"
          className="hidden sm:flex items-center space-x-1.5 bg-[#34D399] hover:bg-[#10B981] text-[#0B1712] font-bold px-3 py-1.5 rounded-md text-xs transition-colors shadow-sm"
          title="Download complete project source code ZIP"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Download Code (.zip)</span>
        </a>

        {/* Role Switcher */}
        <div className="flex items-center space-x-2 border-l border-[#1F3A2E] pl-3">
          <label className="text-[11px] text-[#9CA3AF] hidden lg:inline">Role:</label>
          <select
            value={user?.role || 'Operator'}
            onChange={(e) => handleRoleSwitch(e.target.value as any)}
            className="text-xs bg-[#0B1712] border border-[#1F3A2E] rounded px-2 py-1 text-[#ECFDF5] font-medium focus:outline-none focus:border-[#34D399]"
          >
            <option value="Operator">Operator (Act & Review)</option>
            <option value="Admin">Admin (Full Control)</option>
            <option value="Viewer">Viewer (Read Only)</option>
          </select>
        </div>
      </div>
    </header>
  );
};
