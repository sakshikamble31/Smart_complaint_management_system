import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sparkles, UploadCloud, Bot, ShieldCheck, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import api from '../services/api';

export default function CreateComplaint() {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [priority, setPriority] = useState('');
  const [location, setLocation] = useState('');
  const [contactInfo, setContactInfo] = useState('');
  const [files, setFiles] = useState([]);

  const [departments, setDepartments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [aiPreview, setAiPreview] = useState(null);
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/departments').then((res) => setDepartments(res.data)).catch(console.error);
  }, []);

  useEffect(() => {
    if (departmentId) {
      api.get(`/categories?department_id=${departmentId}`).then((res) => setCategories(res.data)).catch(console.error);
    } else {
      setCategories([]);
    }
  }, [departmentId]);

  // Run AI live preview when title or description changes (with debounce)
  useEffect(() => {
    if (title.length > 5 && description.length > 15) {
      const timer = setTimeout(() => {
        setAiAnalyzing(true);
        api.post('/ai/analyze', { title, description })
          .then((res) => setAiPreview(res.data))
          .catch(console.error)
          .finally(() => setAiAnalyzing(false));
      }, 600);
      return () => clearTimeout(timer);
    }
  }, [title, description]);

  const handleFileDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files) {
      setFiles(Array.from(e.dataTransfer.files));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const payload = {
        title,
        description,
        department_id: departmentId ? parseInt(departmentId) : null,
        category_id: categoryId ? parseInt(categoryId) : null,
        priority: priority || null,
        location,
        contact_info: contactInfo
      };

      const res = await api.post('/complaints', payload);
      navigate(`/complaints/${res.data.id}`);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to submit complaint.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2">
          Submit New Complaint <Sparkles className="w-5 h-5 text-indigo-400" />
        </h1>
        <p className="text-sm text-slate-400">Describe your issue. ResolveAI automatically classifies priority and assigns the right team.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Main Form */}
        <div className="lg:col-span-7 glass-card p-6 lg:p-8 rounded-3xl border border-slate-800">
          {error && (
            <div className="mb-6 p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm font-medium">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase mb-2">Complaint Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Double deduction on SaaS monthly subscription invoice"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 px-4 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase mb-2">Detailed Description *</label>
              <textarea
                required
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Please describe what happened, steps to reproduce, or any relevant details..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 px-4 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-2">Department (Optional)</label>
                <select
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 px-3 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 transition"
                >
                  <option value="">Auto-Assign via AI</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>{d.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-2">Category (Optional)</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 px-3 text-sm text-slate-100 focus:outline-none focus:border-indigo-500 transition"
                >
                  <option value="">Auto-Classify via AI</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-2">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 px-3 text-sm text-slate-100 focus:outline-none focus:border-indigo-500"
                >
                  <option value="">Auto-Predict</option>
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                  <option value="Critical">Critical</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-2">Location</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. San Francisco, CA"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 px-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 uppercase mb-2">Contact Info</label>
                <input
                  type="text"
                  value={contactInfo}
                  onChange={(e) => setContactInfo(e.target.value)}
                  placeholder="Email / Phone"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 px-3 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Drag and Drop File Upload */}
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase mb-2">Attachments (Images, PDF, Receipts)</label>
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleFileDrop}
                className="border-2 border-dashed border-slate-800 hover:border-indigo-500/50 bg-slate-950/60 rounded-2xl p-6 text-center cursor-pointer transition"
              >
                <UploadCloud className="w-8 h-8 text-indigo-400 mx-auto mb-2" />
                <p className="text-xs text-slate-300 font-medium">Drag & drop files here, or browse</p>
                <p className="text-[10px] text-slate-500 mt-1">Supports PNG, JPG, PDF up to 10MB</p>
              </div>
              {files.length > 0 && (
                <div className="mt-2 space-y-1">
                  {files.map((f, i) => (
                    <div key={i} className="text-xs text-indigo-400 font-medium flex items-center gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5" /> {f.name} ({(f.size / 1024).toFixed(1)} KB)
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-semibold text-sm rounded-xl shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 transition disabled:opacity-50 mt-6"
            >
              {loading ? 'Analyzing & Submitting...' : <>Submit Complaint <ArrowRight className="w-4 h-4" /></>}
            </button>
          </form>
        </div>

        {/* Live AI Analysis Preview Side Panel */}
        <div className="lg:col-span-5 space-y-6">
          <div className="glass-card p-6 rounded-3xl border border-indigo-500/30 bg-gradient-to-b from-indigo-950/40 via-slate-900 to-slate-900">
            <div className="flex items-center justify-between mb-4">
              <span className="px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-semibold border border-indigo-500/30 inline-flex items-center gap-1.5">
                <Bot className="w-4 h-4 text-indigo-400" /> Live AI Analysis Preview
              </span>
              {aiAnalyzing && <span className="text-xs text-indigo-400 font-medium animate-pulse">Analyzing...</span>}
            </div>

            {aiPreview ? (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-slate-500 text-[10px] uppercase font-semibold block">Predicted Category</span>
                    <span className="text-slate-100 font-bold text-sm block mt-0.5">{aiPreview.category}</span>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                    <span className="text-slate-500 text-[10px] uppercase font-semibold block">Predicted Priority</span>
                    <span className={`badge-${aiPreview.priority.toLowerCase()} mt-1 inline-block`}>{aiPreview.priority}</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-slate-500 text-[10px] uppercase font-semibold block">Customer Sentiment</span>
                  <span className={`font-bold mt-0.5 block ${aiPreview.sentiment === 'Negative' ? 'text-rose-400' : 'text-slate-200'}`}>
                    {aiPreview.sentiment}
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-slate-500 text-[10px] uppercase font-semibold block">AI Summary</span>
                  <p className="text-slate-300 mt-1 leading-relaxed">{aiPreview.summary}</p>
                </div>

                <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                  <span className="text-slate-500 text-[10px] uppercase font-semibold block">Recommended Next Action</span>
                  <p className="text-indigo-300 mt-1 leading-relaxed">{aiPreview.recommended_action}</p>
                </div>
              </div>
            ) : (
              <div className="text-center py-10 text-slate-500">
                <Bot className="w-10 h-10 mx-auto mb-2 opacity-30" />
                <p className="text-xs">Type your complaint title and description to preview Gemini AI classification & SLA prediction.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
