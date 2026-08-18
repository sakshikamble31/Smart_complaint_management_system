import React, { useState, useEffect } from 'react';
import { BarChart3, Download, Database, Layers, Sparkles, ShieldAlert, CheckCircle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import api from '../services/api';

const COLORS = ['#10b981', '#f59e0b', '#f43f5e', '#6366f1', '#38bdf8'];

export default function Analytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        const res = await api.get('/analytics/dashboard');
        setData(res.data);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  const handleExportPowerBiCsv = () => {
    window.open('/api/analytics/powerbi/export-csv', '_blank');
  };

  if (loading || !data) {
    return <div className="p-12 text-center text-slate-500 animate-pulse">Loading analytics engine...</div>;
  }

  const slaData = data.sla_compliance || [];
  const totalSlaCount = slaData.reduce((sum, item) => sum + item.count, 0) || 1;

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2">
            Advanced Complaint Analytics & Power BI Data Hub <Sparkles className="w-5 h-5 text-indigo-400" />
          </h1>
          <p className="text-sm text-slate-400">Pandas & NumPy data transformations with ready-to-ingest Power BI dataset pipelines.</p>
        </div>
        <button
          onClick={handleExportPowerBiCsv}
          className="px-4 py-2.5 bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-500 hover:to-emerald-600 text-white font-semibold text-xs rounded-xl shadow-lg shadow-emerald-600/30 flex items-center gap-2 transition"
        >
          <Download className="w-4 h-4" /> Download Power BI Dataset (.CSV)
        </button>
      </div>

      {/* Resolution Funnel */}
      <div className="glass-card p-6 rounded-3xl border border-slate-800">
        <h3 className="text-base font-bold text-slate-100 mb-1">Resolution Funnel Pipeline</h3>
        <p className="text-xs text-slate-400 mb-6">Stage-by-stage complaint progression through operational resolution phases</p>
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
          {(data.resolution_funnel || []).map((stage, idx) => (
            <div key={idx} className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 text-center relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-indigo-500" style={{ opacity: 1 - idx * 0.18 }} />
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">{stage.stage}</span>
              <p className="text-2xl font-extrabold text-indigo-400 mt-2">{stage.count}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Department SLA & Workload Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 xl:col-span-8 glass-card p-6 rounded-3xl border border-slate-800">
          <h3 className="text-base font-bold text-slate-100 mb-1">Department Resolution Speed (Avg Hours)</h3>
          <p className="text-xs text-slate-400 mb-4">Average resolution hours calculated via Pandas</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.by_department || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.4} />
                <XAxis dataKey="department" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '12px' }} />
                <Bar dataKey="avg_res_hours" fill="#8b5cf6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* SLA Breakdown */}
        <div className="lg:col-span-5 xl:col-span-4 glass-card p-6 rounded-3xl border border-slate-800 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-100 mb-1">SLA Compliance Breakdown</h3>
            <p className="text-xs text-slate-400 mb-4">Operational SLA status distribution</p>
          </div>

          <div className="flex items-center gap-4 flex-1 my-2">
            <div className="w-36 h-36 shrink-0 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={slaData} dataKey="count" nameKey="sla_status" cx="50%" cy="50%" innerRadius={38} outerRadius={58} paddingAngle={3}>
                    {slaData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-base font-extrabold text-white">{data.total}</span>
                <span className="text-[9px] uppercase font-bold text-slate-400">Total</span>
              </div>
            </div>

            <div className="flex-1 space-y-2 text-xs">
              {slaData.map((s, idx) => {
                const pct = ((s.count / totalSlaCount) * 100).toFixed(1);
                return (
                  <div key={idx} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                      <span className="text-slate-300 font-medium">{s.sla_status}</span>
                    </div>
                    <span className="font-bold text-slate-200">{pct}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Power BI Integration Hub */}
      <div className="glass-card p-6 lg:p-8 rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950/40 via-slate-900 to-slate-950 space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-2xl bg-indigo-600/20 text-indigo-400 border border-indigo-500/30">
            <Database className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Power BI Connection Hub</h3>
            <p className="text-xs text-slate-400">Connect Power BI Desktop or Power BI Service directly to live complaint analytics endpoints.</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
            <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider block mb-1">REST API Connector URL</span>
            <code className="text-xs text-slate-200 bg-slate-900 px-3 py-1.5 rounded-lg block overflow-x-auto select-all">
              {window.location.origin}/api/analytics/powerbi/dataset
            </code>
          </div>
          <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800">
            <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider block mb-1">Direct CSV Export URL</span>
            <code className="text-xs text-slate-200 bg-slate-900 px-3 py-1.5 rounded-lg block overflow-x-auto select-all">
              {window.location.origin}/api/analytics/powerbi/export-csv
            </code>
          </div>
        </div>
      </div>
    </div>
  );
}
