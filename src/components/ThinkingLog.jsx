import { X, Bot } from 'lucide-react';

export function ThinkingLog({ steps, isVisible, onClose }) {
  if (!isVisible || steps.length === 0) return null;

  return (
    <div 
      className="absolute top-full right-0 mt-2 w-screen max-w-2xl bg-slate-800 border border-slate-600 rounded-xl shadow-2xl z-50 animate-fade-in"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between p-3 border-b border-slate-700">
        <h3 className="font-semibold text-slate-100 flex items-center gap-2 text-sm">
          <Bot className="w-4 h-4 text-blue-400"/>
          Agent Thought Process
        </h3>
        <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
          <X className="w-5 h-5"/>
        </button>
      </div>
      <div className="p-3 max-h-[60vh] overflow-y-auto custom-scrollbar">
        <ul className="space-y-2 text-sm">
          {steps.map((step, index) => {
            const parts = step.split('@@@');
            const header = parts[0];
            const jsonBody = parts[1];

            return (
              <li key={index} className="flex items-start gap-2 p-2 bg-slate-700/50 rounded-md">
                <span className="text-slate-400 font-mono pt-0.5">[{index + 1}]</span>
                <div className="flex-1 text-slate-200">
                  <p className="whitespace-pre-wrap">{header}</p>
                  {jsonBody && (
                    <pre className="mt-2 p-2 bg-slate-900 rounded-md text-xs whitespace-pre-wrap font-mono">
                      <code>{jsonBody}</code>
                    </pre>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}