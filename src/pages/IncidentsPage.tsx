import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useData } from '../context/DataContext';
import {
  AlertTriangle,
  Filter,
  CheckCircle2,
  XCircle,
  ExternalLink,
  Shield,
  Clock,
  Radio
} from 'lucide-react';

export const IncidentsPage: React.FC = () => {
  const { incidents } = useData();
  const navigate = useNavigate();

  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [sourceFilter, setSourceFilter] = useState<string>('ALL');

  const filteredIncidents = incidents.filter(i => {
    if (statusFilter !== 'ALL' && i.status !== statusFilter) return false;
    if (categoryFilter !== 'ALL' && i.event_category !== categoryFilter) return false;
    if (priorityFilter !== 'ALL' && i.recommended_review_priority !== priorityFilter) return false;
    if (sourceFilter !== 'ALL' && i.source !== sourceFilter) return false;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#ECFDF5] flex items-center gap-2">
            Incident Queue & Human Verification
          </h1>
          <p className="text-xs text-[#9CA3AF] mt-1">
            Filter, verify, and resolve flagged behavioural alerts before approving simulated alarms.
          </p>
        </div>
        <div className="text-xs text-[#9CA3AF] bg-[#12241C] border border-[#1F3A2E] px-3 py-1.5 rounded-md">
          Total Incidents: <span className="font-bold text-[#34D399]">{incidents.length}</span>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg p-4 grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
        <div>
          <label className="block text-[#9CA3AF] uppercase text-[10px] font-bold mb-1">Status</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full bg-[#0B1712] border border-[#1F3A2E] rounded px-2.5 py-1.5 text-[#ECFDF5] focus:outline-none focus:border-[#34D399]"
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING_REVIEW">Pending Review</option>
            <option value="VERIFIED">Verified</option>
            <option value="ESCALATED">Escalated</option>
            <option value="DISMISSED">Dismissed</option>
            <option value="CLOSED">Closed</option>
          </select>
        </div>

        <div>
          <label className="block text-[#9CA3AF] uppercase text-[10px] font-bold mb-1">Category</label>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full bg-[#0B1712] border border-[#1F3A2E] rounded px-2.5 py-1.5 text-[#ECFDF5] focus:outline-none focus:border-[#34D399]"
          >
            <option value="ALL">All Categories</option>
            <option value="UNWANTED_PHYSICAL_CONTACT">Unwanted Contact</option>
            <option value="BLOCKING_OR_FOLLOWING">Blocking / Following</option>
            <option value="PHYSICAL_ALTERCATION">Physical Altercation</option>
            <option value="VISIBLE_DISTRESS_RESPONSE">Distress Response</option>
          </select>
        </div>

        <div>
          <label className="block text-[#9CA3AF] uppercase text-[10px] font-bold mb-1">Priority</label>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="w-full bg-[#0B1712] border border-[#1F3A2E] rounded px-2.5 py-1.5 text-[#ECFDF5] focus:outline-none focus:border-[#34D399]"
          >
            <option value="ALL">All Priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
        </div>

        <div>
          <label className="block text-[#9CA3AF] uppercase text-[10px] font-bold mb-1">Source</label>
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="w-full bg-[#0B1712] border border-[#1F3A2E] rounded px-2.5 py-1.5 text-[#ECFDF5] focus:outline-none focus:border-[#34D399]"
          >
            <option value="ALL">All Sources</option>
            <option value="UPLOADED_VIDEO_AI_ANALYSIS">AI Observation</option>
            <option value="MANUAL_DEMO_EVENT">DEMO TEST EVENT</option>
          </select>
        </div>
      </div>

      {/* Incidents Table */}
      <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0B1712] border-b border-[#1F3A2E] text-[#9CA3AF] uppercase text-[10px] font-bold">
              <tr>
                <th className="px-4 py-3">Source & Category</th>
                <th className="px-4 py-3">Camera Location</th>
                <th className="px-4 py-3">Time Window</th>
                <th className="px-4 py-3">Confidence</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F3A2E]">
              {filteredIncidents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-[#9CA3AF]">
                    No incidents match the active filters.
                  </td>
                </tr>
              ) : (
                filteredIncidents.map((inc) => (
                  <tr
                    key={inc.id}
                    className="hover:bg-[#183025] transition-colors cursor-pointer"
                    onClick={() => navigate(`/incidents/${inc.id}`)}
                  >
                    <td className="px-4 py-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            inc.source === 'MANUAL_DEMO_EVENT'
                              ? 'bg-amber-950 text-amber-300 border border-amber-800'
                              : 'bg-[#1F3A2E] text-[#34D399]'
                          }`}>
                            {inc.source === 'MANUAL_DEMO_EVENT' ? 'DEMO TEST EVENT' : 'AI OBSERVATION'}
                          </span>
                          <span className="font-semibold text-[#ECFDF5]">
                            {inc.event_category.replace(/_/g, ' ')}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#9CA3AF] line-clamp-1 max-w-xs">
                          {inc.description}
                        </p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-[#ECFDF5]">
                      <div>{inc.camera_id}</div>
                      <div className="text-[11px] text-[#9CA3AF]">{inc.registered_camera_location}</div>
                    </td>
                    <td className="px-4 py-3 text-[#ECFDF5] font-mono">
                      {inc.start_seconds.toFixed(1)}s - {inc.end_seconds.toFixed(1)}s
                    </td>
                    <td className="px-4 py-3 text-[#34D399] font-semibold">
                      {Math.round(inc.confidence * 100)}%
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        inc.recommended_review_priority === 'high'
                          ? 'bg-red-950 text-red-300'
                          : inc.recommended_review_priority === 'medium'
                          ? 'bg-amber-950 text-amber-300'
                          : 'bg-emerald-950 text-emerald-300'
                      }`}>
                        {inc.recommended_review_priority}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        inc.status === 'VERIFIED'
                          ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                          : inc.status === 'DISMISSED'
                          ? 'bg-gray-800 text-gray-300'
                          : 'bg-amber-950 text-amber-300 border border-amber-800'
                      }`}>
                        {inc.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/incidents/${inc.id}`);
                        }}
                        className="text-[#34D399] hover:text-[#ECFDF5] font-semibold inline-flex items-center gap-1"
                      >
                        Inspect <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
