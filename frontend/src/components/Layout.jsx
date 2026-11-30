import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bus,
  LayoutDashboard,
  Users,
  QrCode,
  MapPin,
  Route as RouteIcon,
  Bell,
  LogOut,
  IdCard,
  Navigation,
  ClipboardCheck,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { getSocket } from '../services/socket';

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showNotifs, setShowNotifs] = useState(false);

  useEffect(() => {
    api
      .get('/notifications')
      .then((res) => setNotifications(res.data))
      .catch(() => {});

    const socket = getSocket();
    const onNotif = (n) => setNotifications((prev) => [n, ...prev]);
    socket.on('notification:new', onNotif);
    return () => socket.off('notification:new', onNotif);
  }, []);

  const unreadCount = notifications.filter((n) => !n.readStatus).length;

  const markRead = async () => {
    setShowNotifs(!showNotifs);
    if (unreadCount > 0) {
      await api.post('/notifications/read').catch(() => {});
      setNotifications((prev) => prev.map((n) => ({ ...n, readStatus: true })));
    }
  };

  const navItems = (() => {
    if (user?.role === 'admin' || user?.role === 'staff') {
      return [
        { to: '/admin', label: 'Dashboard & Live Map', icon: LayoutDashboard },
        { to: '/students', label: 'Multi-Student Tracking', icon: ClipboardCheck },
        { to: '/scanner', label: 'QR Pass Scanner', icon: QrCode },
        { to: '/id-cards', label: 'Student ID Cards', icon: IdCard },
        { to: '/fleet', label: 'Buses, Drivers & Routes', icon: RouteIcon },
      ];
    }
    if (user?.role === 'driver') {
      return [
        { to: '/driver', label: 'Driver Trip & GPS', icon: Navigation },
        { to: '/scanner', label: 'Scan Student Pass', icon: QrCode },
        { to: '/students', label: 'Student Boarding List', icon: Users },
      ];
    }
    return [
      { to: '/student', label: 'Live Bus Tracking', icon: MapPin },
      { to: '/my-id-card', label: 'My Bus Pass ID Card', icon: IdCard },
    ];
  })();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Sidebar */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-30 w-64 bg-slate-900 text-white transform transition-transform duration-200 lg:translate-x-0 lg:static lg:inset-0 flex flex-col ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 flex items-center justify-between px-5 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center">
              <Bus className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-bold text-sm leading-tight">CampusBus</div>
              <div className="text-[11px] text-slate-400">Real-Time Tracker</div>
            </div>
          </div>
          <button onClick={() => setMobileOpen(false)} className="lg:hidden text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-9 h-9 rounded-full bg-slate-700 flex items-center justify-center font-semibold text-sm">
              {user?.name?.[0] || 'U'}
            </div>
            <div className="min-w-0">
              <div className="text-sm font-medium truncate">{user?.name}</div>
              <div className="text-xs text-blue-400 uppercase tracking-wider">{user?.role}</div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-slate-800 hover:bg-red-600/80 text-slate-200 text-sm transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="no-print h-16 bg-white border-b border-slate-200 px-4 lg:px-6 flex items-center justify-between sticky top-0 z-20">
          <button
            onClick={() => setMobileOpen(true)}
            className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="text-sm text-slate-500 hidden sm:block">
            College Bus Tracking &amp; Student Pass System
          </div>
          <div className="relative flex items-center gap-3">
            <button
              onClick={markRead}
              className="relative p-2 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
              title="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotifs && (
              <div className="absolute right-0 top-12 w-80 bg-white rounded-xl shadow-xl border border-slate-200 z-50 max-h-96 overflow-y-auto">
                <div className="px-4 py-3 border-b border-slate-100 font-semibold text-sm flex justify-between items-center">
                  <span>Notifications</span>
                  <button onClick={() => setShowNotifs(false)} className="text-xs text-slate-400 hover:text-slate-600">
                    Close
                  </button>
                </div>
                {notifications.length === 0 ? (
                  <div className="p-4 text-sm text-slate-500 text-center">No notifications yet.</div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {notifications.slice(0, 12).map((n) => (
                      <div key={n._id} className="p-3 text-xs text-slate-700 hover:bg-slate-50">
                        <p>{n.message}</p>
                        <span className="text-[10px] text-slate-400 mt-1 block">
                          {new Date(n.createdAt).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 overflow-x-hidden">{children}</main>
      </div>
    </div>
  );
}
