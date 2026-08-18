import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, FileText, PlusCircle, Bot, BookOpen, BarChart3, Clock, Bell,
  Users, Building2, Tag, ShieldCheck, Settings, LogOut, ChevronRight, Menu, X, Sparkles, UserCheck
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import NotificationDrawer from './NotificationDrawer';
import api from '../../services/api';

export default function AppLayout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [wsConnected, setWsConnected] = useState(false);

  useEffect(() => {
    const fetchUnread = async () => {
      try {
        const res = await api.get('/notifications');
        setUnreadCount(res.data.unread_count || 0);
      } catch (e) {}
    };
    fetchUnread();
    const interval = setInterval(fetchUnread, 30000);
    return () => clearInterval(interval);
  }, []);

  // WebSocket Connection setup
  useEffect(() => {
    const token = localStorage.getItem('token');
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}/ws?token=${token}`;
    
    let ws;
    try {
      ws = new WebSocket(wsUrl);
      ws.onopen = () => setWsConnected(true);
      ws.onclose = () => setWsConnected(false);
      ws.onerror = () => setWsConnected(false);
      ws.onmessage = (evt) => {
        setUnreadCount((prev) => prev + 1);
      };
    } catch (e) {}

    return () => {
      if (ws) ws.close();
    };
  }, []);

  const role = user?.role || 'Customer';

  const navItems = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, roles: ['Admin', 'DepartmentManager', 'SupportAgent', 'Customer'] },
    { label: 'All Complaints', path: '/complaints', icon: FileText, roles: ['Admin', 'DepartmentManager', 'SupportAgent'] },
    { label: 'My Complaints', path: '/my-complaints', icon: FileText, roles: ['Customer'] },
    { label: 'Submit Complaint', path: '/complaints/new', icon: PlusCircle, roles: ['Admin', 'DepartmentManager', 'SupportAgent', 'Customer'] },
    { label: 'AI RAG Assistant', path: '/ai-assistant', icon: Bot, roles: ['Admin', 'DepartmentManager', 'SupportAgent', 'Customer'] },
    { label: 'Knowledge Base', path: '/knowledge-base', icon: BookOpen, roles: ['Admin', 'DepartmentManager', 'SupportAgent'] },
    { label: 'Analytics Hub', path: '/analytics', icon: BarChart3, roles: ['Admin', 'DepartmentManager', 'SupportAgent'] },
    { label: 'SLA Monitoring', path: '/sla-rules', icon: Clock, roles: ['Admin', 'DepartmentManager', 'SupportAgent'] },
    
    // Admin only
    { label: 'User Management', path: '/admin/users', icon: Users, roles: ['Admin'] },
    { label: 'Departments', path: '/admin/departments', icon: Building2, roles: ['Admin'] },
    { label: 'Categories', path: '/admin/categories', icon: Tag, roles: ['Admin'] },
    { label: 'Audit Logs', path: '/admin/audit-logs', icon: ShieldCheck, roles: ['Admin'] },
    { label: 'Settings', path: '/settings', icon: Settings, roles: ['Admin', 'DepartmentManager', 'SupportAgent', 'Customer'] },
  ];

  const filteredNav = navItems.filter(item => item.roles.includes(role));

  return (
    <div className="flex h-screen bg-slate-950 text-slate-100 overflow-hidden">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? 'w-64' : 'w-20'
        } bg-slate-900 border-r border-slate-800 transition-all duration-300 flex flex-col z-30`}
      >
        {/* Brand */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-slate-800 bg-slate-900/90">
          <Link to="/dashboard" className="flex items-center gap-3 overflow-hidden">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 via-indigo-500 to-sky-400 flex items-center justify-center shadow-lg shadow-indigo-500/20 shrink-0">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            {sidebarOpen && (
              <div className="truncate">
                <span className="font-bold text-base bg-gradient-to-r from-white via-slate-100 to-indigo-200 bg-clip-text text-transparent block truncate">
                  ResolveAI
                </span>
                <span className="text-[10px] text-indigo-400 font-semibold tracking-wider uppercase block">
                  Smart Management
                </span>
              </div>
            )}
          </Link>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>

        {/* User Role Card */}
        {sidebarOpen && (
          <div className="p-3 mx-3 my-3 rounded-xl bg-slate-850 border border-slate-800/80 flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-bold shrink-0">
              {user?.name?.[0] || 'U'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-200 truncate">{user?.name}</p>
              <span className="inline-block px-2 py-0.5 mt-0.5 rounded text-[10px] font-medium bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                {role}
              </span>
            </div>
          </div>
        )}

        {/* Navigation items */}
        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
          {filteredNav.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  active
                    ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-md shadow-indigo-600/30'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
                title={!sidebarOpen ? item.label : undefined}
              >
                <Icon className={`w-5 h-5 ${active ? 'text-white' : 'text-slate-400'}`} />
                {sidebarOpen && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        {/* Logout Footer */}
        <div className="p-3 border-t border-slate-800">
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-rose-400 hover:bg-rose-500/10 transition"
          >
            <LogOut className="w-5 h-5" />
            {sidebarOpen && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Top Header Bar */}
        <header className="h-16 bg-slate-900/80 backdrop-blur-md border-b border-slate-800 px-6 flex items-center justify-between gap-4 z-20">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-sm text-slate-400">
            <span className="font-semibold text-slate-200">ResolveAI</span>
            <ChevronRight className="w-4 h-4 text-slate-600" />
            <span className="capitalize text-indigo-400 font-medium">
              {location.pathname.split('/')[1] || 'Dashboard'}
            </span>
          </div>

          {/* Right Header items */}
          <div className="flex items-center gap-4">
            {/* WS Live status badge */}
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800 border border-slate-700/80 text-xs font-medium">
              <span className={`w-2 h-2 rounded-full ${wsConnected ? 'bg-emerald-400 animate-ping' : 'bg-slate-500'}`} />
              <span className="text-slate-300">{wsConnected ? 'Live Socket Active' : 'Offline'}</span>
            </div>

            {/* Notification Bell */}
            <button
              onClick={() => setNotifOpen(true)}
              className="relative p-2 text-slate-400 hover:text-slate-200 rounded-xl hover:bg-slate-800 transition"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-lg">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Viewport Content */}
        <main className="flex-1 overflow-y-auto p-6 bg-slate-950">
          <Outlet />
        </main>
      </div>

      {/* Drawer */}
      <NotificationDrawer isOpen={notifOpen} onClose={() => setNotifOpen(false)} />
    </div>
  );
}
