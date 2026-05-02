import { useEffect, useState } from 'react';
import { Users, Building2, CalendarCheck, FileText, DollarSign, TrendingUp, Clock } from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import api from '../../api/axios';
import { SkeletonCard } from '../../components/ui/Skeleton';

const COLORS = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#ef4444'];

const StatCard = ({ icon: Icon, label, value, sub, color }) => (
  <div className="stat-card">
    <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
      <Icon size={22} className="text-white" />
    </div>
    <div>
      <p className="text-dark-400 text-sm">{label}</p>
      <p className="text-2xl font-bold text-white">{value ?? '—'}</p>
      {sub && <p className="text-xs text-dark-500 mt-0.5">{sub}</p>}
    </div>
  </div>
);

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/dashboard/stats')
      .then(({ data }) => setData(data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const attendanceChart = data?.monthlyAttendance?.map((d) => ({
    date: d._id.slice(5), present: d.present, absent: d.absent,
  })) || [];

  const deptChart = data?.deptDistribution?.map((d, i) => ({
    name: d.name, value: d.count, color: COLORS[i % COLORS.length],
  })) || [];

  if (loading) {
    return (
      <div>
        <h1 className="text-2xl font-bold text-white mb-6">Dashboard</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-6">
          {[...Array(5)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    );
  }

  const { stats, recentEmployees } = data || {};

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Dashboard</h1>
          <p className="text-dark-400 text-sm mt-0.5">Welcome back! Here's what's happening.</p>
        </div>
        <div className="flex items-center gap-2 text-dark-400 text-sm">
          <Clock size={14} />
          {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-6">
        <StatCard icon={Users} label="Total Employees" value={stats?.totalEmployees} color="bg-primary-600" sub="Active" />
        <StatCard icon={Building2} label="Departments" value={stats?.totalDepartments} color="bg-purple-600" />
        <StatCard icon={CalendarCheck} label="Present Today" value={stats?.presentToday} sub={`${stats?.attendanceRate}% rate`} color="bg-emerald-600" />
        <StatCard icon={FileText} label="Pending Leaves" value={stats?.pendingLeaves} color="bg-amber-600" sub="Needs approval" />
        <StatCard icon={DollarSign} label="Monthly Payroll" value={`₹${((stats?.monthlyPayroll || 0) / 100000).toFixed(1)}L`} color="bg-rose-600" sub="This month" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Attendance Bar Chart */}
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-white">Monthly Attendance</h2>
            <span className="badge badge-blue">{monthNames[new Date().getMonth()]}</span>
          </div>
          {attendanceChart.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={attendanceChart} barGap={4}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="date" tick={{ fill: '#64748b', fontSize: 11 }} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, color: '#fff' }}
                />
                <Bar dataKey="present" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Present" />
                <Bar dataKey="absent" fill="#ef4444" radius={[4, 4, 0, 0]} name="Absent" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex items-center justify-center text-dark-500">No attendance data yet</div>
          )}
        </div>

        {/* Department Pie Chart */}
        <div className="card">
          <h2 className="font-semibold text-white mb-4">Department Distribution</h2>
          {deptChart.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={deptChart} cx="50%" cy="50%" innerRadius={55} outerRadius={80}
                  dataKey="value" nameKey="name" paddingAngle={3}>
                  {deptChart.map((entry, i) => (
                    <Cell key={i} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 8, color: '#fff' }} />
                <Legend wrapperStyle={{ fontSize: 12, color: '#94a3b8' }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[220px] flex items-center justify-center text-dark-500">No data</div>
          )}
        </div>
      </div>

      {/* Recent Employees */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-white">Recent Employees</h2>
          <a href="/employees" className="text-xs text-primary-400 hover:text-primary-300 transition-colors">View all →</a>
        </div>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>ID</th>
                <th>Department</th>
                <th>Designation</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {(recentEmployees || []).map((emp) => (
                <tr key={emp._id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center text-xs font-semibold text-white shrink-0">
                        {emp.name.charAt(0)}
                      </div>
                      <span className="font-medium text-white">{emp.name}</span>
                    </div>
                  </td>
                  <td className="text-dark-400 font-mono text-xs">{emp.employeeId}</td>
                  <td>{emp.department?.name || '—'}</td>
                  <td className="text-dark-300">{emp.designation}</td>
                  <td>
                    <span className={`badge ${emp.status === 'active' ? 'badge-green' : 'badge-gray'}`}>
                      {emp.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
