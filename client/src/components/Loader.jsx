export function Loader({ label = 'Loading...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-slate-500" role="status">
      <div className="w-7 h-7 border-2 border-slate-300 border-t-blue-600 rounded-full animate-spin mb-2.5" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export default Loader;
