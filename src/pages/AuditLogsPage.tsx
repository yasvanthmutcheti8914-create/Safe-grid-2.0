import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { AuditLogEntry } from '../types';
import { FileText, Shield, Clock, CheckCircle2, XCircle, Search } from 'lucide-react';

export const AuditLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>('');

  useEffect(() => {
    api.getAuditLogs()
      .then(setLogs)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const filteredLogs = logs.filter(log => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      log.action.toLowerCase().includes(term) ||
      log.user_id.toLowerCase().includes(term) ||
      log.entity_id.toLowerCase().includes(term) ||
      (log.outcome && log.outcome.toLowerCase().includes(term))
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#ECFDF5] flex items-center gap-2">
            System Action Audit Logs
          </h1>
          <p className="text-xs text-[#9CA3AF] mt-1">
            Complete, immutable trail of all automated detections, operator verifications, alarms, and asset purges.
          </p>
        </div>
        <div className="text-xs text-[#9CA3AF] bg-[#12241C] border border-[#1F3A2E] px-3 py-1.5 rounded-md">
          Logged Events: <span className="font-bold text-[#34D399]">{logs.length}</span>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg p-3 flex items-center gap-2">
        <Search className="w-4 h-4 text-[#9CA3AF]" />
        <input
          type="text"
          placeholder="Filter by action name, actor, entity ID, or outcome..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="bg-transparent border-none text-xs text-[#ECFDF5] placeholder-[#6B7280] focus:outline-none w-full"
        />
      </div>

      {/* Audit Log Table */}
      <div className="bg-[#12241C] border border-[#1F3A2E] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#0B1712] border-b border-[#1F3A2E] text-[#9CA3AF] uppercase text-[10px] font-bold">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Actor & Role</th>
                <th className="px-4 py-3">Entity Type & ID</th>
                <th className="px-4 py-3">Outcome</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F3A2E]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#9CA3AF]">
                    Loading audit trail...
                  </td>
                </tr>
              ) : filteredLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-[#9CA3AF]">
                    No audit records match search.
                  </td>
                </tr>
              ) : (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#183025] transition-colors">
                    <td className="px-4 py-3 text-[#9CA3AF] whitespace-nowrap font-mono text-[11px]">
                      {new Date(log.created_at).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 font-semibold text-[#34D399]">
                      {log.action}
                    </td>
                    <td className="px-4 py-3 text-[#ECFDF5]">
                      <div>{log.user_id}</div>
                      <div className="text-[10px] text-[#6B7280] uppercase">{log.user_role}</div>
                    </td>
                    <td className="px-4 py-3 text-[#9CA3AF]">
                      <span className="uppercase text-[10px] text-[#34D399] font-bold block">{log.entity_type}</span>
                      <span className="font-mono text-[11px] text-[#D1D5DB]">{log.entity_id.slice(0, 16)}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        log.outcome === 'SUCCESS'
                          ? 'bg-emerald-950 text-emerald-300'
                          : 'bg-red-950 text-red-300'
                      }`}>
                        {log.outcome}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-[#9CA3AF] max-w-xs truncate text-[11px]">
                      {log.details ? JSON.stringify(log.details) : '—'}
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
