import React, { useState, useEffect } from 'react';
import { BookOpen, UploadCloud, Trash2, FileText, CheckCircle2, RefreshCw } from 'lucide-react';
import api from '../services/api';

export default function KnowledgeBase() {
  const [documents, setDocuments] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);

  // Upload modal state
  const [title, setTitle] = useState('');
  const [departmentId, setDepartmentId] = useState('');
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  const fetchDocs = async () => {
    try {
      setLoading(true);
      const [docRes, deptRes] = await Promise.all([
        api.get('/knowledge'),
        api.get('/departments')
      ]);
      setDocuments(docRes.data);
      setDepartments(deptRes.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocs();
  }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!title || !file) return;
    setUploading(true);

    try {
      const formData = new FormData();
      formData.append('title', title);
      if (departmentId) formData.append('department_id', departmentId);
      formData.append('file', file);

      await api.post('/knowledge/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setTitle('');
      setFile(null);
      setDepartmentId('');
      fetchDocs();
    } catch (e) {
      console.error(e);
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this document from the vector store?')) return;
    try {
      await api.delete(`/knowledge/${id}`);
      fetchDocs();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight">Knowledge Base & RAG Documents</h1>
          <p className="text-sm text-slate-400">Upload SOPs, procedures, and documentation to index into the FAISS vector database.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Upload Form */}
        <div className="lg:col-span-5 glass-card p-6 rounded-3xl border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
            <UploadCloud className="w-4 h-4 text-indigo-400" /> Index New Knowledge SOP
          </h3>

          <form onSubmit={handleUpload} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase mb-1.5">Document Title *</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Billing Refund & Escalation SOP 2026"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 px-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase mb-1.5">Department Scope</label>
              <select
                value={departmentId}
                onChange={(e) => setDepartmentId(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl py-2.5 px-3 text-xs text-slate-100 focus:outline-none focus:border-indigo-500"
              >
                <option value="">Global SOP (All Departments)</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 uppercase mb-1.5">Document File (PDF, DOCX, TXT, CSV) *</label>
              <input
                type="file"
                required
                accept=".pdf,.docx,.txt,.csv"
                onChange={(e) => setFile(e.target.files[0])}
                className="w-full text-xs text-slate-400 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-indigo-600 file:text-white hover:file:bg-indigo-500 cursor-pointer"
              />
            </div>

            <button
              type="submit"
              disabled={uploading || !title || !file}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs rounded-xl shadow-lg shadow-indigo-600/30 flex items-center justify-center gap-2 transition disabled:opacity-50 mt-2"
            >
              {uploading ? 'Extracting Text & Indexing Vector Chunks...' : 'Upload & Vector Index'}
            </button>
          </form>
        </div>

        {/* Document List */}
        <div className="lg:col-span-7 glass-card p-6 rounded-3xl border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-slate-100 uppercase tracking-wider flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-indigo-400" /> Vector-Indexed SOP Library
          </h3>

          {loading ? (
            <div className="p-8 text-center text-slate-500 animate-pulse">Loading indexed documents...</div>
          ) : documents.length === 0 ? (
            <div className="p-8 text-center text-slate-500">No SOP documents uploaded yet.</div>
          ) : (
            <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
              {documents.map((doc) => (
                <div key={doc.id} className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-200">{doc.title}</h4>
                      <p className="text-[11px] text-slate-400">
                        {doc.department_name} • {doc.chunk_count} Chunks • <span className="text-emerald-400 font-semibold">{doc.status}</span>
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => handleDelete(doc.id)}
                    className="p-2 text-slate-500 hover:text-rose-400 rounded-lg hover:bg-slate-800 transition"
                    title="Delete Document"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
