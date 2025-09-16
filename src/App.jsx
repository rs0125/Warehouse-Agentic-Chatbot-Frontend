import { useState, useEffect, useRef } from 'react';
import { getSessionId } from './utils/sessionId.js';
import { streamChatResponse } from './services/chatService.js';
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
  const chatEndRef = useRef(null);
  const thinkingLogTriggerRef = useRef(null);
  const isInternalResponse = useRef(false); // 1. Ref to track internal messages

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
    isInternalResponse.current = false; // 2. Reset the flag on new message

    setMessages(prev => [...prev, { role: 'assistant', content: '', type: null, isStreaming: true }]);

    try {
      await streamChatResponse({
        userInput,
        sessionId,
        onMessage: (data) => {
          switch (data.type) {
            case 'status':
              setThinkingSteps(prev => [...prev, `Status: ${data.message}`]);
              break;
            case 'tool_call':
              const formattedInput = JSON.stringify(data.input, null, 2);
              setThinkingSteps(prev => [...prev, `Tool Call: ${data.tool}\nInput:@@@${formattedInput}`]);
              break;
            case 'tool_output':
              const outputString = typeof data.output === 'object'
                ? JSON.stringify(data.output, null, 2)
                : data.output;
              setThinkingSteps(prev => [...prev, `Tool Output from ${data.tool}:@@@${outputString}`]);
              break;
            case 'data_result':
              setThinkingSteps(prev => [...prev, 'Final Result: Formatting and sending data.']);
              setMessages(prev => prev.map((msg, i) =>
                i === prev.length - 1 ? { ...msg, content: data.data, type: 'data_result', isStreaming: false } : msg
              ));
              break;
            case 'final_chunk':
              // 3. New robust filtering logic
              const isFirstChunk = messages[messages.length - 1]?.content === '';

              if (isFirstChunk && data.content && data.content.trim().startsWith('```json')) {
                isInternalResponse.current = true;
              }

              if (isInternalResponse.current) {
                const jsonContent = data.content.replace(/```json|```/g, '');
                if (jsonContent.trim()) {
                  setThinkingSteps(prev => {
                      const lastStep = prev[prev.length - 1];
                      if (lastStep && lastStep.startsWith('Internal Data:')) {
                          return [...prev.slice(0, -1), lastStep + jsonContent];
                      }
                      return [...prev, `Internal Data:@@@${jsonContent}`];
                  });
                }
                break;
              }
              
              setMessages(prev => prev.map((msg, i) =>
                i === prev.length - 1 ? { ...msg, content: msg.content + data.content, type: 'final_chunk', isStreaming: true } : msg
              ));
              break;
          }
        },
        onDone: () => {
          setIsLoading(false);
          setMessages(prev => prev.map((msg, i) =>
            i === prev.length - 1 ? { ...msg, isStreaming: false } : msg
          ));
        },
        onError: (error) => {
          console.error("Streaming error:", error);
          const errorMessage = { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.', type: 'error', isStreaming: false };
          setMessages(prev => prev.map((msg, i) => i === prev.length - 1 ? errorMessage : msg));
          setIsLoading(false);
        },
      });
    } catch (error) {
      console.error("Chat initiation error:", error);
      setIsLoading(false);
      setMessages(prev => prev.map((msg, i) =>
        i === prev.length - 1 ? { ...msg, content: 'Failed to connect to the assistant.', type: 'error', isStreaming: false } : msg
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
                  ) : (
                    <p className="whitespace-pre-wrap">{msg.content}</p>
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