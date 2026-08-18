import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText, Clock, AlertTriangle, CheckCircle2, TrendingUp, TrendingDown,
  Building2, ArrowUpRight, ShieldAlert, Sparkles, Filter, ChevronRight, Activity
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell
} from 'recharts';
import api from '../services/api';

const COLORS = ['#6366f1', '#38bdf8', '#34d399', '#f59e0b', '#f43f5e', '#8b5cf6', '#ec4899', '#10b981', '#06b6d4'];
const SENTIMENT_COLORS = { Positive: '#10b981', Neutral: '#94a3b8', Negative: '#f43f5e' };

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [recentComplaints, setRecentComplaints] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        setLoading(true);
        const [analyticsRes, complaintsRes] = await Promise.all([
          api.get('/analytics/dashboard'),
          api.get('/complaints?limit=8')
        ]);
        setData(analyticsRes.data);
        setRecentComplaints(complaintsRes.data.slice(0, 8));
      } catch (err) {
        console.error('Failed to load dashboard:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-64 bg-slate-850 rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-28 bg-slate-900 rounded-2xl border border-slate-800" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-80 bg-slate-900 rounded-2xl border border-slate-800" />
          <div className="lg:col-span-4 h-80 bg-slate-900 rounded-2xl border border-slate-800" />
        </div>
      </div>
    );
  }

  const kpis = [
    { label: 'Total Complaints', value: data?.total || 0, change: '+12.4%', icon: FileText, color: 'text-indigo-400', bg: 'bg-indigo-500/10' },
    { label: 'Open', value: data?.open || 0, change: '-4.1%', icon: Clock, color: 'text-sky-400', bg: 'bg-sky-500/10' },
    { label: 'In Progress', value: data?.in_progress || 0, change: '+8.2%', icon: Activity, color: 'text-amber-400', bg: 'bg-amber-500/10' },
    { label: 'Resolved', value: data?.resolved || 0, change: '+18.6%', icon: CheckCircle2, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    { label: 'SLA Breached', value: data?.sla_breached || 0, change: '-2.3%', icon: ShieldAlert, color: 'text-rose-400', bg: 'bg-rose-500/10' },
    { label: 'Avg Resolution', value: `${data?.avg_resolution_hours || 0} hrs`, change: '-1.5h', icon: TrendingUp, color: 'text-purple-400', bg: 'bg-purple-500/10' },
  ];

  const categoryData = data?.by_category || [];
  const totalCategoryCount = categoryData.reduce((sum, item) => sum + item.count, 0) || 1;

  return (
    <div className="space-y-8 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2">
            Executive Analytics Dashboard <Sparkles className="w-5 h-5 text-indigo-400" />
          </h1>
          <p className="text-sm text-slate-400">Real-time operational complaint metrics, AI predictions, and SLA compliance.</p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/complaints/new"
            className="px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white text-xs font-semibold rounded-xl shadow-lg shadow-indigo-600/30 flex items-center gap-2 transition"
          >
            + Create Complaint
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <div key={idx} className="glass-card glass-card-hover p-4 rounded-2xl border border-slate-800 flex flex-col justify-between min-h-[110px]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-slate-400 leading-tight uppercase tracking-wider">{kpi.label}</span>
                <div className={`p-2 rounded-xl shrink-0 ${kpi.bg} ${kpi.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="flex items-baseline justify-between mt-2">
                <span className="text-xl font-extrabold text-white tracking-tight">{kpi.value}</span>
                <span className="text-[10px] font-bold text-emerald-400 flex items-center shrink-0">
                  <TrendingUp className="w-3 h-3 mr-0.5" /> {kpi.change}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Grid Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Complaint Trend Chart */}
        <div className="lg:col-span-7 xl:col-span-8 glass-card p-6 rounded-3xl border border-slate-800 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-100">Complaint Volume Trend</h3>
              <p className="text-xs text-slate-400">Daily submission volume over time</p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.trends || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.4} />
                <XAxis dataKey="created_date" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '12px', color: '#fff' }} />
                <Area type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorCount)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Complaints by Category */}
        <div className="lg:col-span-5 xl:col-span-4 glass-card p-6 rounded-3xl border border-slate-800 flex flex-col">
          <h3 className="text-base font-bold text-slate-100">By Category</h3>
          <p className="text-xs text-slate-400 mb-4">Distribution across issue categories</p>
          
          <div className="flex flex-col sm:flex-row items-center gap-4 flex-1">
            {/* Pie Graphic */}
            <div className="w-40 h-40 shrink-0 relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="count"
                    nameKey="category"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={68}
                    paddingAngle={3}
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '12px', fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-lg font-extrabold text-white">{data?.total || 0}</span>
                <span className="text-[9px] uppercase font-bold text-slate-400">Complaints</span>
              </div>
            </div>

            {/* Custom Structured Legend List */}
            <div className="flex-1 max-h-48 overflow-y-auto space-y-2 pr-1 text-xs w-full">
              {categoryData.map((cat, idx) => {
                const pct = ((cat.count / totalCategoryCount) * 100).toFixed(1);
                return (
                  <div key={idx} className="flex items-center justify-between text-slate-300">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                      <span className="truncate text-slate-300 text-xs font-medium">{cat.category}</span>
                    </div>
                    <span className="font-bold text-slate-200 ml-2 shrink-0">{pct}%</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Charts Grid Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Department Workload Bar Chart */}
        <div className="lg:col-span-6 glass-card p-6 rounded-3xl border border-slate-800">
          <h3 className="text-base font-bold text-slate-100 mb-1">Department Workload</h3>
          <p className="text-xs text-slate-400 mb-4">Total complaints assigned per department</p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data?.by_department || []} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.4} />
                <XAxis dataKey="department" stroke="#94a3b8" fontSize={10} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', borderColor: '#334155', borderRadius: '12px' }} />
                <Bar dataKey="total" fill="#38bdf8" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sentiment Analysis Breakdown */}
        <div className="lg:col-span-6 glass-card p-6 rounded-3xl border border-slate-800 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-100 mb-1">Customer Sentiment Analysis</h3>
            <p className="text-xs text-slate-400 mb-4">AI Sentiment breakdown extracted from complaints</p>
            <div className="grid grid-cols-3 gap-4 my-4">
              {(data?.sentiment_distribution || []).map((s, idx) => (
                <div key={idx} className="p-4 rounded-2xl bg-slate-900/80 border border-slate-800 text-center">
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{s.sentiment}</span>
                  <p className="text-2xl font-extrabold mt-1" style={{ color: SENTIMENT_COLORS[s.sentiment] || '#fff' }}>
                    {s.count}
                  </p>
                </div>
              ))}
            </div>
          </div>
          <div>
            <div className="flex justify-between text-xs text-slate-400 mb-1.5 font-medium">
              <span>Sentiment Volume Split</span>
              <span>100% Total Ratio</span>
            </div>
            <div className="w-full bg-slate-900 rounded-full h-3 overflow-hidden flex">
              {(data?.sentiment_distribution || []).map((s, idx) => {
                const total = data?.total || 1;
                const pct = (s.count / total) * 100;
                return (
                  <div
                    key={idx}
                    style={{ width: `${pct}%`, backgroundColor: SENTIMENT_COLORS[s.sentiment] || '#fff' }}
                    className="h-full transition-all"
                    title={`${s.sentiment}: ${s.count} (${pct.toFixed(1)}%)`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Complaints Data Table */}
      <div className="glass-card p-6 rounded-3xl border border-slate-800">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-base font-bold text-slate-100">Recent Complaints</h3>
            <p className="text-xs text-slate-400">Latest issues submitted across departments</p>
          </div>
          <Link to="/complaints" className="text-xs text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1">
            View All Complaints <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-900/80 text-slate-400 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 whitespace-nowrap">Tracking ID</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Subject</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Department</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Priority</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
                <th className="py-3.5 px-4 whitespace-nowrap">SLA Status</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Created Date</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {recentComplaints.map((c) => (
                <tr key={c.id} className="hover:bg-slate-800/40 transition">
                  <td className="py-3.5 px-4 font-bold text-indigo-400 whitespace-nowrap">{c.tracking_number}</td>
                  <td className="py-3.5 px-4 font-medium text-slate-100 max-w-xs truncate">{c.title}</td>
                  <td className="py-3.5 px-4 whitespace-nowrap">{c.department_name || 'Unassigned'}</td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className={`badge-${c.priority.toLowerCase()}`}>{c.priority}</span>
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className={`badge-${c.status.toLowerCase().replace(/\s+/g, '-')}`}>{c.status}</span>
                  </td>
                  <td className="py-3.5 px-4 whitespace-nowrap">
                    <span className={c.sla_status === 'Breached' ? 'sla-breached' : c.sla_status === 'At Risk' ? 'sla-risk' : 'sla-within'}>
                      {c.sla_status}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-slate-400 whitespace-nowrap">{new Date(c.created_at).toLocaleDateString()}</td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <Link
                      to={`/complaints/${c.id}`}
                      className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 inline-flex items-center transition"
                    >
                      <ArrowUpRight className="w-4 h-4" />
                    </Link>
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
