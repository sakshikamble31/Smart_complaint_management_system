import React, { useState, useEffect } from 'react';
import { Users, Building2, Tag, ShieldCheck, Settings as SettingsIcon, Plus, CheckCircle2 } from 'lucide-react';
import api from '../services/api';

export function UsersAdmin() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/users').then((res) => setUsers(res.data)).catch(console.error).finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">User Management</h1>
          <p className="text-sm text-slate-400">Manage enterprise user accounts, roles, and department affiliations.</p>
        </div>
      </div>

      <div className="glass-card rounded-3xl border border-slate-800 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-slate-500 animate-pulse">Loading users...</div>
        ) : (
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-900/80 text-slate-400 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4">User Name</th>
                <th className="py-3.5 px-4">Email</th>
                <th className="py-3.5 px-4">Role</th>
                <th className="py-3.5 px-4">Department</th>
                <th className="py-3.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-800/40 transition">
                  <td className="py-3.5 px-4 font-bold text-slate-100">{u.name}</td>
                  <td className="py-3.5 px-4 text-indigo-400">{u.email}</td>
                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-300 border border-indigo-500/30">
                      {u.role}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">{u.department_name || 'Global'}</td>
                  <td className="py-3.5 px-4">
                    <span className="text-emerald-400 font-semibold">Active</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export function DepartmentsAdmin() {
  const [departments, setDepartments] = useState([]);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [desc, setDesc] = useState('');

  const fetchDepts = () => api.get('/departments').then((res) => setDepartments(res.data)).catch(console.error);

  useEffect(() => {
    fetchDepts();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await api.post('/departments', { name, code, description: desc });
      setName('');
      setCode('');
      setDesc('');
      fetchDepts();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-white tracking-tight">Departments Management</h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 glass-card p-6 rounded-3xl border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-white uppercase">Add Department</h3>
          <form onSubmit={handleCreate} className="space-y-3">
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Department Name"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-100"
            />
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Code (e.g. FIN, IT)"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-100"
            />
            <textarea
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Description"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-100"
            />
            <button type="submit" className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl">
              Create Department
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 glass-card p-6 rounded-3xl border border-slate-800">
          <h3 className="text-sm font-bold text-white uppercase mb-4">Existing Departments</h3>
          <div className="space-y-3">
            {departments.map((d) => (
              <div key={d.id} className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-100">{d.name} ({d.code})</h4>
                  <p className="text-[11px] text-slate-400">{d.description}</p>
                </div>
                <span className="text-xs text-indigo-400 font-semibold">{d.categories?.length || 0} Categories</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function CategoriesAdmin() {
  const [categories, setCategories] = useState([]);
  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data)).catch(console.error);
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-white tracking-tight">Category Rules</h1>
      <div className="glass-card p-6 rounded-3xl border border-slate-800">
        <div className="space-y-3">
          {categories.map((c) => (
            <div key={c.id} className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-100">{c.name}</h4>
                <p className="text-[11px] text-slate-400">{c.description}</p>
              </div>
              <span className="text-xs font-bold text-amber-400">{c.default_sla_hours}h SLA</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AuditLogsAdmin() {
  const [logs, setLogs] = useState([]);
  useEffect(() => {
    api.get('/audit-logs').then((res) => setLogs(res.data)).catch(console.error);
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-white tracking-tight">System Audit Trail</h1>
      <div className="glass-card rounded-3xl border border-slate-800 overflow-hidden">
        <table className="w-full text-left text-xs text-slate-300">
          <thead className="bg-slate-900/80 text-slate-400 uppercase font-semibold text-[10px] border-b border-slate-800">
            <tr>
              <th className="py-3 px-4">Timestamp</th>
              <th className="py-3 px-4">User</th>
              <th className="py-3 px-4">Action</th>
              <th className="py-3 px-4">Entity</th>
              <th className="py-3 px-4">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {logs.map((l) => (
              <tr key={l.id} className="hover:bg-slate-800/40">
                <td className="py-3 px-4 text-slate-400">{new Date(l.timestamp).toLocaleString()}</td>
                <td className="py-3 px-4 font-semibold text-slate-200">{l.user_name}</td>
                <td className="py-3 px-4 font-bold text-indigo-400">{l.action}</td>
                <td className="py-3 px-4">{l.entity_type} #{l.entity_id}</td>
                <td className="py-3 px-4 text-slate-300">{l.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function Settings() {
  return (
    <div className="space-y-6 max-w-4xl">
      <h1 className="text-2xl font-extrabold text-white tracking-tight">System Settings</h1>
      <div className="glass-card p-6 rounded-3xl border border-slate-800 space-y-6">
        <div>
          <h3 className="text-sm font-bold text-white mb-1">AI Engine Configuration</h3>
          <p className="text-xs text-slate-400">Google Gemini API model gemini-2.5-flash with local heuristic fallback</p>
          <div className="mt-3 p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs font-semibold text-emerald-400 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" /> Operational: Heuristic & Gemini AI Dual Mode Active
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800">
          <h3 className="text-sm font-bold text-white mb-1">Vector Store Engine</h3>
          <p className="text-xs text-slate-400">FAISS / Scikit-Learn TF-IDF vector similarity indexed in ./vector_store</p>
        </div>
      </div>
    </div>
  );
}
