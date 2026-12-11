import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  UploadCloud,
  Film,
  AlertTriangle,
  MapPin,
  FileText,
  Activity,
  Download,
  LogOut,
  Shield,
  Radio
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';

interface SidebarProps {
  onCloseMobile?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ onCloseMobile }) => {
  const { user, logout } = useAuth();
  const { wsConnected } = useData();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItemClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center px-3 py-2 text-xs font-medium rounded-md transition-colors duration-150 ${
      isActive
        ? 'bg-[#1F3A2E] text-[#34D399] font-semibold border-l-2 border-[#34D399]'
        : 'text-[#ECFDF5]/80 hover:text-[#ECFDF5] hover:bg-[#183025]'
    }`;

  return (
    <aside className="w-60 bg-[#12241C] text-[#ECFDF5] flex flex-col h-full border-r border-[#1F3A2E] select-none flex-shrink-0">
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center border-b border-[#1F3A2E] bg-[#0E1E17]">
        <div className="w-8 h-8 rounded-md bg-[#1F3A2E] border border-[#34D399]/40 flex items-center justify-center mr-2.5 shadow-sm flex-shrink-0">
          <Shield className="w-4 h-4 text-[#34D399]" />
        </div>
        <div>
          <h1 className="text-sm font-bold tracking-tight text-[#ECFDF5] flex items-center gap-1.5">
            SafeGrid AI
          </h1>
          <span className="text-[10px] font-semibold text-[#34D399] tracking-wider uppercase block">
            PUBLIC SAFETY OBSERVATION
          </span>
        </div>
      </div>

      {/* Navigation Groups */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {/* CONTROL ROOM */}
        <div>
          <span className="px-3 text-[10px] font-bold text-[#34D399]/70 uppercase tracking-wider block mb-1.5">
            CONTROL ROOM
          </span>
          <nav className="space-y-1">
            <NavLink to="/dashboard" onClick={onCloseMobile} className={navItemClass}>
              <LayoutDashboard className="w-4 h-4 mr-2.5 text-[#34D399]" />
              Dashboard Overview
            </NavLink>
            <NavLink to="/upload" onClick={onCloseMobile} className={navItemClass}>
              <UploadCloud className="w-4 h-4 mr-2.5 text-[#34D399]" />
              Upload & Analyse
            </NavLink>
            <NavLink to="/review" onClick={onCloseMobile} className={navItemClass}>
              <Film className="w-4 h-4 mr-2.5 text-[#34D399]" />
              Video Review & Timeline
            </NavLink>
            <NavLink to="/incidents" onClick={onCloseMobile} className={navItemClass}>
              <AlertTriangle className="w-4 h-4 mr-2.5 text-[#34D399]" />
              Incident Queue
            </NavLink>
            <NavLink to="/map" onClick={onCloseMobile} className={navItemClass}>
              <MapPin className="w-4 h-4 mr-2.5 text-[#34D399]" />
              Camera Stations Map
            </NavLink>
          </nav>
        </div>

        {/* COMPLIANCE & LOGS */}
        <div>
          <span className="px-3 text-[10px] font-bold text-[#34D399]/70 uppercase tracking-wider block mb-1.5">
            AUDIT & GOVERNANCE
          </span>
          <nav className="space-y-1">
            <NavLink to="/audit-logs" onClick={onCloseMobile} className={navItemClass}>
              <FileText className="w-4 h-4 mr-2.5 text-[#34D399]" />
              Audit Logs
            </NavLink>
            <NavLink to="/system-health" onClick={onCloseMobile} className={navItemClass}>
              <Activity className="w-4 h-4 mr-2.5 text-[#34D399]" />
              System Health & AI
            </NavLink>
          </nav>
        </div>

        {/* DOWNLOAD CODE ZIP SHORTCUT */}
        <div className="pt-2">
          <a
            href="/api/download-source"
            download="safegrid-ai-source.zip"
            className="flex items-center px-3 py-2 text-xs font-semibold rounded-md bg-[#1F3A2E]/70 text-[#34D399] hover:bg-[#1F3A2E] hover:text-[#ECFDF5] border border-[#34D399]/30 transition-all duration-150"
          >
            <Download className="w-4 h-4 mr-2 text-[#34D399]" />
            Download Source (.zip)
          </a>
        </div>
      </div>

      {/* Operator Session Footer */}
      <div className="p-3 border-t border-[#1F3A2E] bg-[#0E1E17]">
        <div className="flex items-center justify-between mb-1 px-1">
          <div className="flex items-center space-x-2 overflow-hidden">
            <div className="w-7 h-7 rounded-full bg-[#1F3A2E] border border-[#34D399]/40 flex items-center justify-center text-xs font-semibold text-[#34D399] flex-shrink-0">
              {user?.username ? user.username[0].toUpperCase() : 'O'}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-medium text-[#ECFDF5] truncate leading-tight">
                {user?.display_name || user?.username || 'Operator'}
              </p>
              <div className="flex items-center space-x-1.5">
                <span className={`inline-block w-1.5 h-1.5 rounded-full ${wsConnected ? 'bg-[#34D399]' : 'bg-amber-500'}`} />
                <span className="text-[10px] font-semibold text-[#9CA3AF] uppercase tracking-wider">
                  Role: {user?.role || 'Operator'}
                </span>
              </div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            title="Sign out"
            className="text-[#9CA3AF] hover:text-[#ECFDF5] p-1 rounded hover:bg-[#1F3A2E] transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
};
