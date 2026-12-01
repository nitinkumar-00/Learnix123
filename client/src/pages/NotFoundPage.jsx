import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function NotFoundPage() {
  const { isAuthenticated, isAdmin } = useAuth();
  const target = isAuthenticated ? (isAdmin ? '/admin' : '/dashboard') : '/';

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center px-4 text-center">
      <p className="text-sm font-semibold text-blue-600">404</p>
      <h1 className="mt-2 text-2xl font-bold text-slate-900">Page not found</h1>
      <p className="mt-2 text-sm text-slate-600 max-w-md">
        The page you requested does not exist or may have been moved.
      </p>
      <Link
        to={target}
        className="mt-6 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
      >
        Return Home
      </Link>
    </div>
  );
}
