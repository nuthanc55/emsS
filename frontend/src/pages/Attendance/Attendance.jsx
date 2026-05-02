import { useState, useEffect, useCallback } from 'react';
import { CheckCircle, XCircle, Clock, UserCheck, Download, RefreshCw } from 'lucide-react';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import SkeletonRow from '../../components/ui/Skeleton';

const STATUS_BADGE = {
  present: 'badge-green', absent: 'badge-red', late: 'badge-yellow',
  'half-day': 'badge-purple', 'on-leave': 'badge-blue',
};

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

export default function Attendance() {
  const { user } = useAuth();
  const canMark = ['admin', 'hr'].includes(user?.role);

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [records, setRecords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [report, setReport] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('records'); // records | report | mark
  const [markForm, setMarkForm] = useState({ employee: '', date: now.toISOString().slice(0,10), status: 'present', checkIn: '09:00 AM', checkOut: '06:00 PM' });
  const [marking, setMarking] = useState(false);

  const fetchRecords = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/attendance?month=${month}&year=${year}&limit=100`);
      setRecords(data.records);
    } catch { toast.error('Failed to load attendance'); }
    finally { setLoading(false); }
  }, [month, year]);

  const fetchReport = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/attendance/report?month=${month}&year=${year}`);
      setReport(data.report);
    } catch { toast.error('Failed to load report'); }
    finally { setLoading(false); }
  }, [month, year]);

  useEffect(() => {
    if (tab === 'records') fetchRecords();
    if (tab === 'report') fetchReport();
  }, [tab, fetchRecords, fetchReport]);

  useEffect(() => {
    if (canMark) api.get('/employees?limit=100').then(({ data }) => setEmployees(data.employees));
  }, [canMark]);

  const handleMark = async (e) => {
    e.preventDefault();
    setMarking(true);
    try {
      await api.post('/attendance', markForm);
      toast.success('Attendance marked');
      setTab('records');
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to mark attendance'); }
    finally { setMarking(false); }
  };

  const exportReport = () => {
    const headers = ['Employee ID', 'Name', 'Department', 'Present', 'Absent', 'Late', 'Half Day', 'On Leave', 'Total'];
    const rows = report.map(r => [r.employeeId, r.name, r.department, r.present, r.absent, r.late, r.halfDay, r.onLeave, r.total]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = `attendance_${MONTHS[month-1]}_${year}.csv`; a.click();
  };

  return (
    <div className="animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Attendance</h1>
          <p className="text-dark-400 text-sm mt-0.5">{MONTHS[month-1]} {year}</p>
        </div>
        <div className="flex items-center gap-2">
          <select className="input w-32" value={month} onChange={e => setMonth(+e.target.value)}>
            {MONTHS.map((m, i) => <option key={i} value={i+1}>{m}</option>)}
          </select>
          <select className="input w-24" value={year} onChange={e => setYear(+e.target.value)}>
            {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          {tab === 'report' && <button className="btn-secondary" onClick={exportReport}><Download size={15} />Export</button>}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-4">
        {[{ key: 'records', label: 'Records' }, { key: 'report', label: 'Monthly Report' }, ...(canMark ? [{ key: 'mark', label: 'Mark Attendance' }] : [])].map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${tab === t.key ? 'bg-primary-600 text-white' : 'bg-dark-800 text-dark-300 hover:text-white border border-dark-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* Records tab */}
      {tab === 'records' && (
        <div className="card p-0">
          <div className="table-container">
            <table className="table">
              <thead>
                <tr><th>Employee</th><th>Date</th><th>Status</th><th>Check In</th><th>Check Out</th></tr>
              </thead>
              <tbody>
                {loading ? [...Array(6)].map((_, i) => <SkeletonRow key={i} cols={5} />) :
                  records.length === 0
                    ? <tr><td colSpan={5} className="text-center py-12 text-dark-500">No attendance records</td></tr>
                    : records.map(r => (
                      <tr key={r._id}>
                        <td>
                          <div className="flex items-center gap-3">
                            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center text-xs font-bold text-white">{r.employee?.name?.charAt(0)}</div>
                            <span className="font-medium text-white">{r.employee?.name}</span>
                          </div>
                        </td>
                        <td className="text-dark-300">{new Date(r.date).toLocaleDateString('en-IN')}</td>
                        <td><span className={`badge ${STATUS_BADGE[r.status]}`}>{r.status}</span></td>
                        <td className="text-dark-400">{r.checkIn || '—'}</td>
                        <td className="text-dark-400">{r.checkOut || '—'}</td>
                      </tr>
                    ))
                }
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Monthly Report tab */}
      {tab === 'report' && (
        <div className="card p-0">
          <div className="table-container">
            <table className="table">
              <thead>
                <tr><th>Employee</th><th>Department</th><th className="text-emerald-400">Present</th><th className="text-red-400">Absent</th><th className="text-yellow-400">Late</th><th className="text-purple-400">Half Day</th><th className="text-blue-400">On Leave</th><th>Total</th></tr>
              </thead>
              <tbody>
                {loading ? [...Array(5)].map((_, i) => <SkeletonRow key={i} cols={8} />) :
                  report.length === 0
                    ? <tr><td colSpan={8} className="text-center py-12 text-dark-500">No report data</td></tr>
                    : report.map(r => (
                      <tr key={r._id}>
                        <td>
                          <p className="font-medium text-white">{r.name}</p>
                          <p className="text-xs text-dark-400 font-mono">{r.employeeId}</p>
                        </td>
                        <td className="text-dark-300">{r.department}</td>
                        <td><span className="badge badge-green">{r.present}</span></td>
                        <td><span className="badge badge-red">{r.absent}</span></td>
                        <td><span className="badge badge-yellow">{r.late}</span></td>
                        <td><span className="badge badge-purple">{r.halfDay}</span></td>
                        <td><span className="badge badge-blue">{r.onLeave}</span></td>
                        <td className="font-medium text-white">{r.total}</td>
                      </tr>
                    ))
                }
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Mark Attendance tab */}
      {tab === 'mark' && canMark && (
        <div className="card max-w-lg">
          <h2 className="font-semibold text-white mb-4">Mark Attendance</h2>
          <form onSubmit={handleMark} className="space-y-4">
            <div>
              <label className="label">Employee *</label>
              <select className="input" value={markForm.employee} onChange={e => setMarkForm({ ...markForm, employee: e.target.value })} required>
                <option value="">Select employee</option>
                {employees.map(e => <option key={e._id} value={e._id}>{e.name} ({e.employeeId})</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label">Date *</label>
                <input type="date" className="input" value={markForm.date} onChange={e => setMarkForm({ ...markForm, date: e.target.value })} required />
              </div>
              <div>
                <label className="label">Status *</label>
                <select className="input" value={markForm.status} onChange={e => setMarkForm({ ...markForm, status: e.target.value })}>
                  {['present', 'absent', 'late', 'half-day', 'on-leave'].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Check In</label>
                <input className="input" value={markForm.checkIn} onChange={e => setMarkForm({ ...markForm, checkIn: e.target.value })} placeholder="09:00 AM" />
              </div>
              <div>
                <label className="label">Check Out</label>
                <input className="input" value={markForm.checkOut} onChange={e => setMarkForm({ ...markForm, checkOut: e.target.value })} placeholder="06:00 PM" />
              </div>
            </div>
            <button type="submit" className="btn-primary w-full justify-center" disabled={marking}>
              {marking ? 'Marking...' : 'Mark Attendance'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
