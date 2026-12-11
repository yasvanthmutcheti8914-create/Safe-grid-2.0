import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { useData } from '../../context/DataContext';
import { AlertTriangle, Bell, X, ShieldAlert, Info } from 'lucide-react';

interface AppShellProps {
  children?: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const { activeAlarm, dismissAlarm } = useData();

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#0B1712] text-[#ECFDF5]">
      {/* Desktop Persistent Sidebar */}
      <div className="hidden md:flex flex-shrink-0">
        <Sidebar />
      </div>

      {/* Mobile Drawer Sidebar */}
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            onClick={() => setMobileSidebarOpen(false)}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />
          <div className="relative flex-1 flex flex-col max-w-xs w-full bg-[#12241C] border-r border-[#1F3A2E] z-10">
            <div className="absolute top-0 right-0 -mr-12 pt-2">
              <button
                onClick={() => setMobileSidebarOpen(false)}
                className="ml-1 flex items-center justify-center h-10 w-10 rounded-full text-white"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
            <Sidebar onCloseMobile={() => setMobileSidebarOpen(false)} />
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Topbar onOpenMobileSidebar={() => setMobileSidebarOpen(true)} />

        {/* Global Simulated Alarm Banner (Only appears when authorized operator triggers simulated alarm) */}
        {activeAlarm && (
          <div className="bg-[#450A0A] border-y border-[#991B1B] text-[#FCA5A5] px-4 py-3 flex items-center justify-between animate-pulse">
            <div className="flex items-center space-x-3">
              <ShieldAlert className="w-6 h-6 text-red-400 flex-shrink-0" />
              <div>
                <div className="font-bold text-sm tracking-wide flex items-center gap-2">
                  <span>🚨 SIMULATED ALARM DISPATCHED</span>
                  <span className="text-xs bg-red-950 px-2 py-0.5 rounded border border-red-800 text-red-200">
                    Location: {activeAlarm.location}
                  </span>
                </div>
                <div className="text-xs text-red-300 mt-0.5">
                  <strong>NOTICE:</strong> SIMULATED, no real alarm or emergency service is connected. Approved by {activeAlarm.approvedBy}.
                </div>
              </div>
            </div>
            <button
              onClick={dismissAlarm}
              className="p-1 rounded hover:bg-red-900/50 text-red-200 text-xs font-semibold flex items-center gap-1 border border-red-800 px-2.5 py-1"
            >
              <X className="w-4 h-4" /> Dismiss Alarm
            </button>
          </div>
        )}

        {/* Persistent Mandated Notice */}
        <div className="bg-[#12241C]/80 border-b border-[#1F3A2E] px-4 py-1.5 flex items-center justify-between text-xs text-[#9CA3AF]">
          <div className="flex items-center space-x-2">
            <Info className="w-3.5 h-3.5 text-[#34D399]" />
            <span>
              <strong>Ethical Notice:</strong> AI flags possible incidents. People verify evidence. Authorized responders decide what happens next.
            </span>
          </div>
          <span className="hidden sm:inline text-[11px] text-[#6B7280]">
            Model: Gemini &bull; Single-clip demo instance
          </span>
        </div>

        <main className="flex-1 overflow-y-auto p-4 md:p-6 bg-[#0B1712]">
          <div className="max-w-7xl mx-auto">
            {children || <Outlet />}
          </div>
        </main>
      </div>
    </div>
  );
};
