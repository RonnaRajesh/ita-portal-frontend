import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import {
  Building2, Plus, Search, ChevronDown, MoreHorizontal,
  Edit, Trash2, Ban, Globe, Mail, X, Check, AlertTriangle
} from 'lucide-react';
import { useClients, useCreateClient, useDeleteClient, type Client } from '@/hooks/useClients';

const pageVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05, delayChildren: 0.1 } }
};
const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.4 } }
};

function Modal({ isOpen, onClose, title, children }: { isOpen: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
          <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} className="relative bg-[#0f0f14] border border-white/10 rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
              <h2 className="text-lg font-semibold text-[#fafafa]">{title}</h2>
              <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/5 text-[#a1a1aa] hover:text-[#fafafa] transition-colors"><X size={18} /></button>
            </div>
            <div className="p-6">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function FormInput({ label, value, onChange, placeholder, type = 'text' }: { label: string; value: string; onChange: (v: string) => void; placeholder: string; type?: string }) {
  return (
    <div>
      <label className="block text-xs font-medium text-[#a1a1aa] mb-1.5">{label}</label>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="w-full px-3 py-2 text-sm bg-white/5 border border-white/10 rounded-lg text-[#fafafa] placeholder:text-[#52525b] focus:outline-none focus:border-[#6366f1]/50 transition-all" />
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const isActive = status === 'active';
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${isActive ? 'bg-emerald-500/10 text-emerald-400' : 'bg-zinc-500/10 text-zinc-400'}`}>
      <div className={`w-1.5 h-1.5 rounded-full ${isActive ? 'bg-emerald-400' : 'bg-zinc-400'}`} />
      {isActive ? 'Active' : 'Inactive'}
    </span>
  );
}

export default function ClientsListPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<number | null>(null);
  const [actionDropdown, setActionDropdown] = useState<number | null>(null);
  const [formData, setFormData] = useState({ client_name: '', industry: '', website: '', contact_person: '', contact_email: '', phone: '', notes: '' });

  const { data, isLoading, isError } = useClients({
    search: search || undefined,
    status: statusFilter || undefined,
    page,
    limit: 8,
  });

  const createClient = useCreateClient();
  const deleteClient = useDeleteClient();

  const clients = data?.data ?? [];
  const pagination = data?.pagination;

  const handleAdd = async () => {
    await createClient.mutateAsync(formData);
    setShowAddModal(false);
    setFormData({ client_name: '', industry: '', website: '', contact_person: '', contact_email: '', phone: '', notes: '' });
  };

  return (
    <div className="min-h-screen bg-[#09090b] p-6">
      <motion.div variants={pageVariants} initial="hidden" animate="visible" className="max-w-[1400px] mx-auto space-y-6">
        <motion.div variants={itemVariants} className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#fafafa] flex items-center gap-3">
              <div className="p-2 bg-[#6366f1]/10 rounded-lg"><Building2 size={22} className="text-[#6366f1]" /></div>
              Clients
            </h1>
            <p className="text-sm text-[#a1a1aa] mt-1">{pagination?.total ?? 0} total clients</p>
          </div>
          <button onClick={() => setShowAddModal(true)} className="flex items-center gap-2 px-4 py-2.5 bg-[#6366f1] hover:bg-[#818cf8] text-white text-sm font-medium rounded-lg transition-colors">
            <Plus size={16} /> Add Client
          </button>
        </motion.div>

        <motion.div variants={itemVariants} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#52525b]" />
            <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} placeholder="Search clients..." className="w-full pl-10 pr-4 py-2.5 text-sm bg-white/5 border border-white/10 rounded-lg text-[#fafafa] placeholder:text-[#52525b] focus:outline-none focus:border-[#6366f1]/50 transition-all" />
          </div>
          <div className="relative w-40">
            <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }} className="appearance-none w-full px-3 py-2 pr-8 text-sm bg-white/5 border border-white/10 rounded-lg text-[#fafafa] focus:outline-none focus:border-[#6366f1]/50 transition-colors cursor-pointer">
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <ChevronDown size={14} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#a1a1aa] pointer-events-none" />
          </div>
        </motion.div>

        <motion.div variants={itemVariants} className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-xl overflow-hidden">
          {isLoading ? (
            <div className="py-20 text-center text-[#a1a1aa] text-sm">Loading clients...</div>
          ) : isError ? (
            <div className="py-20 text-center text-red-400 text-sm">Failed to load clients. Is the backend running?</div>
          ) : clients.length === 0 ? (
            <div className="py-20 text-center">
              <Building2 size={40} className="mx-auto text-[#27272a] mb-4" />
              <p className="text-sm text-[#a1a1aa]">No clients found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-white/5">
                    {['Company Name', 'Industry', 'Status', 'Active JRs', 'Assigned TA', 'Contact', 'Actions'].map(h => (
                      <th key={h} className="px-5 py-3.5 text-left text-xs font-medium text-[#52525b] uppercase tracking-wider">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {clients.map((client, i) => (
                    <motion.tr key={client.client_id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.03 }} onClick={() => navigate(`/admin/clients/${client.client_id}`)} className="border-b border-white/[0.03] hover:bg-white/[0.03] transition-colors cursor-pointer group">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-[#6366f1]/10 flex items-center justify-center text-xs font-bold text-[#818cf8] shrink-0">
                            {client.client_name.split(' ').map(w => w[0]).join('').slice(0, 2)}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-[#fafafa] group-hover:text-[#818cf8] transition-colors">{client.client_name}</p>
                            {client.website && <p className="text-xs text-[#52525b] flex items-center gap-1"><Globe size={10} />{client.website}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-sm text-[#a1a1aa]">{client.industry || '—'}</td>
                      <td className="px-5 py-4"><StatusBadge status={client.status} /></td>
                      <td className="px-5 py-4 text-sm text-[#fafafa] font-medium">{client.active_jobs}</td>
                      <td className="px-5 py-4 text-sm text-[#a1a1aa]">{client.assigned_ta_name || '—'}</td>
                      <td className="px-5 py-4">
                        <p className="text-sm text-[#a1a1aa]">{client.contact_person || '—'}</p>
                        {client.contact_email && <p className="text-xs text-[#52525b] flex items-center gap-1"><Mail size={10} />{client.contact_email}</p>}
                      </td>
                      <td className="px-5 py-4" onClick={e => e.stopPropagation()}>
                        <div className="relative">
                          <button onClick={() => setActionDropdown(actionDropdown === client.client_id ? null : client.client_id)} className="p-1.5 rounded-lg hover:bg-white/5 text-[#a1a1aa] hover:text-[#fafafa] transition-colors">
                            <MoreHorizontal size={16} />
                          </button>
                          <AnimatePresence>
                            {actionDropdown === client.client_id && (
                              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="absolute right-0 top-8 z-20 w-44 bg-[#18181f] border border-white/10 rounded-lg shadow-xl py-1">
                                <button className="w-full flex items-center gap-2 px-3 py-2 text-sm text-[#a1a1aa] hover:text-[#fafafa] hover:bg-white/5 transition-colors"><Edit size={14} /> Edit</button>
                                <button onClick={() => { setShowDeleteConfirm(client.client_id); setActionDropdown(null); }} className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-400 hover:bg-red-500/10 transition-colors"><Trash2 size={14} /> Delete</button>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {pagination && pagination.pages > 1 && (
            <div className="flex items-center justify-between px-5 py-3 border-t border-white/5">
              <p className="text-xs text-[#52525b]">Showing {(page - 1) * 8 + 1}–{Math.min(page * 8, pagination.total)} of {pagination.total}</p>
              <div className="flex gap-1">
                {Array.from({ length: pagination.pages }).map((_, i) => (
                  <button key={i} onClick={() => setPage(i + 1)} className={`w-8 h-8 text-xs rounded-lg transition-colors ${page === i + 1 ? 'bg-[#6366f1] text-white' : 'bg-white/5 text-[#a1a1aa] hover:bg-white/10'}`}>{i + 1}</button>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </motion.div>

      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} title="Add New Client">
        <div className="space-y-4">
          <FormInput label="Company Name" value={formData.client_name} onChange={v => setFormData({ ...formData, client_name: v })} placeholder="Enter company name" />
          <div className="grid grid-cols-2 gap-4">
            <FormInput label="Industry" value={formData.industry} onChange={v => setFormData({ ...formData, industry: v })} placeholder="e.g. Technology" />
            <FormInput label="Website" value={formData.website} onChange={v => setFormData({ ...formData, website: v })} placeholder="company.com" />
          </div>
          <FormInput label="Contact Person" value={formData.contact_person} onChange={v => setFormData({ ...formData, contact_person: v })} placeholder="Primary contact name" />
          <div className="grid grid-cols-2 gap-4">
            <FormInput label="Email" value={formData.contact_email} onChange={v => setFormData({ ...formData, contact_email: v })} placeholder="email@company.com" type="email" />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#a1a1aa] mb-1.5">Notes</label>
            <textarea value={formData.notes} onChange={e => setFormData({ ...formData, notes: e.target.value })} placeholder="Optional notes..." rows={3} className="w-full px-3 py-2 text-sm bg-white/5 border border-white/10 rounded-lg text-[#fafafa] placeholder:text-[#52525b] focus:outline-none focus:border-[#6366f1]/50 resize-none transition-all" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setShowAddModal(false)} className="px-4 py-2 text-sm rounded-lg bg-white/5 text-[#a1a1aa] hover:bg-white/10 transition-colors">Cancel</button>
            <button onClick={handleAdd} disabled={createClient.isPending} className="px-4 py-2 text-sm rounded-lg bg-[#6366f1] hover:bg-[#818cf8] text-white font-medium transition-colors flex items-center gap-2">
              <Check size={14} /> {createClient.isPending ? 'Adding...' : 'Add Client'}
            </button>
          </div>
        </div>
      </Modal>

      <AnimatePresence>
        {showDeleteConfirm !== null && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowDeleteConfirm(null)} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} className="relative bg-[#0f0f14] border border-white/10 rounded-xl w-full max-w-md p-6 shadow-2xl">
              <div className="flex items-start gap-3 mb-4">
                <div className="p-2 bg-red-500/10 rounded-lg"><AlertTriangle size={20} className="text-red-400" /></div>
                <p className="text-sm text-[#a1a1aa]">Are you sure you want to delete this client? This action cannot be undone.</p>
              </div>
              <div className="flex justify-end gap-3">
                <button onClick={() => setShowDeleteConfirm(null)} className="px-4 py-2 text-sm rounded-lg bg-white/5 text-[#a1a1aa] hover:bg-white/10 transition-colors">Cancel</button>
                <button onClick={async () => { await deleteClient.mutateAsync(showDeleteConfirm!); setShowDeleteConfirm(null); }} className="px-4 py-2 text-sm rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors">Delete</button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}