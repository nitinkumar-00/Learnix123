import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bell, Flame, LogOut, Menu, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { dsaApi } from '../api/dsa.api';
import { problemsApi } from '../api/problems.api';
import { notesApi } from '../api/notes.api';
import { progressApi } from '../api/progress.api';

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

export function Topbar({ onMenuClick, pageTitle = 'Learnix' }) {
  const { user, logout, isAuthenticated } = useAuth();
  const { unreadCount } = useNotifications();
  const navigate = useNavigate();

  const [streak, setStreak] = useState(0);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const searchBoxRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    progressApi
      .overview()
      .then((res) => setStreak(res.overview?.streaks?.currentStreak || 0))
      .catch(() => {});
  }, [isAuthenticated]);

  useEffect(() => {
    const handleOutside = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      return undefined;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const [dsaRes, probRes, noteRes] = await Promise.allSettled([
          dsaApi.list({ search: trimmed }),
          problemsApi.list({ search: trimmed, limit: 4 }),
          notesApi.list({ search: trimmed, limit: 4 }),
        ]);

        const next = [];
        if (dsaRes.status === 'fulfilled') {
          for (const t of (dsaRes.value.topics || []).slice(0, 3)) {
            next.push({ id: `dsa-${t._id}`, title: t.title, kind: 'DSA Topic', to: '/dsa' });
          }
        }
        if (probRes.status === 'fulfilled') {
          for (const p of (probRes.value.problems || []).slice(0, 4)) {
            next.push({
              id: `prob-${p._id}`,
              title: p.title,
              kind: `Problem · ${p.difficulty}`,
              to: `/problems/${p.slug}`,
            });
          }
        }
        if (noteRes.status === 'fulfilled') {
          for (const n of (noteRes.value.notes || []).slice(0, 3)) {
            next.push({ id: `note-${n._id}`, title: n.title, kind: `Note · ${n.subject}`, to: '/notes' });
          }
        }
        setResults(next);
      } finally {
        setSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="h-14 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-md text-slate-600 hover:bg-slate-100"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div ref={searchBoxRef} className="relative w-full max-w-md hidden sm:block">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onFocus={() => setDropdownOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setDropdownOpen(true);
            }}
            placeholder="Search topics, problems, or notes..."
            aria-label="Search topics, problems, or notes"
            className="w-full pl-9 pr-3 py-1.5 text-sm rounded-lg border border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white"
          />

          {dropdownOpen && query.trim().length >= 2 && (
            <div className="absolute left-0 right-0 mt-1.5 z-50 rounded-lg border border-slate-200 bg-white shadow-lg overflow-hidden">
              {searching ? (
                <p className="px-4 py-3 text-xs text-slate-500">Searching...</p>
              ) : results.length === 0 ? (
                <p className="px-4 py-3 text-xs text-slate-500">
                  No matching topics, problems, or notes.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                  {results.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setDropdownOpen(false);
                          setQuery('');
                          navigate(item.to);
                        }}
                        className="w-full px-4 py-2.5 text-left hover:bg-slate-50 flex items-center justify-between gap-2"
                      >
                        <span className="text-sm font-medium text-slate-900 truncate">
                          {item.title}
                        </span>
                        <span className="text-[11px] text-blue-600 shrink-0 font-medium">
                          {item.kind}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        <h1 className="sm:hidden text-sm font-semibold text-slate-900 truncate">{pageTitle}</h1>
      </div>

      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        <Link
          to="/progress"
          title="Current learning streak"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          <Flame className="w-3.5 h-3.5 text-amber-500" />
          <span>{streak}</span>
        </Link>

        <Link
          to="/notifications"
          className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md"
          aria-label="Notifications"
        >
          <Bell className="w-4 h-4" />
          {unreadCount > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-blue-600 text-white text-[10px] font-semibold flex items-center justify-center">
              {unreadCount > 99 ? '99+' : unreadCount}
            </span>
          )}
        </Link>

        <Link
          to="/profile"
          title={user?.name || 'Profile'}
          className="w-8 h-8 rounded-full bg-slate-100 border border-slate-300 text-slate-900 text-xs font-bold flex items-center justify-center hover:border-blue-500"
        >
          {getInitials(user?.name)}
        </Link>

        <button
          type="button"
          onClick={handleLogout}
          aria-label="Logout"
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Logout</span>
        </button>
      </div>
    </header>
  );
}

export default Topbar;
