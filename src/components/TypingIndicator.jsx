import { Bot } from 'lucide-react';

export function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="max-w-[85%] md:max-w-[75%] p-4 rounded-xl shadow-md relative bg-slate-700 flex items-center gap-3">
        <Bot className="absolute -left-3 -bottom-3 w-6 h-6 p-1 bg-slate-600 rounded-full border-2 border-slate-800 shadow-sm" />
        <div className="flex items-center space-x-1.5">
            <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
            <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
            <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
        </div>
      </div>
    </div>
  );
}