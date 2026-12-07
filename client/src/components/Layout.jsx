import { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar, { STUDENT_NAV_ITEMS } from './Sidebar';
import Topbar from './Topbar';

const ROUTE_TITLES = [
  ['/dashboard', 'Dashboard'],
  ['/dsa', 'DSA Preparation'],
  ['/daily-problem', 'Daily Coding Problem'],
  ['/problems/', 'Coding Workspace'],
  ['/problems', 'Coding Practice'],
  ['/roadmaps/', 'Roadmap Details'],
  ['/roadmaps', 'Learning Roadmaps'],
  ['/skills', 'Skill Development'],
  ['/resume', 'Resume Analysis'],
  ['/notes', 'Notes Management'],
  ['/events', 'Events & Competitions'],
  ['/placement', 'Placement & Career Preparation'],
  ['/progress', 'Progress Tracking'],
  ['/notifications', 'Notifications'],
  ['/profile', 'Student Profile'],
  ['/admin/users', 'Admin – Users'],
  ['/admin/problems', 'Admin – Coding Problems'],
  ['/admin/dsa', 'Admin – DSA Topics'],
  ['/admin/roadmaps', 'Admin – Learning Roadmaps'],
  ['/admin/skills', 'Admin – Skills'],
  ['/admin/events', 'Admin – Events'],
  ['/admin/activity', 'Admin – Activity Feed'],
  ['/admin', 'Admin – Overview'],
];

export function Layout({ navItems = STUDENT_NAV_ITEMS, sidebarTitle = 'Learnix', sidebarSubtitle = 'Student Portal' }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const location = useLocation();

  const matched = ROUTE_TITLES.find(([prefix]) => location.pathname.startsWith(prefix));
  const pageTitle = matched ? matched[1] : sidebarTitle;

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        navItems={navItems}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        collapsed={collapsed}
        onToggleCollapse={() => setCollapsed((c) => !c)}
        title={sidebarTitle}
        subtitle={sidebarSubtitle}
      />
      <div className="flex-1 flex flex-col min-w-0">
        <Topbar onMenuClick={() => setMobileOpen(true)} pageTitle={pageTitle} />
        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default Layout;
