import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  FileText, Clock, Bot, Sparkles, Send, CheckCircle2, AlertTriangle, ShieldAlert,
  User, MessageSquare, Copy, Check, ChevronRight, Lock, Eye, Building2, MapPin, Mail
} from 'lucide-react';
import api from '../services/api';

export default function ComplaintDetails() {
  const { id } = useParams();
  const [complaint, setComplaint] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Comment State
  const [commentText, setCommentText] = useState('');
  const [isInternal, setIsInternal] = useState(false);
  const [submittingComment, setSubmittingComment] = useState(false);

  // Status Change State
  const [newStatus, setNewStatus] = useState('');
  const [statusNotes, setStatusNotes] = useState('');

  // AI Response Draft State
  const [aiDraft, setAiDraft] = useState('');
  const [generatingDraft, setGeneratingDraft] = useState(false);
  const [copiedDraft, setCopiedDraft] = useState(false);

  const fetchComplaintDetails = async () => {
    try {
      setLoading(true);
      const [cmpRes, simRes] = await Promise.all([
        api.get(`/complaints/${id}`),
        api.get(`/complaints/${id}/similar`)
      ]);
      setComplaint(cmpRes.data);
      setNewStatus(cmpRes.data.status);
      setSimilar(simRes.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaintDetails();
  }, [id]);

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    setSubmittingComment(true);
    try {
      await api.post(`/complaints/${id}/comments`, {
        content: commentText,
        is_internal: isInternal
      });
      setCommentText('');
      fetchComplaintDetails();
    } catch (e) {
      console.error(e);
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleUpdateStatus = async () => {
    try {
      await api.put(`/complaints/${id}`, {
        status: newStatus,
        notes: statusNotes
      });
      setStatusNotes('');
      fetchComplaintDetails();
    } catch (e) {
      console.error(e);
    }
  };

  const handleGenerateAiDraft = async () => {
    setGeneratingDraft(true);
    try {
      const res = await api.post('/ai/suggest-response', {
        complaint_id: parseInt(id),
        agent_notes: statusNotes
      });
      setAiDraft(res.data.suggested_response);
    } catch (e) {
      console.error(e);
    } finally {
      setGeneratingDraft(false);
    }
  };

  const handleCopyDraft = () => {
    navigator.clipboard.writeText(aiDraft);
    setCopiedDraft(true);
    setTimeout(() => setCopiedDraft(false), 2000);
  };

  if (loading || !complaint) {
    return <div className="p-12 text-center text-slate-500 animate-pulse">Loading complaint details...</div>;
  }

  const workflowSteps = ['Open', 'In Progress', 'Escalated', 'Resolved', 'Closed'];
  const currentStepIdx = workflowSteps.indexOf(complaint.status);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 glass-card p-6 rounded-3xl border border-slate-800">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-xl font-extrabold text-indigo-400">{complaint.tracking_number}</span>
            <span className={`badge-${complaint.priority.toLowerCase()}`}>{complaint.priority}</span>
            <span className={complaint.sla_status === 'Breached' ? 'sla-breached' : 'sla-within'}>{complaint.sla_status}</span>
          </div>
          <h1 className="text-xl font-bold text-white mb-1">{complaint.title}</h1>
          <p className="text-xs text-slate-400">Submitted on {new Date(complaint.created_at).toLocaleString()}</p>
        </div>

        {/* Status Workflow Action */}
        <div className="flex items-center gap-3 bg-slate-900/90 p-3 rounded-2xl border border-slate-800">
          <select
            value={newStatus}
            onChange={(e) => setNewStatus(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl py-2 px-3 text-xs text-slate-200 font-semibold focus:outline-none focus:border-indigo-500"
          >
            {workflowSteps.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <button
            onClick={handleUpdateStatus}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl transition shadow-md shadow-indigo-600/30"
          >
            Update Status
          </button>
        </div>
      </div>

      {/* Visual Workflow Timeline */}
      <div className="glass-card p-6 rounded-3xl border border-slate-800">
        <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Resolution Workflow Timeline</h3>
        <div className="flex items-center justify-between relative">
          <div className="absolute left-0 right-0 top-1/2 -translate-y-1/2 h-1 bg-slate-800 z-0" />
          {workflowSteps.map((step, idx) => {
            const isDone = idx <= currentStepIdx;
            const isCurrent = idx === currentStepIdx;
            return (
              <div key={step} className="relative z-10 flex flex-col items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs transition-all ${
                    isCurrent
                      ? 'bg-indigo-600 text-white ring-4 ring-indigo-500/20 shadow-lg shadow-indigo-500/40'
                      : isDone
                      ? 'bg-emerald-500 text-white'
                      : 'bg-slate-900 border border-slate-800 text-slate-500'
                  }`}
                >
                  {isDone ? <CheckCircle2 className="w-5 h-5" /> : idx + 1}
                </div>
                <span className={`text-xs font-semibold mt-2 ${isCurrent ? 'text-indigo-400' : isDone ? 'text-slate-200' : 'text-slate-500'}`}>
                  {step}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Grid Layout: Left Details + Right AI Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Section: Details & Discussion */}
        <div className="lg:col-span-7 space-y-6">
          {/* Main Description */}
          <div className="glass-card p-6 rounded-3xl border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Complaint Details</h3>
            <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">{complaint.description}</p>
            
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-800/80 text-xs">
              <div>
                <span className="text-slate-500 block">Department</span>
                <span className="font-semibold text-slate-200">{complaint.department_name || 'Unassigned'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Category</span>
                <span className="font-semibold text-slate-200">{complaint.category_name || 'General'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Customer Email</span>
                <span className="font-semibold text-indigo-400 truncate block">{complaint.creator_email}</span>
              </div>
            </div>
          </div>

          {/* Conversation & Internal Notes Thread */}
          <div className="glass-card p-6 rounded-3xl border border-slate-800 space-y-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
                <MessageSquare className="w-4 h-4 text-indigo-400" /> Discussion Thread & Notes
              </h3>
            </div>

            {/* Comments List */}
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {complaint.comments.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-6">No comments added yet.</p>
              ) : (
                complaint.comments.map((c) => (
                  <div
                    key={c.id}
                    className={`p-4 rounded-2xl border ${
                      c.is_internal
                        ? 'bg-amber-500/10 border-amber-500/30'
                        : 'bg-slate-900/60 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs text-slate-200">{c.user_name}</span>
                        <span className="px-2 py-0.5 rounded text-[10px] bg-slate-800 text-slate-400 font-medium">
                          {c.user_role}
                        </span>
                        {c.is_internal && (
                          <span className="px-2 py-0.5 rounded text-[10px] bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30 flex items-center gap-1">
                            <Lock className="w-3 h-3" /> Internal Note
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-500">{new Date(c.created_at).toLocaleString()}</span>
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">{c.content}</p>
                  </div>
                ))
              )}
            </div>

            {/* Add Comment Form */}
            <form onSubmit={handleAddComment} className="space-y-3 pt-2">
              <textarea
                required
                rows={3}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Type a message or response..."
                className="w-full bg-slate-950 border border-slate-800 rounded-2xl p-3 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2 text-xs text-amber-400 cursor-pointer font-medium">
                  <input
                    type="checkbox"
                    checked={isInternal}
                    onChange={(e) => setIsInternal(e.target.checked)}
                    className="rounded bg-slate-950 border-slate-800 text-amber-500 focus:ring-0"
                  />
                  Mark as Internal Staff Note
                </label>
                <button
                  type="submit"
                  disabled={submittingComment}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 transition shadow-md shadow-indigo-600/30"
                >
                  <Send className="w-3.5 h-3.5" /> Post Comment
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* Right Section: AI Intelligence Side Panel */}
        <div className="lg:col-span-5 space-y-6">
          {/* AI Intelligence Drawer */}
          <div className="glass-card p-6 rounded-3xl border border-indigo-500/30 bg-gradient-to-b from-indigo-950/40 via-slate-900 to-slate-900 space-y-4">
            <div className="flex items-center justify-between border-b border-indigo-500/20 pb-3">
              <span className="font-bold text-sm text-slate-100 flex items-center gap-2">
                <Bot className="w-5 h-5 text-indigo-400" /> AI Complaint Intelligence
              </span>
              <span className="text-[10px] text-emerald-400 font-semibold px-2 py-0.5 bg-emerald-500/10 rounded-full border border-emerald-500/30">
                {(complaint.ai_confidence * 100).toFixed(0)}% AI Confidence
              </span>
            </div>

            {/* AI Summarization */}
            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">AI Executive Summary</span>
              <p className="text-xs text-slate-300 leading-relaxed">{complaint.summary || 'Summary unavailable'}</p>
            </div>

            {/* AI Sentiment & Root Cause */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Sentiment</span>
                <span className={`text-xs font-bold mt-1 block ${complaint.sentiment === 'Negative' ? 'text-rose-400' : 'text-slate-200'}`}>
                  {complaint.sentiment || 'Neutral'}
                </span>
              </div>
              <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">SLA Deadline</span>
                <span className="text-xs font-bold text-indigo-300 mt-1 block">
                  {complaint.sla_deadline ? new Date(complaint.sla_deadline).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                </span>
              </div>
            </div>

            {/* AI Recommended Next Action */}
            <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
              <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider">Recommended Next Action</span>
              <p className="text-xs text-indigo-200 leading-relaxed">{complaint.recommended_action}</p>
            </div>

            {/* Suggested Response Generator */}
            <div className="pt-2">
              <button
                onClick={handleGenerateAiDraft}
                disabled={generatingDraft}
                className="w-full py-2.5 bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 text-xs font-semibold rounded-xl flex items-center justify-center gap-2 transition"
              >
                <Sparkles className="w-4 h-4 text-indigo-400" />
                {generatingDraft ? 'Generating Gemini Response Draft...' : 'Generate AI Response Draft'}
              </button>

              {aiDraft && (
                <div className="mt-3 p-3.5 rounded-2xl bg-slate-950 border border-indigo-500/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Generated Reply Draft</span>
                    <button
                      onClick={handleCopyDraft}
                      className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 font-semibold"
                    >
                      {copiedDraft ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedDraft ? 'Copied!' : 'Copy'}
                    </button>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">{aiDraft}</p>
                </div>
              )}
            </div>
          </div>

          {/* Similar Complaints Vector Widget */}
          <div className="glass-card p-6 rounded-3xl border border-slate-800 space-y-4">
            <h3 className="text-xs font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400" /> Similar Historical Complaints
            </h3>
            {similar.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-4">No vector-matched similar complaints found.</p>
            ) : (
              <div className="space-y-2.5">
                {similar.map((sim) => (
                  <div key={sim.id} className="p-3 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-indigo-500/40 transition">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-bold text-xs text-indigo-400">{sim.tracking_number}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-500/10 text-emerald-400 font-bold border border-emerald-500/30">
                        {sim.similarity_score}% match
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-200 line-clamp-1">{sim.title}</p>
                    <p className="text-[11px] text-slate-400 mt-1 italic">Resolution: {sim.resolution}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
