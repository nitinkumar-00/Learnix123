export function ProgressBar({ value = 0, label, showPercent = true, size = 'md' }) {
  const safeVal = Math.min(100, Math.max(0, Number(value) || 0));
  const heightClass = size === 'sm' ? 'h-1.5' : size === 'lg' ? 'h-3' : 'h-2';

  return (
    <div className="w-full">
      {(label || showPercent) && (
        <div className="flex items-center justify-between text-xs font-medium text-slate-600 mb-1.5">
          <span>{label || ''}</span>
          {showPercent && <span>{safeVal}%</span>}
        </div>
      )}
      <div className={`w-full bg-slate-200 rounded-full overflow-hidden ${heightClass}`}>
        <div
          className="bg-blue-600 h-full rounded-full transition-all duration-200"
          style={{ width: `${safeVal}%` }}
        />
      </div>
    </div>
  );
}

export default ProgressBar;
