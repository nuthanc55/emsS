import { useState } from 'react';
import { User, Mail, Phone, Building2, Shield, Key, Loader2, Camera } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import api from '../../api/axios';
import toast from 'react-hot-toast';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [changingPwd, setChangingPwd] = useState(false);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword !== pwdForm.confirmPassword) {
      return toast.error('Passwords do not match');
    }
    if (pwdForm.newPassword.length < 6) {
      return toast.error('Password must be at least 6 characters');
    }
    setChangingPwd(true);
    try {
      await api.put('/auth/change-password', {
        currentPassword: pwdForm.currentPassword,
        newPassword: pwdForm.newPassword,
      });
      toast.success('Password changed successfully');
      setPwdForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change password');
    } finally {
      setChangingPwd(false);
    }
  };

  const roleBadge = {
    admin: 'bg-red-500/10 text-red-400',
    hr: 'bg-purple-500/10 text-purple-400',
    employee: 'bg-blue-500/10 text-blue-400',
  };

  const emp = user?.employee;

  return (
    <div className="animate-fade-in max-w-3xl">
      <h1 className="text-2xl font-bold text-white mb-6">My Profile</h1>

      {/* Profile header card */}
      <div className="card mb-4">
        <div className="flex items-center gap-6">
          <div className="relative group">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center text-3xl font-bold text-white">
              {user?.name?.charAt(0)?.toUpperCase()}
            </div>
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">{user?.name}</h2>
            <p className="text-dark-400 mb-2">{user?.email}</p>
            <div className="flex items-center gap-2">
              <span className={`badge ${roleBadge[user?.role]}`}>
                <Shield size={10} className="mr-1" /> {user?.role}
              </span>
              {emp?.designation && (
                <span className="badge badge-gray">{emp.designation}</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Employee details (if linked) */}
      {emp && (
        <div className="card mb-4">
          <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
            <User size={16} className="text-primary-400" /> Employee Details
          </h3>
          <div className="grid grid-cols-2 gap-4">
            {[
              [Mail, 'Email', emp.email || user?.email],
              [Phone, 'Phone', emp.phone || '—'],
              [Building2, 'Department', emp.department?.name || '—'],
              [User, 'Employee ID', emp.employeeId || '—'],
              [Key, 'Designation', emp.designation || '—'],
              [User, 'Status', emp.status || '—'],
            ].map(([Icon, label, value]) => (
              <div key={label} className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-dark-700 flex items-center justify-center shrink-0 mt-0.5">
                  <Icon size={14} className="text-dark-400" />
                </div>
                <div>
                  <p className="text-xs text-dark-400">{label}</p>
                  <p className="text-sm text-white font-medium capitalize">{value}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Change Password */}
      <div className="card">
        <h3 className="font-semibold text-white mb-4 flex items-center gap-2">
          <Key size={16} className="text-primary-400" /> Change Password
        </h3>
        <form onSubmit={handleChangePassword} className="space-y-4 max-w-sm">
          <div>
            <label className="label">Current Password</label>
            <input type="password" className="input" value={pwdForm.currentPassword}
              onChange={e => setPwdForm({ ...pwdForm, currentPassword: e.target.value })} required />
          </div>
          <div>
            <label className="label">New Password</label>
            <input type="password" className="input" value={pwdForm.newPassword}
              onChange={e => setPwdForm({ ...pwdForm, newPassword: e.target.value })} required minLength={6} />
          </div>
          <div>
            <label className="label">Confirm New Password</label>
            <input type="password" className="input" value={pwdForm.confirmPassword}
              onChange={e => setPwdForm({ ...pwdForm, confirmPassword: e.target.value })} required />
          </div>
          <button type="submit" className="btn-primary" disabled={changingPwd}>
            {changingPwd ? <Loader2 size={16} className="animate-spin" /> : <Key size={16} />}
            {changingPwd ? 'Updating...' : 'Change Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
