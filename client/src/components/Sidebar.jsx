import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  BookOpen,
  Flame,
  Code2,
  Map,
  Award,
  FileText,
  StickyNote,
  Calendar,
  Briefcase,
  TrendingUp,
  Bell,
  User,
  Shield,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const STUDENT_NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/dsa', label: 'DSA Preparation', icon: BookOpen },
  { to: '/daily-problem', label: 'Daily Problem', icon: Flame },
  { to: '/problems', label: 'Coding Practice', icon: Code2 },
  { to: '/roadmaps', label: 'Learning Roadmaps', icon: Map },
  { to: '/skills', label: 'Skill Development', icon: Award },
  { to: '/resume', label: 'Resume Analysis', icon: FileText },
  { to: '/notes', label: 'Notes', icon: StickyNote },
  { to: '/events', label: 'Events', icon: Calendar },
  { to: '/placement', label: 'Placement Prep', icon: Briefcase },
  { to: '/progress', label: 'Progress Tracking', icon: TrendingUp },
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/profile', label: 'Profile', icon: User },
];

export function Sidebar({ navItems = STUDENT_NAV_ITEMS, mobileOpen, onClose, title = 'Learnix', subtitle = 'Student Portal' }) {
  const { isAdmin } = useAuth();
  const isAdminPanel = title.includes('Admin');

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-slate-200 flex flex-col transform transition-transform duration-150 lg:translate-x-0 lg:static lg:inset-auto ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-16 px-5 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div>
            <span className="text-lg font-bold text-blue-600 tracking-tight">{title}</span>
            <p className="text-[11px] text-slate-500 leading-none mt-0.5">{subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-700 rounded-md"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onClose}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium ${
                    isActive
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {isAdmin && (
          <div className="p-3 border-t border-slate-200">
            <NavLink
              to={isAdminPanel ? '/dashboard' : '/admin'}
              onClick={onClose}
              className="flex items-center gap-2.5 px-3 py-2 rounded-md text-sm font-medium bg-slate-100 text-slate-800 hover:bg-slate-200"
            >
              <Shield className="w-4 h-4 text-blue-600" />
              <span>{isAdminPanel ? 'Switch to Student View' : 'Open Admin Panel'}</span>
            </NavLink>
          </div>
        )}
      </aside>
    </>
  );
}

export default Sidebar;
