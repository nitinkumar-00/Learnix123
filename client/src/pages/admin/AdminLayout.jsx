import {
  LayoutDashboard,
  Users,
  Code2,
  BookOpen,
  Map,
  Award,
  Calendar,
  Activity,
} from 'lucide-react';
import Layout from '../../components/Layout';

const ADMIN_NAV_ITEMS = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/problems', label: 'Problems', icon: Code2 },
  { to: '/admin/dsa', label: 'DSA Topics', icon: BookOpen },
  { to: '/admin/roadmaps', label: 'Roadmaps', icon: Map },
  { to: '/admin/skills', label: 'Skills', icon: Award },
  { to: '/admin/events', label: 'Events', icon: Calendar },
  { to: '/admin/activity', label: 'Activity Feed', icon: Activity },
];

export default function AdminLayout() {
  return (
    <Layout
      navItems={ADMIN_NAV_ITEMS}
      sidebarTitle="Learnix Admin"
      sidebarSubtitle="Management Console"
    />
  );
}
