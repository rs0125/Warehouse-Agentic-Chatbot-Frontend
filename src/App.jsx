import { useState, useEffect, useRef } from 'react';
import { getSessionId } from './utils/sessionId.js';
import { startConversation, sendChatMessage, healthCheck } from './services/chatService.js';
import { ThinkingLog } from './components/ThinkingLog.jsx';
import { WarehouseCard } from './components/WarehouseCard.jsx';
import { TypingIndicator } from './components/TypingIndicator.jsx';
import { Send, Loader2, Bot, User, BrainCircuit } from 'lucide-react';

const sessionId = getSessionId();

function App() {
  const [messages, setMessages] = useState([]);
  const [thinkingSteps, setThinkingSteps] = useState([]);
  const [isThinkingLogVisible, setIsThinkingLogVisible] = useState(false);
  const [userInput, setUserInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [context, setContext] = useState({
    current_stage: 'area_size',
    area: null,
    size_constraint: null,
    land_type_preference: null,
    specific_requirements: [],
    conversation_history: [],
  });
  const chatEndRef = useRef(null);
  const thinkingLogTriggerRef = useRef(null);
  const isInternalResponse = useRef(false); // 1. Ref to track internal messages

  // Initialize conversation on mount only
  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        console.log('Calling /start...');
        const start = await startConversation();
        console.log('Received from /start:', start);
        if (!mounted) return;
        if (start.message) {
          setMessages([{ role: 'assistant', content: start.message }]);
        }
        if (start.context) setContext(start.context);
      } catch (err) {
        console.warn('Failed to initialize conversation:', err);
        setMessages([{ role: 'assistant', content: 'Welcome! (Offline mode) You can start by typing your requirements.' }]);
      }
    })();
    return () => { mounted = false; };
  }, []); // Empty dependency array - run only once on mount

  // Auto-scroll when messages change
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (thinkingLogTriggerRef.current && !thinkingLogTriggerRef.current.contains(event.target)) {
        setIsThinkingLogVisible(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [thinkingLogTriggerRef]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!userInput.trim() || isLoading) return;
    const newUserMessage = { role: 'user', content: userInput };
    setMessages(prev => [...prev, newUserMessage]);
    setUserInput('');
    setIsLoading(true);
    setThinkingSteps([]);

  // Append a placeholder assistant message (empty content + isStreaming)
  // so the UI shows the typing indicator instead of literal dots.
  setMessages(prev => [...prev, { role: 'assistant', content: '', type: null, isStreaming: true }]);

    try {
      // Debug: log what we're sending
      console.log('Sending to API:', { message: userInput, context });
      
      // send the message with current context
      const resp = await sendChatMessage({ message: userInput, context });
      
      // Debug: log what we received
      console.log('Received from API:', resp);

      // update context from response
      if (resp.context) setContext(resp.context);

      // If agent returned HTML (search results) we will render it in assistant message
      const assistantContent = resp.message || '';

      setMessages(prev => prev.map((msg, i) =>
        i === prev.length - 1 ? { ...msg, content: assistantContent, type: assistantContent.trim().startsWith('<') ? 'html' : 'text', isStreaming: false } : msg
      ));

      setIsLoading(false);
    } catch (error) {
      console.error('Chat error:', error);
      setIsLoading(false);
      setMessages(prev => prev.map((msg, i) =>
        i === prev.length - 1 ? { role: 'assistant', content: 'Sorry, something went wrong. Please try again.', type: 'error', isStreaming: false } : msg
      ));
    }
  };

  return (
    <div className="bg-slate-900 text-white min-h-screen flex flex-col items-center p-2 sm:p-4">
      <div className="w-full max-w-5xl flex-1 flex flex-col rounded-2xl bg-slate-800 shadow-2xl overflow-hidden relative">
        
        <div className="bg-slate-700 p-4 border-b border-slate-600 flex items-center justify-between z-20">
          <h1 className="text-xl md:text-2xl font-bold text-slate-100 flex items-center gap-3">
            <Bot className="w-6 h-6 text-blue-400" /> AI Warehouse Chatbot
          </h1>
          
          {isLoading && (
             <div 
                ref={thinkingLogTriggerRef} 
                className="relative"
                onMouseEnter={() => setIsThinkingLogVisible(true)}
                onMouseLeave={() => setIsThinkingLogVisible(false)}
             >
               <div 
                  onClick={() => setIsThinkingLogVisible(prev => !prev)}
                  className="flex items-center gap-2 text-sm text-blue-300 p-2 rounded-md cursor-pointer hover:bg-slate-600/50 transition-colors"
               >
                 <BrainCircuit className="w-5 h-5" />
                 <span className="hidden md:inline">Agent Status</span>
                 <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-sky-500"></span>
                 </span>
               </div>
               <ThinkingLog 
                 steps={thinkingSteps} 
                 isVisible={isThinkingLogVisible}
                 onClose={() => setIsThinkingLogVisible(false)}
               />
             </div>
          )}
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 custom-scrollbar">
          {messages.map((msg, index) => {
            if (msg.role === 'assistant' && !msg.content && msg.isStreaming) {
              return <TypingIndicator key={index} />;
            }

            return (
              <div key={index} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] md:max-w-[75%] p-4 rounded-xl shadow-md relative ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white rounded-br-none'
                    : 'bg-slate-700 text-slate-100 rounded-bl-none'
                }`}>
                  {msg.role === 'user' ? (
                    <User className="absolute -right-3 -bottom-3 w-6 h-6 p-1 bg-blue-700 rounded-full border-2 border-slate-800 shadow-sm" />
                  ) : (
                    <Bot className="absolute -left-3 -bottom-3 w-6 h-6 p-1 bg-slate-600 rounded-full border-2 border-slate-800 shadow-sm" />
                  )}

                  {msg.type === 'data_result' ? (
                    <div className="space-y-4">
                      {msg.content.split('\n').filter(line => line.trim()).map((wh, i) => (
                        <WarehouseCard key={i} warehouseString={wh} />
                      ))}
                    </div>
                  ) : msg.type === 'html' ? (
                    // Render HTML returned by the API (search results). We set as dangerouslySetInnerHTML
                    <div className="prose max-w-none text-slate-100" dangerouslySetInnerHTML={{ __html: msg.content }} />
                  ) : (
                    // Parse simple markdown like **bold** text
                    <div className="whitespace-pre-wrap" dangerouslySetInnerHTML={{ 
                      __html: msg.content
                        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
                        .replace(/\*(.*?)\*/g, '<em>$1</em>')
                        .replace(/\n/g, '<br>')
                    }} />
                  )}
                </div>
              </div>
            );
          })}
          <div ref={chatEndRef} />
        </div>
        
        <form onSubmit={handleSendMessage} className="p-4 sm:p-6 border-t border-slate-700 bg-slate-800 z-10">
          <div className="flex items-center bg-slate-700 rounded-full pr-2 shadow-lg border border-slate-600">
            <input
              type="text"
              value={userInput}
              onChange={(e) => setUserInput(e.target.value)}
              placeholder={isLoading ? "Please wait..." : "Search for warehouses by city, type, price, etc..."}
              className="flex-1 bg-transparent focus:outline-none px-5 py-3 text-slate-100 placeholder-slate-400"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={isLoading || !userInput.trim()}
              className="bg-blue-600 hover:bg-blue-700 disabled:bg-slate-600 text-white rounded-full p-3 transition-colors duration-200 flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-opacity-50"
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default App;