import { useState, useEffect, useCallback } from 'react';
import { DollarSign, Zap, FileText, BarChart2, Printer } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../../api/axios';
import Modal from '../../components/ui/Modal';
import SkeletonRow from '../../components/ui/Skeleton';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const STATUS_BADGE = { draft: 'badge-gray', generated: 'badge-blue', paid: 'badge-green' };

function PayslipModal({ payroll, onClose }) {
  if (!payroll) return null;
  const emp = payroll.employee || {};
  const dept = emp.department?.name || '—';
  const monthName = MONTHS[(payroll.month || 1) - 1];

  const printPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(20);
    doc.text('PAYSLIP', 105, 20, { align: 'center' });
    doc.setFontSize(12);
    doc.text(`${monthName} ${payroll.year}`, 105, 28, { align: 'center' });
    doc.setFontSize(10);
    doc.text(`Employee: ${emp.name}`, 14, 45);
    doc.text(`ID: ${emp.employeeId}`, 14, 52);
    doc.text(`Designation: ${emp.designation}`, 14, 59);
    doc.text(`Department: ${dept}`, 14, 66);
    doc.text(`Working Days: ${payroll.workingDays} | Present Days: ${payroll.presentDays}`, 14, 73);

    autoTable(doc, {
      startY: 82,
      head: [['Earnings', 'Amount (₹)', 'Deductions', 'Amount (₹)']],
      body: [
        ['Base Salary', payroll.baseSalary?.toLocaleString('en-IN'), 'Provident Fund', payroll.deductions?.pf?.toFixed(0)],
        ['HRA', payroll.allowances?.hra?.toFixed(0), 'Income Tax', payroll.deductions?.tax?.toFixed(0)],
        ['Transport Allowance', payroll.allowances?.transport, 'Other Deductions', payroll.deductions?.other],
        ['Medical Allowance', payroll.allowances?.medical, '', ''],
        ['Other Allowances', payroll.allowances?.other, '', ''],
        [{ content: 'Gross Salary', styles: { fontStyle: 'bold' } }, { content: `₹${payroll.grossSalary?.toLocaleString('en-IN')}`, styles: { fontStyle: 'bold' } }, { content: 'Net Pay', styles: { fontStyle: 'bold' } }, { content: `₹${payroll.netPay?.toLocaleString('en-IN')}`, styles: { fontStyle: 'bold' } }],
      ],
      styles: { fontSize: 9 },
    });
    doc.save(`payslip_${emp.employeeId}_${monthName}_${payroll.year}.pdf`);
  };

  return (
    <div className="space-y-4">
      <div className="bg-dark-700/50 rounded-xl p-4">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center font-bold text-white">{emp.name?.charAt(0)}</div>
          <div>
            <p className="font-semibold text-white">{emp.name}</p>
            <p className="text-xs text-dark-400">{emp.designation} · {dept}</p>
          </div>
          <div className="ml-auto text-right">
            <p className="text-xs text-dark-400">{monthName} {payroll.year}</p>
            <p className="text-xs text-dark-400">Working: {payroll.workingDays}d | Present: {payroll.presentDays}d</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <p className="text-xs font-semibold text-emerald-400 uppercase tracking-wide mb-2">Earnings</p>
          {[
            ['Base Salary', payroll.baseSalary],
            ['HRA', payroll.allowances?.hra],
            ['Transport', payroll.allowances?.transport],
            ['Medical', payroll.allowances?.medical],
            ['Other', payroll.allowances?.other],
          ].map(([label, val]) => (
            <div key={label} className="flex justify-between text-sm">
              <span className="text-dark-400">{label}</span>
              <span className="text-white">₹{(+val || 0).toLocaleString('en-IN')}</span>
            </div>
          ))}
          <div className="flex justify-between text-sm font-semibold pt-2 border-t border-dark-700">
            <span className="text-white">Gross Salary</span>
            <span className="text-emerald-400">₹{payroll.grossSalary?.toLocaleString('en-IN')}</span>
          </div>
        </div>
        <div className="space-y-2">
          <p className="text-xs font-semibold text-red-400 uppercase tracking-wide mb-2">Deductions</p>
          {[
            ['Provident Fund', payroll.deductions?.pf],
            ['Income Tax', payroll.deductions?.tax],
            ['Other', payroll.deductions?.other],
          ].map(([label, val]) => (
            <div key={label} className="flex justify-between text-sm">
              <span className="text-dark-400">{label}</span>
              <span className="text-white">₹{(+val || 0).toLocaleString('en-IN')}</span>
            </div>
          ))}
          <div className="flex justify-between text-sm font-semibold pt-2 border-t border-dark-700 mt-[52px]">
            <span className="text-white">Total Deductions</span>
            <span className="text-red-400">₹{((payroll.grossSalary || 0) - (payroll.netPay || 0)).toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>

      <div className="bg-primary-600/10 border border-primary-500/20 rounded-xl p-4 flex items-center justify-between">
        <div>
          <p className="text-sm text-dark-400">Net Pay</p>
          <p className="text-2xl font-bold text-white">₹{payroll.netPay?.toLocaleString('en-IN')}</p>
        </div>
        <span className={`badge ${STATUS_BADGE[payroll.status]}`}>{payroll.status}</span>
      </div>

      <button onClick={printPDF} className="btn-secondary w-full justify-center">
        <Printer size={15} /> Download PDF Payslip
      </button>
    </div>
  );
}

export default function Payroll() {
  const { user } = useAuth();
  const canGenerate = ['admin', 'hr'].includes(user?.role);

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [payrolls, setPayrolls] = useState([]);
  const [overview, setOverview] = useState([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [tab, setTab] = useState('records');
  const [showPayslip, setShowPayslip] = useState(false);
  const [selectedPayroll, setSelectedPayroll] = useState(null);
  const [workingDays, setWorkingDays] = useState(26);

  const fetchPayrolls = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/payroll?month=${month}&year=${year}&limit=50`);
      setPayrolls(data.payrolls);
    } catch { toast.error('Failed to load payroll'); }
    finally { setLoading(false); }
  }, [month, year]);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/payroll/overview?year=${year}`);
      setOverview(data.overview);
    } catch {}
    finally { setLoading(false); }
  }, [year]);

  useEffect(() => {
    if (tab === 'records') fetchPayrolls();
    if (tab === 'overview') fetchOverview();
  }, [tab, fetchPayrolls, fetchOverview]);

  const handleGenerate = async () => {
    if (!confirm(`Generate payroll for all active employees for ${MONTHS[month-1]} ${year}?`)) return;
    setGenerating(true);
    try {
      const { data } = await api.post('/payroll', { month, year, workingDays });
      toast.success(`${data.message}`);
      fetchPayrolls();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to generate'); }
    finally { setGenerating(false); }
  };

  const overviewChart = overview.map(o => ({
    month: MONTHS[o._id - 1]?.slice(0, 3), netPay: o.totalNetPay, employees: o.employeeCount,
  }));

  return (
    <div className="animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Payroll</h1>
          <p className="text-dark-400 text-sm mt-0.5">{payrolls.length} records for {MONTHS[month-1]} {year}</p>
        </div>
        {canGenerate && (
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 bg-dark-800 border border-dark-700 rounded-xl px-3 py-2 text-sm text-dark-300">
              <span>Working days:</span>
              <input type="number" value={workingDays} onChange={e => setWorkingDays(+e.target.value)} className="bg-transparent w-10 text-white outline-none text-center" min={1} max={31} />
            </div>
            <button className="btn-primary" onClick={handleGenerate} disabled={generating}>
              <Zap size={15} /> {generating ? 'Generating...' : 'Generate Payroll'}
            </button>
          </div>
        )}
      </div>

      {/* Month/Year selector */}
      <div className="flex items-center gap-2 mb-4">
        {[{ key: 'records', label: 'Records' }, { key: 'overview', label: 'Annual Overview' }].map(t => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${tab === t.key ? 'bg-primary-600 text-white' : 'bg-dark-800 border border-dark-700 text-dark-300 hover:text-white'}`}>
            {t.label}
          </button>
        ))}
        {tab === 'records' && (
          <>
            <select className="input w-36 ml-2" value={month} onChange={e => setMonth(+e.target.value)}>
              {MONTHS.map((m, i) => <option key={i} value={i+1}>{m}</option>)}
            </select>
            <select className="input w-24" value={year} onChange={e => setYear(+e.target.value)}>
              {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </>
        )}
      </div>

      {tab === 'records' && (
        <div className="card p-0">
          <div className="table-container">
            <table className="table">
              <thead>
                <tr><th>Employee</th><th>Base Salary</th><th>Gross</th><th>Deductions</th><th>Net Pay</th><th>Status</th><th>Payslip</th></tr>
              </thead>
              <tbody>
                {loading ? [...Array(5)].map((_, i) => <SkeletonRow key={i} cols={7} />) :
                  payrolls.length === 0
                    ? <tr><td colSpan={7} className="text-center py-12 text-dark-500">No payroll records. Click "Generate Payroll" to create.</td></tr>
                    : payrolls.map(p => (
                      <tr key={p._id}>
                        <td>
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center text-xs font-bold text-white shrink-0">
                              {p.employee?.name?.charAt(0)}
                            </div>
                            <div>
                              <p className="font-medium text-white">{p.employee?.name}</p>
                              <p className="text-xs text-dark-400">{p.employee?.designation}</p>
                            </div>
                          </div>
                        </td>
                        <td className="font-medium">₹{p.baseSalary?.toLocaleString('en-IN')}</td>
                        <td className="text-emerald-400 font-medium">₹{p.grossSalary?.toLocaleString('en-IN')}</td>
                        <td className="text-red-400">₹{((p.grossSalary || 0) - (p.netPay || 0)).toLocaleString('en-IN')}</td>
                        <td className="font-bold text-white">₹{p.netPay?.toLocaleString('en-IN')}</td>
                        <td><span className={`badge ${STATUS_BADGE[p.status]}`}>{p.status}</span></td>
                        <td>
                          <button onClick={() => { setSelectedPayroll(p); setShowPayslip(true); }}
                            className="p-1.5 rounded-lg hover:bg-dark-700 text-dark-400 hover:text-white transition-colors">
                            <FileText size={15} />
                          </button>
                        </td>
                      </tr>
                    ))
                }
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'overview' && (
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white">Annual Payroll Overview — {year}</h2>
            <select className="input w-24" value={year} onChange={e => setYear(+e.target.value)}>
              {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          {overviewChart.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={overviewChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="month" tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={v => `₹${(v/1000).toFixed(0)}K`} />
                <Tooltip
                  contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, color: '#fff' }}
                  formatter={v => [`₹${v.toLocaleString('en-IN')}`, 'Net Pay']}
                />
                <Bar dataKey="netPay" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Net Pay" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-64 flex items-center justify-center text-dark-500">No payroll data for {year}</div>
          )}
        </div>
      )}

      <Modal isOpen={showPayslip} onClose={() => setShowPayslip(false)} title="Payslip" size="lg">
        <PayslipModal payroll={selectedPayroll} onClose={() => setShowPayslip(false)} />
      </Modal>
    </div>
  );
}
