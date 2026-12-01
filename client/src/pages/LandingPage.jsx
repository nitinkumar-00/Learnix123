import { Link } from 'react-router-dom';
import {
  BookOpen,
  Code2,
  Map,
  FileText,
  Calendar,
  TrendingUp,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const FEATURES = [
  {
    icon: BookOpen,
    title: 'DSA Preparation',
    desc: 'Structured topics from Arrays to Dynamic Programming with subtopic checklists and curated study resources.',
  },
  {
    icon: Code2,
    title: 'Coding Practice & Daily Problem',
    desc: 'Practice in C++, Java, Python, and JavaScript using the built-in Monaco editor and Judge0 execution.',
  },
  {
    icon: Map,
    title: 'Personalized Roadmaps',
    desc: 'Role-aligned learning paths for Web Development, SDE, Backend, and Placement Preparation.',
  },
  {
    icon: FileText,
    title: 'PDF Resume Analysis',
    desc: 'Upload your PDF resume for rule-based ATS section checks, keyword analysis, and downloadable reports.',
  },
  {
    icon: Calendar,
    title: 'Campus Events & Notes',
    desc: 'Manage subject notes with full-text search and register for hackathons, workshops, and webinars.',
  },
  {
    icon: TrendingUp,
    title: 'Progress & Placement Prep',
    desc: 'Track daily streaks, problem counts by difficulty, skill mastery, and placement readiness.',
  },
];

export default function LandingPage() {
  const { isAuthenticated, isAdmin } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <Link to="/" className="text-xl font-bold text-blue-600 tracking-tight">
            Learnix
          </Link>
          <div className="flex items-center gap-3">
            {isAuthenticated ? (
              <Link
                to={isAdmin ? '/admin' : '/dashboard'}
                className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
              >
                Go to {isAdmin ? 'Admin Panel' : 'Dashboard'}
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:text-slate-900"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <section className="bg-white border-b border-slate-200 py-14 sm:py-20">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
            <span className="inline-block px-3 py-1 rounded-full text-xs font-medium bg-blue-50 text-blue-700 border border-blue-200 mb-4">
              B.Tech Student Learning & Placement Platform
            </span>
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              Prepare systematically for software engineering placements in one workspace
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-600 max-w-2xl mx-auto">
              Learnix brings together DSA tracking, daily coding challenges, role-based roadmaps,
              skill development, PDF resume analysis, notes, and campus events.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                to={isAuthenticated ? '/dashboard' : '/register'}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
              >
                <span>{isAuthenticated ? 'Open Dashboard' : 'Create Student Account'}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              {!isAuthenticated && (
                <Link
                  to="/login"
                  className="w-full sm:w-auto px-6 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                >
                  Sign In
                </Link>
              )}
            </div>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
          <h2 className="text-xl font-semibold text-slate-900 mb-6">Platform Capabilities</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="bg-white border border-slate-200 rounded-lg p-5 shadow-sm">
                  <div className="w-9 h-9 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center mb-3">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">{f.title}</h3>
                  <p className="mt-1.5 text-sm text-slate-600 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-14">
          <div className="bg-white border border-slate-200 rounded-lg p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900">Built for consistent daily progress</h3>
              <ul className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 text-sm text-slate-600">
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-blue-600" />
                  30+ curated coding problems across Easy, Medium & Hard
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-blue-600" />
                  Daily IST notifications & streak reminders
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-blue-600" />
                  Private PDF resume storage & downloadable analysis reports
                </li>
                <li className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-blue-600" />
                  Role-based Admin management dashboard
                </li>
              </ul>
            </div>
            <Link
              to="/register"
              className="shrink-0 px-5 py-2.5 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
            >
              Start Learning
            </Link>
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-slate-200 py-5 text-center text-xs text-slate-500">
        Learnix – Student Learning, Skill Development and Career Preparation Platform
      </footer>
    </div>
  );
}
