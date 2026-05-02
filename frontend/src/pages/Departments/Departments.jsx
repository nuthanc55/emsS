import { useState, useEffect } from 'react';
import { Plus, Pencil, Trash2, Users, Building2 } from 'lucide-react';
import api from '../../api/axios';
import Modal from '../../components/ui/Modal';
import { SkeletonCard } from '../../components/ui/Skeleton';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';

const emptyForm = { name: '', description: '', head: '' };

export default function Departments() {
  const { user } = useAuth();
  const canEdit = ['admin', 'hr'].includes(user?.role);

  const [departments, setDepartments] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [isEdit, setIsEdit] = useState(false);
  const [selectedDept, setSelectedDept] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchDepts = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/departments');
      setDepartments(data.departments);
    } catch { toast.error('Failed to load departments'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchDepts(); }, []);
  useEffect(() => {
    api.get('/employees?limit=100').then(({ data }) => setEmployees(data.employees));
  }, []);

  const openAdd = () => { setForm(emptyForm); setIsEdit(false); setShowModal(true); };
  const openEdit = (dept) => {
    setSelectedDept(dept);
    setForm({ name: dept.name, description: dept.description || '', head: dept.head?._id || '' });
    setIsEdit(true);
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (isEdit) {
        await api.put(`/departments/${selectedDept._id}`, form);
        toast.success('Department updated');
      } else {
        await api.post('/departments', form);
        toast.success('Department created');
      }
      setShowModal(false);
      fetchDepts();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to save'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (dept) => {
    if (!confirm(`Delete "${dept.name}" department?`)) return;
    try {
      await api.delete(`/departments/${dept._id}`);
      toast.success('Department deleted');
      fetchDepts();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to delete'); }
  };

  const deptColors = ['from-primary-500 to-primary-700', 'from-purple-500 to-purple-700',
    'from-emerald-500 to-emerald-700', 'from-amber-500 to-amber-700', 'from-rose-500 to-rose-700'];

  return (
    <div className="animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Departments</h1>
          <p className="text-dark-400 text-sm mt-0.5">{departments.length} departments</p>
        </div>
        {canEdit && (
          <button className="btn-primary" onClick={openAdd}>
            <Plus size={16} /> New Department
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading
          ? [...Array(5)].map((_, i) => <SkeletonCard key={i} />)
          : departments.map((dept, i) => (
            <div key={dept._id} className="card-hover group">
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${deptColors[i % deptColors.length]} flex items-center justify-center mb-4`}>
                <Building2 size={22} className="text-white" />
              </div>
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-semibold text-white mb-1">{dept.name}</h3>
                  {dept.description && <p className="text-dark-400 text-sm mb-3">{dept.description}</p>}
                </div>
                {canEdit && (
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={() => openEdit(dept)} className="p-1.5 rounded-lg hover:bg-dark-700 text-dark-400 hover:text-white transition-colors">
                      <Pencil size={14} />
                    </button>
                    <button onClick={() => handleDelete(dept)} className="p-1.5 rounded-lg hover:bg-dark-700 text-dark-400 hover:text-red-400 transition-colors">
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-4 mt-3 pt-3 border-t border-dark-700">
                <div className="flex items-center gap-2 text-dark-400 text-sm">
                  <Users size={14} />
                  <span>{dept.employeeCount || 0} employees</span>
                </div>
                {dept.head && (
                  <div className="flex items-center gap-2 text-dark-400 text-sm">
                    <div className="w-5 h-5 rounded-full bg-primary-600 flex items-center justify-center text-xs text-white font-semibold">
                      {dept.head.name?.charAt(0)}
                    </div>
                    <span>{dept.head.name}</span>
                  </div>
                )}
              </div>
            </div>
          ))
        }
      </div>

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={isEdit ? 'Edit Department' : 'New Department'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Department Name *</label>
            <input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input resize-none" rows={3} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>
          <div>
            <label className="label">Department Head</label>
            <select className="input" value={form.head} onChange={e => setForm({ ...form, head: e.target.value })}>
              <option value="">Select head (optional)</option>
              {employees.map(e => <option key={e._id} value={e._id}>{e.name} ({e.employeeId})</option>)}
            </select>
          </div>
          <button type="submit" className="btn-primary w-full justify-center" disabled={saving}>
            {saving ? 'Saving...' : (isEdit ? 'Update Department' : 'Create Department')}
          </button>
        </form>
      </Modal>
    </div>
  );
}
