import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity, Search, ChevronDown, ChevronRight, Download,
  Plus, Edit, Trash2, CheckCircle2, XCircle, UserPlus, Bot,
  FileText, User, Clock, Loader2, AlertTriangle
} from 'lucide-react';
import { useActivityLogs, type ActivityLogEntry } from '@/hooks/useActivityLogs';

// ─── Animations ────────────────────────────────────────────────────────────────
const pageVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.04 } } };
const itemVariants = { hidden: { opacity: 0, y: 12 }, visible: { opacity: 1, y: 0, transition: { duration: 0.4 } } };

const actionTypes = ['All', 'Created', 'Updated', 'Deleted'];
const entityTypes = ['All', 'Client', 'Job Requisition', 'Candidate', 'Interview Stage', 'User'];

// ─── Sub-Components ────────────────────────────────────────────────────────────
function Dropdown({ value, onChange, options, className = '' }: { value: string; onChange: (v: string) => void; options: string[]; className?: string }) {
  return (
    <div className={`relative ${className}`}>
      <select value={value} onChange={e => onChange(e.target.value)}
        className="appearance-none w-full px-3 py-2.5 pr-8 text-sm bg-white/5 border border-white/10 rounded-lg text-[#fafafa] focus:outline-none focus:border-[#6366f1]/50 cursor-pointer">
        {options.map(o => <option key={o} value={o} className="bg-[#0f0f14]">{o}</option>)}
      </select>
      <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#a1a1aa] pointer-events-none" />
    </div>
  );
}

function ActionBadge({ action, isAI }: { action: string; isAI: boolean }) {
  if (isAI) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-[#a78bfa]/10 text-[#a78bfa]">
        <Bot size={10} /> {action}
      </span>
    );
  }

  const colorMap: Record<string, string> = {
    Created: 'bg-emerald-500/10 text-emerald-400',
    Updated: 'bg-blue-500/10 text-blue-400',
    Deleted: 'bg-red-500/10 text-red-400',
    Approved: 'bg-emerald-500/10 text-emerald-400',
    Rejected: 'bg-red-500/10 text-red-400',
    Assigned: 'bg-indigo-500/10 text-indigo-400',
    Generated: 'bg-purple-500/10 text-purple-400',
  };

  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${colorMap[action] || 'bg-white/5 text-[#a1a1aa]'}`}>
      {action}
    </span>
  );
}

function StatusDot({ status }: { status: string }) {
  const colors: Record<string, string> = {
    Success: 'bg-emerald-400',
    Failed: 'bg-red-400',
    Pending: 'bg-yellow-400',
  };
  return (
    <div className="flex items-center gap-1.5">
      <div className={`w-1.5 h-1.5 rounded-full ${colors[status] || 'bg-zinc-400'}`} />
      <span className={`text-xs ${status === 'Success' ? 'text-emerald-400' : status === 'Failed' ? 'text-red-400' : 'text-yellow-400'}`}>{status}</span>
    </div>
  );
}

// getActionIcon kept for potential future use in a compact/mobile view
function getActionIcon(action: string) {
  switch (action) {
    case 'Created': return <Plus size={12} />;
    case 'Updated': return <Edit size={12} />;
    case 'Deleted': return <Trash2 size={12} />;
    case 'Approved': return <CheckCircle2 size={12} />;
    case 'Rejected': return <XCircle size={12} />;
    case 'Assigned': return <UserPlus size={12} />;
    case 'Generated': return <Bot size={12} />;
    default: return <Activity size={12} />;
  }
}

// ─── Main Component ────────────────────────────────────────────────────────────
export default function ActivityLogsPage() {
  const { logs, total, isLoading, isError, error, refetch, isFetching } = useActivityLogs({ limit: 200 });

  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('All');
  const [entityFilter, setEntityFilter] = useState('All');
  const [userFilter, setUserFilter] = useState('All');
  const [expandedRow, setExpandedRow] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const perPage = 10;

  const uniqueUsers = useMemo(() => ['All', ...Array.from(new Set(logs.map(l => l.user)))], [logs]);

  const filteredLogs = useMemo(() => {
    return logs.filter((log: ActivityLogEntry) => {
      const matchesSearch = search === '' ||
        log.entity.toLowerCase().includes(search.toLowerCase()) ||
        log.details.toLowerCase().includes(search.toLowerCase()) ||
        log.user.toLowerCase().includes(search.toLowerCase());
      const matchesAction = actionFilter === 'All' || log.action === actionFilter;
      const matchesEntity = entityFilter === 'All' || log.entityType === entityFilter;
      const matchesUser = userFilter === 'All' || log.user === userFilter;
      return matchesSearch && matchesAction && matchesEntity && matchesUser;
    });
  }, [logs, search, actionFilter, entityFilter, userFilter]);

  const totalPages = Math.ceil(filteredLogs.length / perPage) || 1;
  const paginatedLogs = filteredLogs.slice((page - 1) * perPage, page * perPage);

  const formatTimestamp = (ts: string) => {
    const date = new Date(ts);
    return {
      date: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      time: date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
    };
  };

  const handleExport = () => {
    const rows = filteredLogs.map(l => ({
      timestamp: l.timestamp,
      user: l.user,
      action: l.action,
      entity: l.entity,
      entityType: l.entityType,
      details: l.details,
      status: l.status,
    }));
    const header = Object.keys(rows[0] || { timestamp: '', user: '', action: '', entity: '', entityType: '', details: '', status: '' });
    const csv = [header.join(','), ...rows.map(r => header.map(h => `"${String((r as Record<string, string>)[h] ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `activity-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-[#09090b] p-6">
      <motion.div variants={pageVariants} initial="hidden" animate="visible" className="max-w-[1400px] mx-auto space-y-6">
        {/* Header */}
        <motion.div variants={itemVariants} className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#fafafa] flex items-center gap-3">
              <div className="p-2 bg-[#6366f1]/10 rounded-lg"><Activity size={22} className="text-[#6366f1]" /></div>
              Activity Logs
            </h1>
            <p className="text-sm text-[#a1a1aa] mt-1">
              {isLoading ? 'Loading activity…' : `${filteredLogs.length} of ${total} activities`}
              {isFetching && !isLoading && <span className="ml-2 text-[#52525b]">refreshing…</span>}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => refetch()}
              className="flex items-center gap-2 px-4 py-2.5 bg-white/5 border border-white/10 text-[#a1a1aa] hover:text-[#fafafa] text-sm rounded-lg hover:bg-white/10 transition-colors"
            >
              <Loader2 size={16} className={isFetching ? 'animate-spin' : ''} /> Refresh
            </button>
            <button
              onClick={handleExport}
              disabled={filteredLogs.length === 0}
              className="flex items-center gap-2 px-4 py-2.5 bg-white/5 border border-white/10 text-[#a1a1aa] hover:text-[#fafafa] text-sm rounded-lg hover:bg-white/10 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Download size={16} /> Export Logs
            </button>
          </div>
        </motion.div>

        {/* Error state */}
        {isError && (
          <motion.div variants={itemVariants} className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 rounded-xl p-4">
            <AlertTriangle size={18} className="text-red-400 shrink-0" />
            <div>
              <p className="text-sm text-red-400 font-medium">Couldn't load activity logs</p>
              <p className="text-xs text-[#a1a1aa] mt-0.5">{error instanceof Error ? error.message : 'Please check your connection and try again.'}</p>
            </div>
            <button onClick={() => refetch()} className="ml-auto text-xs px-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-[#fafafa] hover:bg-white/10">
              Retry
            </button>
          </motion.div>
        )}

        {/* Quick Stats */}
        <motion.div variants={itemVariants} className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Actions', value: total, color: '#6366f1' },
            { label: 'AI Actions', value: logs.filter(l => l.isAI).length, color: '#a78bfa' },
            { label: 'User Actions', value: logs.filter(l => !l.isAI).length, color: '#22c55e' },
            { label: 'Failed', value: logs.filter(l => l.status === 'Failed').length, color: '#ef4444' },
          ].map(stat => (
            <div key={stat.label} className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-xl p-4">
              <p className="text-2xl font-bold text-[#fafafa]">{isLoading ? '—' : stat.value}</p>
              <p className="text-xs text-[#a1a1aa] mt-0.5">{stat.label}</p>
            </div>
          ))}
        </motion.div>

        {/* Filter Bar */}
        <motion.div variants={itemVariants} className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#52525b]" />
            <input
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
              placeholder="Search activities..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white/5 border border-white/10 rounded-lg text-[#fafafa] placeholder:text-[#52525b] focus:outline-none focus:border-[#6366f1]/50 transition-all"
            />
          </div>
          <Dropdown value={userFilter} onChange={v => { setUserFilter(v); setPage(1); }} options={uniqueUsers} className="w-44" />
          <Dropdown value={actionFilter} onChange={v => { setActionFilter(v); setPage(1); }} options={actionTypes} className="w-36" />
          <Dropdown value={entityFilter} onChange={v => { setEntityFilter(v); setPage(1); }} options={entityTypes} className="w-44" />
        </motion.div>

        {/* Activity Table */}
        <motion.div variants={itemVariants} className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-xl overflow-hidden">
          {isLoading ? (
            <div className="py-20 text-center">
              <Loader2 size={32} className="mx-auto text-[#6366f1] mb-4 animate-spin" />
              <p className="text-sm text-[#a1a1aa]">Loading activity logs…</p>
            </div>
          ) : paginatedLogs.length === 0 ? (
            <div className="py-20 text-center">
              <Activity size={40} className="mx-auto text-[#27272a] mb-4" />
              <p className="text-sm text-[#a1a1aa]">
                {logs.length === 0 ? 'No activity recorded yet' : 'No activities match your filters'}
              </p>
              <p className="text-xs text-[#52525b] mt-1">
                {logs.length === 0 ? 'Actions will appear here as users create, update, or delete records' : 'Try adjusting your search or filter criteria'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/5">
                    <th className="w-8 px-3 py-3.5" />
                    {['Timestamp', 'User', 'Action', 'Entity', 'Details', 'Status'].map(h => (
                      <th key={h} className="px-4 py-3.5 text-left text-xs font-medium text-[#52525b] uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {paginatedLogs.map((log, i) => {
                    const ts = formatTimestamp(log.timestamp);
                    const isExpanded = expandedRow === log.id;
                    return (
                      <>
                        <motion.tr
                          key={log.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: i * 0.02 }}
                          onClick={() => setExpandedRow(isExpanded ? null : log.id)}
                          className={`border-b border-white/[0.03] hover:bg-white/[0.03] transition-colors cursor-pointer ${
                            log.isAI ? 'bg-[#a78bfa]/[0.02]' : ''
                          }`}
                        >
                          <td className="px-3 py-3.5">
                            <motion.div animate={{ rotate: isExpanded ? 90 : 0 }} transition={{ duration: 0.2 }}>
                              <ChevronRight size={14} className="text-[#52525b]" />
                            </motion.div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div>
                              <p className="text-xs text-[#fafafa]">{ts.date}</p>
                              <p className="text-[10px] text-[#52525b]">{ts.time}</p>
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-2">
                              <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0 ${
                                log.isAI ? 'bg-[#a78bfa]/20 text-[#a78bfa]' : 'bg-[#6366f1]/20 text-[#818cf8]'
                              }`}>
                                {log.userAvatar}
                              </div>
                              <span className="text-sm text-[#fafafa]">{log.user}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3.5"><ActionBadge action={log.action} isAI={log.isAI} /></td>
                          <td className="px-4 py-3.5">
                            <div>
                              <p className="text-sm text-[#fafafa] max-w-xs truncate">{log.entity}</p>
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-white/5 text-[#52525b]">{log.entityType}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <p className="text-xs text-[#a1a1aa] max-w-xs truncate">{log.details}</p>
                          </td>
                          <td className="px-4 py-3.5"><StatusDot status={log.status} /></td>
                        </motion.tr>

                        {/* Expanded Details */}
                        <AnimatePresence>
                          {isExpanded && (
                            <motion.tr
                              key={`${log.id}-expanded`}
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                            >
                              <td colSpan={7} className="px-4 py-0">
                                <motion.div
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  exit={{ opacity: 0 }}
                                  className="py-4 pl-12 border-b border-white/5"
                                >
                                  <div className="bg-white/[0.02] rounded-lg p-4 border border-white/5">
                                    <p className="text-sm text-[#a1a1aa] leading-relaxed mb-3">{log.details}</p>
                                    {log.metadata && (
                                      <div className="flex flex-wrap gap-3">
                                        {Object.entries(log.metadata).map(([key, value]) => (
                                          <div key={key} className="px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/5">
                                            <p className="text-[10px] text-[#52525b] uppercase tracking-wider">{key}</p>
                                            <p className="text-sm font-medium text-[#fafafa]">{value}</p>
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                    <div className="flex items-center gap-4 mt-3 pt-3 border-t border-white/5">
                                      <span className="text-[10px] text-[#52525b] flex items-center gap-1"><Clock size={10} /> {log.timestamp}</span>
                                      <span className="text-[10px] text-[#52525b] flex items-center gap-1"><User size={10} /> {log.user}</span>
                                      <span className="text-[10px] text-[#52525b] flex items-center gap-1"><FileText size={10} /> ID: {log.id}</span>
                                    </div>
                                  </div>
                                </motion.div>
                              </td>
                            </motion.tr>
                          )}
                        </AnimatePresence>
                      </>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-3 border-t border-white/5">
              <p className="text-xs text-[#52525b]">
                Showing {(page - 1) * perPage + 1}–{Math.min(page * perPage, filteredLogs.length)} of {filteredLogs.length}
              </p>
              <div className="flex gap-1">
                {Array.from({ length: totalPages }).map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setPage(i + 1)}
                    className={`w-8 h-8 text-xs rounded-lg transition-colors ${
                      page === i + 1 ? 'bg-[#6366f1] text-white' : 'bg-white/5 text-[#a1a1aa] hover:bg-white/10'
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </motion.div>
    </div>
  );
}