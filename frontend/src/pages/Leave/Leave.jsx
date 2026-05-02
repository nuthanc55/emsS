import { useState, useEffect, useCallback } from 'react';
import { Plus, CheckCircle, XCircle, Clock, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../../api/axios';
import Modal from '../../components/ui/Modal';
import SkeletonRow from '../../components/ui/Skeleton';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const LEAVE_TYPES = ['annual', 'sick', 'casual', 'maternity', 'paternity', 'unpaid'];
const STATUS_BADGE = { pending: 'badge-yellow', approved: 'badge-green', rejected: 'badge-red' };
const TYPE_BADGE = { annual: 'badge-blue', sick: 'badge-red', casual: 'badge-green', maternity: 'badge-purple', paternity: 'badge-blue', unpaid: 'badge-gray' };

const emptyForm = { type: 'annual', startDate: '', endDate: '', reason: '', employee: '' };

export default function Leave() {
  const { user } = useAuth();
  const canApprove = ['admin', 'hr'].includes(user?.role);

  const [leaves, setLeaves] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [showApply, setShowApply] = useState(false);
  const [showReject, setShowReject] = useState(false);
  const [selectedLeave, setSelectedLeave] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [rejectReason, setRejectReason] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchLeaves = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 10 });
      if (filterStatus) params.set('status', filterStatus);
      const { data } = await api.get(`/leave?${params}`);
      setLeaves(data.leaves);
      setTotal(data.total);
      setTotalPages(Math.ceil(data.total / 10));
    } catch { toast.error('Failed to load leave requests'); }
    finally { setLoading(false); }
  }, [page, filterStatus]);

  useEffect(() => { fetchLeaves(); }, [fetchLeaves]);
  useEffect(() => {
    if (canApprove) api.get('/employees?limit=100').then(({ data }) => setEmployees(data.employees));
  }, [canApprove]);

  const handleApply = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form };
      if (!canApprove) delete payload.employee;
      await api.post('/leave', payload);
      toast.success('Leave applied successfully');
      setShowApply(false);
      setForm(emptyForm);
      fetchLeaves();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to apply'); }
    finally { setSaving(false); }
  };

  const handleApprove = async (leave) => {
    try {
      await api.put(`/leave/${leave._id}/status`, { status: 'approved' });
      toast.success('Leave approved');
      fetchLeaves();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to approve'); }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/leave/${selectedLeave._id}/status`, { status: 'rejected', rejectionReason: rejectReason });
      toast.success('Leave rejected');
      setShowReject(false);
      setRejectReason('');
      fetchLeaves();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to reject'); }
    finally { setSaving(false); }
  };

  return (
    <div className="animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Leave Management</h1>
          <p className="text-dark-400 text-sm mt-0.5">{total} total requests</p>
        </div>
        <button className="btn-primary" onClick={() => { setForm(emptyForm); setShowApply(true); }}>
          <Plus size={16} /> Apply Leave
        </button>
      </div>

      {/* Filter */}
      <div className="flex gap-2 mb-4">
        {['', 'pending', 'approved', 'rejected'].map(s => (
          <button key={s} onClick={() => { setFilterStatus(s); setPage(1); }}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${filterStatus === s ? 'bg-primary-600 text-white' : 'bg-dark-800 border border-dark-700 text-dark-300 hover:text-white'}`}>
            {s || 'All'}
          </button>
        ))}
      </div>

      <div className="card p-0">
        <div className="table-container">
          <table className="table">
            <thead>
              <tr><th>Employee</th><th>Type</th><th>Duration</th><th>Days</th><th>Status</th>{canApprove && <th>Actions</th>}</tr>
            </thead>
            <tbody>
              {loading ? [...Array(5)].map((_, i) => <SkeletonRow key={i} cols={canApprove ? 6 : 5} />) :
                leaves.length === 0
                  ? <tr><td colSpan={6} className="text-center py-12 text-dark-500">No leave requests</td></tr>
                  : leaves.map(leave => (
                    <tr key={leave._id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center text-xs font-bold text-white shrink-0">
                            {leave.employee?.name?.charAt(0)}
                          </div>
                          <div>
                            <p className="font-medium text-white">{leave.employee?.name}</p>
                            <p className="text-xs text-dark-400 font-mono">{leave.employee?.employeeId}</p>
                          </div>
                        </div>
                      </td>
                      <td><span className={`badge ${TYPE_BADGE[leave.type]}`}>{leave.type}</span></td>
                      <td className="text-dark-300 text-xs">
                        {new Date(leave.startDate).toLocaleDateString('en-IN')} → {new Date(leave.endDate).toLocaleDateString('en-IN')}
                        {leave.reason && <p className="text-dark-500 mt-0.5 truncate max-w-xs">{leave.reason}</p>}
                      </td>
                      <td className="font-medium text-white">{leave.days}d</td>
                      <td><span className={`badge ${STATUS_BADGE[leave.status]}`}>{leave.status}</span></td>
                      {canApprove && (
                        <td>
                          {leave.status === 'pending' && (
                            <div className="flex gap-2">
                              <button onClick={() => handleApprove(leave)} className="p-1.5 rounded-lg hover:bg-emerald-500/10 text-dark-400 hover:text-emerald-400 transition-colors" title="Approve">
                                <CheckCircle size={16} />
                              </button>
                              <button onClick={() => { setSelectedLeave(leave); setShowReject(true); }} className="p-1.5 rounded-lg hover:bg-red-500/10 text-dark-400 hover:text-red-400 transition-colors" title="Reject">
                                <XCircle size={16} />
                              </button>
                            </div>
                          )}
                          {leave.status !== 'pending' && (
                            <span className="text-xs text-dark-500">
                              {leave.approvedBy ? `by ${leave.approvedBy.name}` : '—'}
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))
              }
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-dark-700">
            <p className="text-sm text-dark-400">Page {page} of {totalPages}</p>
            <div className="flex gap-2">
              <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="btn-secondary py-1.5 px-3 disabled:opacity-40"><ChevronLeft size={15} /></button>
              <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)} className="btn-secondary py-1.5 px-3 disabled:opacity-40"><ChevronRight size={15} /></button>
            </div>
          </div>
        )}
      </div>

      {/* Apply Leave Modal */}
      <Modal isOpen={showApply} onClose={() => setShowApply(false)} title="Apply for Leave">
        <form onSubmit={handleApply} className="space-y-4">
          {canApprove && (
            <div>
              <label className="label">Employee</label>
              <select className="input" value={form.employee} onChange={e => setForm({ ...form, employee: e.target.value })} required>
                <option value="">Select employee</option>
                {employees.map(e => <option key={e._id} value={e._id}>{e.name} ({e.employeeId})</option>)}
              </select>
            </div>
          )}
          <div>
            <label className="label">Leave Type *</label>
            <select className="input" value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
              {LEAVE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Start Date *</label>
              <input type="date" className="input" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} required />
            </div>
            <div>
              <label className="label">End Date *</label>
              <input type="date" className="input" value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} required />
            </div>
          </div>
          <div>
            <label className="label">Reason *</label>
            <textarea className="input resize-none" rows={3} value={form.reason} onChange={e => setForm({ ...form, reason: e.target.value })} required />
          </div>
          <button type="submit" className="btn-primary w-full justify-center" disabled={saving}>
            {saving ? 'Submitting...' : 'Submit Leave Request'}
          </button>
        </form>
      </Modal>

      {/* Reject Modal */}
      <Modal isOpen={showReject} onClose={() => setShowReject(false)} title="Reject Leave">
        <form onSubmit={handleReject} className="space-y-4">
          <p className="text-dark-400 text-sm">Rejecting leave for <strong className="text-white">{selectedLeave?.employee?.name}</strong></p>
          <div>
            <label className="label">Rejection Reason</label>
            <textarea className="input resize-none" rows={3} value={rejectReason} onChange={e => setRejectReason(e.target.value)} placeholder="Optional reason..." />
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={() => setShowReject(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" className="btn-danger flex-1 justify-center" disabled={saving}>
              {saving ? 'Rejecting...' : 'Reject Leave'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
