import { useState } from 'react';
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
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const STUDENT_NAV_GROUPS = [
  {
    id: 'prep',
    label: 'PREP',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/roadmaps', label: 'Roadmap', icon: Map },
      { to: '/dsa', label: 'Learn', icon: BookOpen },
      { to: '/problems', label: 'Practice', icon: Code2 },
      { to: '/daily-problem', label: 'Daily Problem', icon: Flame },
    ],
  },
  {
    id: 'additional',
    label: 'ADDITIONAL',
    items: [
      { to: '/placement', label: 'Placement Guide', icon: Briefcase },
      { to: '/skills', label: 'Skills', icon: Award },
      { to: '/notes', label: 'Notes', icon: StickyNote },
      { to: '/resume', label: 'Resume Analyzer', icon: FileText },
      { to: '/events', label: 'Events', icon: Calendar },
    ],
  },
  {
    id: 'space',
    label: 'MY SPACE',
    items: [
      { to: '/progress', label: 'Progress', icon: TrendingUp },
      { to: '/profile', label: 'Profile', icon: User },
      { to: '/notifications', label: 'Notifications', icon: Bell },
    ],
  },
];

export const STUDENT_NAV_ITEMS = STUDENT_NAV_GROUPS.flatMap((g) => g.items);

function getInitials(name) {
  const parts = String(name || 'L')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0]?.slice(0, 2) || 'LX').toUpperCase();
}

export function Sidebar({
  navItems,
  navGroups,
  mobileOpen,
  onClose,
  collapsed = false,
  onToggleCollapse,
  title = 'Learnix',
  subtitle = 'Student Portal',
}) {
  const { isAdmin, user } = useAuth();
  const isAdminPanel = title.includes('Admin');
  const [openGroups, setOpenGroups] = useState({ prep: true, additional: true, space: true });

  const resolvedGroups = navGroups
    ? navGroups
    : navItems && navItems !== STUDENT_NAV_ITEMS
      ? [{ id: 'menu', label: isAdminPanel ? 'ADMINISTRATION' : 'NAVIGATION', items: navItems }]
      : STUDENT_NAV_GROUPS;

  const toggleGroup = (id) => {
    setOpenGroups((prev) => ({ ...prev, [id]: !prev[id] }));
  };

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
        className={`fixed inset-y-0 left-0 z-40 bg-white border-r border-slate-200 flex flex-col transform transition-all duration-150 lg:translate-x-0 lg:static lg:inset-auto shrink-0 ${
          collapsed ? 'w-[72px]' : 'w-60'
        } ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="h-14 px-4 border-b border-slate-200 flex items-center justify-between shrink-0">
          {!collapsed && (
            <NavLink to={isAdminPanel ? '/admin' : '/dashboard'} className="min-w-0">
              <span className="text-lg font-bold text-blue-600 tracking-tight truncate block">
                {title}
              </span>
              <p className="text-[11px] text-slate-500 leading-none">{subtitle}</p>
            </NavLink>
          )}
          <div className="flex items-center gap-1 ml-auto">
            {onToggleCollapse && (
              <button
                type="button"
                onClick={onToggleCollapse}
                className="hidden lg:inline-flex p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md"
                aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
                title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              >
                {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
              aria-label="Close navigation menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
          {resolvedGroups.map((group) => {
            const isOpen = openGroups[group.id] !== false;
            return (
              <div key={group.id}>
                {!collapsed && (
                  <button
                    type="button"
                    onClick={() => toggleGroup(group.id)}
                    className="w-full flex items-center justify-between px-2.5 py-1 text-[11px] font-semibold tracking-wider text-slate-400 hover:text-slate-700 uppercase"
                  >
                    <span>{group.label}</span>
                    {isOpen ? (
                      <ChevronDown className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5" />
                    )}
                  </button>
                )}

                {(isOpen || collapsed) && (
                  <div className="mt-1 space-y-0.5">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      return (
                        <NavLink
                          key={item.to}
                          to={item.to}
                          end={item.end}
                          onClick={onClose}
                          title={collapsed ? item.label : undefined}
                          className={({ isActive }) =>
                            `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                              collapsed ? 'justify-center px-2' : ''
                            } ${
                              isActive
                                ? 'bg-blue-50 text-blue-700 font-semibold'
                                : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 font-medium'
                            }`
                          }
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          {!collapsed && <span className="truncate">{item.label}</span>}
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="p-3 border-t border-slate-200 space-y-2 shrink-0">
          {isAdmin && (
            <NavLink
              to={isAdminPanel ? '/dashboard' : '/admin'}
              onClick={onClose}
              title={isAdminPanel ? 'Switch to Student View' : 'Open Admin Panel'}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold bg-slate-100 text-slate-800 hover:bg-slate-200 ${
                collapsed ? 'justify-center px-2' : ''
              }`}
            >
              <Shield className="w-4 h-4 text-blue-600 shrink-0" />
              {!collapsed && <span>{isAdminPanel ? 'Switch to Student View' : 'Open Admin Panel'}</span>}
            </NavLink>
          )}

          {user && (
            <NavLink
              to="/profile"
              onClick={onClose}
              className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-slate-100 transition-colors ${
                collapsed ? 'justify-center px-1' : ''
              }`}
            >
              <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-300 text-slate-800 text-xs font-bold flex items-center justify-center shrink-0">
                {getInitials(user.name)}
              </div>
              {!collapsed && (
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-slate-900 truncate">{user.name}</p>
                  <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                </div>
              )}
            </NavLink>
          )}
        </div>
      </aside>
    </>
  );
}

export default Sidebar;
