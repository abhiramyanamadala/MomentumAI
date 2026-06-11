import React, { useState, useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { analyticsApi } from '../services/api';
import { 
  LayoutDashboard, 
  CalendarDays, 
  Dumbbell, 
  Apple, 
  LineChart, 
  LogOut, 
  Bell, 
  Menu, 
  X,
  CheckCircle2
} from 'lucide-react';

export const DashboardLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);

  const fetchNotifications = async () => {
    try {
      const data = await analyticsApi.getNotifications();
      setNotifications(data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000); // refresh notifications every 30s
    return () => clearInterval(interval);
  }, []);

  const handleRead = async (id: string) => {
    try {
      await analyticsApi.readNotification(id);
      fetchNotifications();
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const activeLink = "flex items-center gap-3 px-4 py-3 bg-accentPrimary bg-opacity-20 text-accentPrimary border-l-4 border-accentPrimary font-medium text-sm transition-all";
  const normalLink = "flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-slate-200 hover:bg-slate-800 hover:bg-opacity-40 border-l-4 border-transparent font-medium text-sm transition-all";

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div className="min-h-screen bg-darkBg flex flex-col md:flex-row text-slate-200 font-sans">
      
      {/* Mobile Header */}
      <header className="md:hidden glass-panel h-16 px-4 flex items-center justify-between border-b border-darkBorder sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-accentPrimary flex items-center justify-center font-bold text-white shadow-lg shadow-indigo-500/30">M</div>
          <span className="text-xl font-bold tracking-tight text-white">Momentum<span className="text-accentPrimary">AI</span></span>
        </div>
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setNotifOpen(!notifOpen)}
            className="p-2 text-slate-400 hover:text-white relative"
          >
            <Bell size={20} />
            {unreadCount > 0 && (
              <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-rose-500 rounded-full animate-pulse"></span>
            )}
          </button>
          <button 
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 text-slate-400 hover:text-white"
          >
            {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </header>

      {/* Sidebar Navigation */}
      <aside className={`
        fixed inset-y-0 left-0 z-50 w-64 glass-panel border-r border-darkBorder flex flex-col justify-between
        transform transition-transform duration-300 md:relative md:transform-none md:flex
        ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `}>
        <div>
          {/* Logo */}
          <div className="h-20 px-6 flex items-center justify-between border-b border-darkBorder">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-accentPrimary flex items-center justify-center font-extrabold text-white shadow-lg shadow-indigo-500/30">M</div>
              <span className="text-2xl font-extrabold tracking-tight text-white">Momentum<span className="text-accentPrimary">AI</span></span>
            </div>
            <button className="md:hidden text-slate-400 hover:text-white" onClick={() => setMobileMenuOpen(false)}>
              <X size={20} />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="mt-8 flex flex-col gap-1">
            <NavLink to="/" end className={({ isActive }) => isActive ? activeLink : normalLink} onClick={() => setMobileMenuOpen(false)}>
              <LayoutDashboard size={18} />
              <span>Dashboard</span>
            </NavLink>
            <NavLink to="/habits" className={({ isActive }) => isActive ? activeLink : normalLink} onClick={() => setMobileMenuOpen(false)}>
              <CalendarDays size={18} />
              <span>Habits</span>
            </NavLink>
            <NavLink to="/workouts" className={({ isActive }) => isActive ? activeLink : normalLink} onClick={() => setMobileMenuOpen(false)}>
              <Dumbbell size={18} />
              <span>Workouts</span>
            </NavLink>
            <NavLink to="/nutrition" className={({ isActive }) => isActive ? activeLink : normalLink} onClick={() => setMobileMenuOpen(false)}>
              <Apple size={18} />
              <span>Nutrition</span>
            </NavLink>
            <NavLink to="/analytics" className={({ isActive }) => isActive ? activeLink : normalLink} onClick={() => setMobileMenuOpen(false)}>
              <LineChart size={18} />
              <span>Analytics</span>
            </NavLink>
          </nav>
        </div>

        {/* User profile footer */}
        <div className="p-4 border-t border-darkBorder bg-slate-900 bg-opacity-30 flex items-center justify-between">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center border border-darkBorder text-slate-200 font-semibold">
              {user?.full_name ? user.full_name[0].toUpperCase() : 'U'}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-semibold text-white truncate">{user?.full_name || 'User'}</p>
              <p className="text-xs text-slate-500 truncate">{user?.email}</p>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            title="Log Out"
            className="p-2 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-rose-500 hover:bg-opacity-10 transition-colors"
          >
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-h-0 overflow-y-auto relative">
        {/* Desktop Header */}
        <header className="hidden md:flex h-20 px-8 items-center justify-between border-b border-darkBorder sticky top-0 bg-darkBg bg-opacity-80 backdrop-blur-md z-30">
          <h2 className="text-lg font-semibold text-slate-300">Workspace</h2>
          <div className="flex items-center gap-4">
            
            {/* Notification Dropdown */}
            <div className="relative">
              <button 
                onClick={() => setNotifOpen(!notifOpen)}
                className="p-2.5 text-slate-400 hover:text-white relative rounded-xl hover:bg-slate-800 hover:bg-opacity-50 border border-darkBorder transition-all"
              >
                <Bell size={18} />
                {unreadCount > 0 && (
                  <span className="absolute top-1 right-1 w-2.5 h-2.5 bg-rose-500 rounded-full animate-pulse"></span>
                )}
              </button>
              
              {notifOpen && (
                <div className="absolute right-0 mt-3 w-80 glass-panel border border-darkBorder rounded-xl shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                  <div className="p-4 border-b border-darkBorder flex items-center justify-between bg-slate-900 bg-opacity-50">
                    <span className="font-bold text-white">Notifications</span>
                    {unreadCount > 0 && (
                      <span className="text-xs bg-accentPrimary bg-opacity-20 text-accentPrimary px-2 py-0.5 rounded-full font-medium">
                        {unreadCount} new
                      </span>
                    )}
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-6 text-center text-slate-500 text-sm">No notifications yet.</div>
                    ) : (
                      notifications.map(n => (
                        <div 
                          key={n.id} 
                          className={`p-4 border-b border-darkBorder last:border-0 transition-colors ${!n.is_read ? 'bg-slate-800/20' : ''}`}
                        >
                          <div className="flex justify-between items-start gap-2">
                            <span className={`font-semibold text-sm ${!n.is_read ? 'text-white' : 'text-slate-400'}`}>{n.title}</span>
                            {!n.is_read && (
                              <button 
                                onClick={() => handleRead(n.id)}
                                className="text-xs text-accentPrimary hover:underline flex items-center gap-1 flex-shrink-0"
                              >
                                <CheckCircle2 size={12} /> Mark read
                              </button>
                            )}
                          </div>
                          <p className="text-xs text-slate-400 mt-1">{n.message}</p>
                          <span className="text-[10px] text-slate-500 block mt-2">
                            {new Date(n.created_at).toLocaleDateString()}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="h-6 w-[1px] bg-darkBorder"></div>

            <div className="text-right">
              <p className="text-sm font-semibold text-white">{user?.full_name}</p>
              <p className="text-xs text-slate-500">Premium Account</p>
            </div>
          </div>
        </header>

        {/* Content Body */}
        <div className="flex-1 p-6 md:p-8 max-w-7xl w-full mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
};
