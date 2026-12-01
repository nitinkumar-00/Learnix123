import { AlertCircle } from 'lucide-react';

export function ErrorMessage({ message = 'Failed to load data.', onRetry }) {
  if (!message) return null;
  return (
    <div
      className="bg-red-50 border border-red-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-sm text-red-800"
      role="alert"
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="px-3 py-1.5 bg-white border border-red-300 text-red-700 rounded-md text-xs font-medium hover:bg-red-100 self-start sm:self-auto"
        >
          Retry
        </button>
      )}
    </div>
  );
}

export default ErrorMessage;
