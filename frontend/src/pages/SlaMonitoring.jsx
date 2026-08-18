import React, { useState, useEffect } from 'react';
import { Clock, ShieldAlert, AlertTriangle, CheckCircle, RefreshCw, Edit2 } from 'lucide-react';
import api from '../services/api';

export default function SlaMonitoring() {
  const [rules, setRules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingRule, setEditingRule] = useState(null);
  const [maxHours, setMaxHours] = useState('');
  const [warningHours, setWarningHours] = useState('');
  const [desc, setDesc] = useState('');

  const fetchRules = async () => {
    try {
      setLoading(true);
      const res = await api.get('/sla');
      setRules(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRules();
  }, []);

  const handleEdit = (rule) => {
    setEditingRule(rule);
    setMaxHours(rule.max_resolution_hours);
    setWarningHours(rule.escalation_warning_hours);
    setDesc(rule.description);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editingRule) return;
    try {
      await api.put(`/sla/${editingRule.id}`, {
        max_resolution_hours: parseInt(maxHours),
        escalation_warning_hours: parseInt(warningHours),
        description: desc
      });
      setEditingRule(null);
      fetchRules();
    } catch (e) {
      console.error(e);
    }
  };

  const handleReevaluate = async () => {
    try {
      await api.post('/sla/reevaluate');
      alert('SLA re-evaluation completed across all open complaints.');
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">SLA Management & Breach Rules</h1>
          <p className="text-sm text-slate-400">Configure resolution hours per priority and monitor real-time SLA thresholds.</p>
        </div>
        <button
          onClick={handleReevaluate}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl flex items-center gap-2 transition"
        >
          <RefreshCw className="w-4 h-4" /> Trigger SLA Re-evaluation
        </button>
      </div>

      {/* Rules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {rules.map((r) => (
          <div key={r.id} className="glass-card p-5 rounded-3xl border border-slate-800 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className={`badge-${r.priority.toLowerCase()}`}>{r.priority}</span>
                <button
                  onClick={() => handleEdit(r)}
                  className="p-1.5 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-800 transition"
                >
                  <Edit2 className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-1 mb-3">
                <div className="text-2xl font-extrabold text-white">{r.max_resolution_hours} Hours</div>
                <div className="text-xs text-amber-400 font-semibold">Warning at {r.escalation_warning_hours} Hours</div>
              </div>
              <p className="text-xs text-slate-400">{r.description}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Edit Rule Modal */}
      {editingRule && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-white">Edit {editingRule.priority} SLA Rule</h3>
            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Max Resolution Hours</label>
                <input
                  type="number"
                  required
                  value={maxHours}
                  onChange={(e) => setMaxHours(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Warning Warning Threshold (Hours)</label>
                <input
                  type="number"
                  required
                  value={warningHours}
                  onChange={(e) => setWarningHours(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-1">Description</label>
                <input
                  type="text"
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-100"
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingRule(null)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
