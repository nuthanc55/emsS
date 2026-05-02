import { useState, useEffect, useCallback } from 'react';
import { Plus, Search, Pencil, Trash2, Download, ChevronLeft, ChevronRight, Eye } from 'lucide-react';
import api from '../../api/axios';
import Modal from '../../components/ui/Modal';
import SkeletonRow from '../../components/ui/Skeleton';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const STATUSES = ['active', 'inactive', 'on-leave'];
const GENDERS = ['male', 'female', 'other'];

const emptyForm = {
  name: '', email: '', phone: '', department: '', designation: '',
  salary: '', joinDate: '', gender: 'male', address: '', role: 'employee',
};

function EmployeeForm({ form, setForm, departments, onSubmit, loading, isEdit }) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label">Full Name *</label>
          <input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
        </div>
        <div>
          <label className="label">Email *</label>
          <input type="email" className="input" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required disabled={isEdit} />
        </div>
        <div>
          <label className="label">Phone</label>
          <input className="input" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} />
        </div>
        <div>
          <label className="label">Department *</label>
          <select className="input" value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} required>
            <option value="">Select department</option>
            {departments.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Designation *</label>
          <input className="input" value={form.designation} onChange={e => setForm({ ...form, designation: e.target.value })} required />
        </div>
        <div>
          <label className="label">Salary (₹) *</label>
          <input type="number" className="input" value={form.salary} onChange={e => setForm({ ...form, salary: e.target.value })} required />
        </div>
        <div>
          <label className="label">Join Date *</label>
          <input type="date" className="input" value={form.joinDate} onChange={e => setForm({ ...form, joinDate: e.target.value })} required />
        </div>
        <div>
          <label className="label">Gender</label>
          <select className="input" value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })}>
            {GENDERS.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        </div>
        {!isEdit && (
          <div>
            <label className="label">System Role</label>
            <select className="input" value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
              {['employee', 'hr', 'admin'].map(r => <option key={r} value={r}>{r}</option>)}
            </select>
          </div>
        )}
        <div className={!isEdit ? '' : 'col-span-2'}>
          <label className="label">Address</label>
          <input className="input" value={form.address} onChange={e => setForm({ ...form, address: e.target.value })} />
        </div>
      </div>
      <div className="flex gap-3 pt-2">
        <button type="submit" className="btn-primary flex-1 justify-center" disabled={loading}>
          {loading ? 'Saving...' : (isEdit ? 'Update Employee' : 'Add Employee')}
        </button>
      </div>
      {!isEdit && (
        <p className="text-xs text-dark-400 text-center">Default password will be the Employee ID (e.g. EMP0001)</p>
      )}
    </form>
  );
}

export default function Employees() {
  const { user } = useAuth();
  const canEdit = ['admin', 'hr'].includes(user?.role);
  const canDelete = user?.role === 'admin';

  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterDept, setFilterDept] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [showAdd, setShowAdd] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showView, setShowView] = useState(false);
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page, limit: 10 });
      if (search) params.set('search', search);
      if (filterDept) params.set('department', filterDept);
      if (filterStatus) params.set('status', filterStatus);
      const { data } = await api.get(`/employees?${params}`);
      setEmployees(data.employees);
      setTotalPages(data.pages);
      setTotal(data.total);
    } catch { toast.error('Failed to fetch employees'); }
    finally { setLoading(false); }
  }, [page, search, filterDept, filterStatus]);

  useEffect(() => { fetchEmployees(); }, [fetchEmployees]);
  useEffect(() => { api.get('/departments').then(({ data }) => setDepartments(data.departments)); }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.post('/employees', form);
      toast.success(`Employee added! Default password: ${data.defaultPassword}`);
      setShowAdd(false);
      setForm(emptyForm);
      fetchEmployees();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to add employee'); }
    finally { setSaving(false); }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put(`/employees/${selectedEmp._id}`, form);
      toast.success('Employee updated');
      setShowEdit(false);
      fetchEmployees();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to update'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (emp) => {
    if (!confirm(`Delete ${emp.name}? This cannot be undone.`)) return;
    try {
      await api.delete(`/employees/${emp._id}`);
      toast.success('Employee deleted');
      fetchEmployees();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to delete'); }
  };

  const openEdit = (emp) => {
    setSelectedEmp(emp);
    setForm({
      name: emp.name, email: emp.email, phone: emp.phone || '',
      department: emp.department?._id || '', designation: emp.designation,
      salary: emp.salary, joinDate: emp.joinDate?.slice(0, 10) || '',
      gender: emp.gender || 'male', address: emp.address || '', role: 'employee',
    });
    setShowEdit(true);
  };

  const exportCSV = () => {
    const headers = ['ID', 'Name', 'Email', 'Department', 'Designation', 'Salary', 'Status'];
    const rows = employees.map(e => [
      e.employeeId, e.name, e.email, e.department?.name, e.designation, e.salary, e.status,
    ]);
    const csv = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = 'employees.csv'; a.click();
  };

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Employees</h1>
          <p className="text-dark-400 text-sm mt-0.5">{total} total employees</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={exportCSV}><Download size={16} />Export CSV</button>
          {canEdit && <button className="btn-primary" onClick={() => { setForm(emptyForm); setShowAdd(true); }}><Plus size={16} />Add Employee</button>}
        </div>
      </div>

      {/* Filters */}
      <div className="card mb-4">
        <div className="flex flex-wrap gap-3">
          <div className="flex items-center gap-2 bg-dark-700 border border-dark-600 rounded-xl px-3 py-2 flex-1 min-w-48">
            <Search size={15} className="text-dark-400" />
            <input
              className="bg-transparent text-sm text-white placeholder-dark-400 outline-none flex-1"
              placeholder="Search by name, ID, email..."
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(1); }}
            />
          </div>
          <select className="input w-44" value={filterDept} onChange={e => { setFilterDept(e.target.value); setPage(1); }}>
            <option value="">All Departments</option>
            {departments.map(d => <option key={d._id} value={d._id}>{d.name}</option>)}
          </select>
          <select className="input w-36" value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }}>
            <option value="">All Status</option>
            {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="card p-0">
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Employee</th><th>ID</th><th>Department</th>
                <th>Designation</th><th>Salary</th><th>Status</th>
                {canEdit && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {loading ? [...Array(5)].map((_, i) => <SkeletonRow key={i} cols={canEdit ? 7 : 6} />) :
                employees.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-12 text-dark-500">No employees found</td></tr>
                ) : employees.map(emp => (
                  <tr key={emp._id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center text-xs font-semibold text-white shrink-0">
                          {emp.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium text-white">{emp.name}</p>
                          <p className="text-xs text-dark-400">{emp.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="font-mono text-xs text-dark-400">{emp.employeeId}</td>
                    <td>{emp.department?.name || '—'}</td>
                    <td className="text-dark-300">{emp.designation}</td>
                    <td className="font-medium">₹{emp.salary?.toLocaleString('en-IN')}</td>
                    <td>
                      <span className={`badge ${emp.status === 'active' ? 'badge-green' : emp.status === 'on-leave' ? 'badge-yellow' : 'badge-gray'}`}>
                        {emp.status}
                      </span>
                    </td>
                    {canEdit && (
                      <td>
                        <div className="flex items-center gap-2">
                          <button onClick={() => { setSelectedEmp(emp); setShowView(true); }} className="p-1.5 rounded-lg hover:bg-dark-700 text-dark-400 hover:text-white transition-colors"><Eye size={15} /></button>
                          <button onClick={() => openEdit(emp)} className="p-1.5 rounded-lg hover:bg-dark-700 text-dark-400 hover:text-primary-400 transition-colors"><Pencil size={15} /></button>
                          {canDelete && <button onClick={() => handleDelete(emp)} className="p-1.5 rounded-lg hover:bg-dark-700 text-dark-400 hover:text-red-400 transition-colors"><Trash2 size={15} /></button>}
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              }
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-dark-700">
            <p className="text-sm text-dark-400">Page {page} of {totalPages}</p>
            <div className="flex gap-2">
              <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className="btn-secondary py-1.5 px-3 disabled:opacity-40">
                <ChevronLeft size={15} />
              </button>
              <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)} className="btn-secondary py-1.5 px-3 disabled:opacity-40">
                <ChevronRight size={15} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add Modal */}
      <Modal isOpen={showAdd} onClose={() => setShowAdd(false)} title="Add New Employee" size="lg">
        <EmployeeForm form={form} setForm={setForm} departments={departments} onSubmit={handleAdd} loading={saving} isEdit={false} />
      </Modal>

      {/* Edit Modal */}
      <Modal isOpen={showEdit} onClose={() => setShowEdit(false)} title="Edit Employee" size="lg">
        <EmployeeForm form={form} setForm={setForm} departments={departments} onSubmit={handleEdit} loading={saving} isEdit={true} />
      </Modal>

      {/* View Modal */}
      <Modal isOpen={showView} onClose={() => setShowView(false)} title="Employee Details">
        {selectedEmp && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center text-2xl font-bold text-white">
                {selectedEmp.name.charAt(0)}
              </div>
              <div>
                <h3 className="text-lg font-semibold text-white">{selectedEmp.name}</h3>
                <p className="text-dark-400 text-sm">{selectedEmp.designation}</p>
                <span className={`badge mt-1 ${selectedEmp.status === 'active' ? 'badge-green' : 'badge-gray'}`}>{selectedEmp.status}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              {[
                ['Employee ID', selectedEmp.employeeId],
                ['Email', selectedEmp.email],
                ['Phone', selectedEmp.phone || '—'],
                ['Department', selectedEmp.department?.name],
                ['Salary', `₹${selectedEmp.salary?.toLocaleString('en-IN')}`],
                ['Join Date', selectedEmp.joinDate ? new Date(selectedEmp.joinDate).toLocaleDateString('en-IN') : '—'],
                ['Gender', selectedEmp.gender],
                ['Address', selectedEmp.address || '—'],
              ].map(([label, val]) => (
                <div key={label} className="bg-dark-700/50 rounded-xl p-3">
                  <p className="text-xs text-dark-400 mb-1">{label}</p>
                  <p className="text-sm text-white font-medium">{val}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
