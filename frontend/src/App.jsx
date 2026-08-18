import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';

import Login from './pages/Login';
import Register from './pages/Register';
import AppLayout from './components/layout/AppLayout';
import Dashboard from './pages/Dashboard';
import Complaints from './pages/Complaints';
import CreateComplaint from './pages/CreateComplaint';
import ComplaintDetails from './pages/ComplaintDetails';
import MyComplaints from './pages/MyComplaints';
import AiAssistant from './pages/AiAssistant';
import KnowledgeBase from './pages/KnowledgeBase';
import Analytics from './pages/Analytics';
import SlaMonitoring from './pages/SlaMonitoring';
import { UsersAdmin, DepartmentsAdmin, CategoriesAdmin, AuditLogsAdmin, Settings } from './pages/AdminPages';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  if (loading) return <div className="h-screen bg-slate-950 flex items-center justify-center text-slate-500">Loading ResolveAI...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
};

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="complaints" element={<Complaints />} />
            <Route path="complaints/new" element={<CreateComplaint />} />
            <Route path="complaints/:id" element={<ComplaintDetails />} />
            <Route path="my-complaints" element={<MyComplaints />} />
            <Route path="ai-assistant" element={<AiAssistant />} />
            <Route path="knowledge-base" element={<KnowledgeBase />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="sla-rules" element={<SlaMonitoring />} />
            
            {/* Admin Suites */}
            <Route path="admin/users" element={<UsersAdmin />} />
            <Route path="admin/departments" element={<DepartmentsAdmin />} />
            <Route path="admin/categories" element={<CategoriesAdmin />} />
            <Route path="admin/audit-logs" element={<AuditLogsAdmin />} />
            <Route path="settings" element={<Settings />} />
          </Route>

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
