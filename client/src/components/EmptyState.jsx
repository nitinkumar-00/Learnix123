import { Inbox } from 'lucide-react';

export function EmptyState({ title = 'No items found', description, action }) {
  return (
    <div className="bg-white border border-slate-200 border-dashed rounded-lg py-10 px-6 text-center">
      <Inbox className="w-9 h-9 text-slate-400 mx-auto mb-3" />
      <h4 className="text-sm font-semibold text-slate-800">{title}</h4>
      {description && <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export default EmptyState;
