import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { aiAssistantService } from '../../services/aiAssistantService';
import {
  Bot,
  Sparkles,
  Send,
  X,
  LogIn,
  UserPlus
} from 'lucide-react';

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  amharicText?: string;
  displayLang?: 'en' | 'am';
  action?: 'REGISTER' | 'LOGIN' | null;
  confidence?: number;
  model?: string;
  poweredBy?: 'PYTHON_ML' | 'LOCAL_FALLBACK';
  time: string;
}

interface AskAiModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigateToLogin?: () => void;
  onNavigateToRegister?: () => void;
}

/**
 * Global, language-sensitive (EN / አማ + auto-Ethiopic script detection)
 * Python ML Campus AI modal available across every page and role dashboard.
 */
export const AskAiModal: React.FC<AskAiModalProps> = ({
  isOpen,
  onClose,
  onNavigateToLogin,
  onNavigateToRegister
}) => {
  const {
    currentUser,
    officialStudents,
    dormitories,
    rooms,
    colleges,
    departments,
    applications,
    complaints,
    properties
  } = useAuth();
  const { language } = useLanguage();

  const [chatInput, setChatInput] = useState('');
  const [isAiTyping, setIsAiTyping] = useState(false);
  const [mlHealthInfo, setMlHealthInfo] = useState<{ pythonVersion?: string; postgresConnected?: boolean } | null>(null);
  const chatMessagesEndRef = useRef<HTMLDivElement>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      sender: 'ai',
      text: 'Welcome to Wachemo University AI Assistant! Ask naturally in English or አማርኛ about registration, Student IDs, 16-digit FAN, dormitory bed availability, room placement, maintenance tickets, or campus properties.',
      amharicText: 'እንኳን ወደ ዋቸሞ ዩኒቨርሲቲ ኤአይ (AI) ረዳት በደህና መጡ! ስለ ተማሪ ምዝገባ፣ መታወቂያ፣ የዶርም አልጋ፣ የጥገና ጥያቄ ወይም ቋሚ ንብረቶች በአማርኛ ወይም በእንግሊዝኛ ማንኛውንም ጥያቄ መጠየቅ ይችላሉ::',
      time: 'Just now'
    }
  ]);

  useEffect(() => {
    if (!isOpen) return;
    chatMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    void aiAssistantService.fetchMlHealth().then((info: any) => {
      if (info && info.modelsLoaded) {
        setMlHealthInfo({
          pythonVersion: info.pythonVersion,
          postgresConnected: Boolean(info.postgres?.connected)
        });
      }
    });
  }, [isOpen, messages, isAiTyping]);

  if (!isOpen) return null;

  const submitAiQuery = async (userText: string) => {
    const clean = userText.trim();
    if (!clean) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: clean,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMsg]);
    setChatInput('');
    setIsAiTyping(true);

    const totalBeds = dormitories.reduce((acc, d) => acc + d.totalBeds, 0);
    const occupiedBeds = dormitories.reduce((acc, d) => acc + d.occupiedBeds, 0);
    const myApplication = currentUser
      ? applications.find(
          (a) => a.studentIdNumber === currentUser.studentId || a.studentName === currentUser.name
        )
      : undefined;

    const response = await aiAssistantService.queryMlAssistant(clean, language, {
      studentId: currentUser?.studentId,
      allocatedDorm: myApplication?.allocatedDorm,
      allocatedRoom: myApplication?.allocatedRoom,
      allocatedBed: myApplication?.allocatedBed,
      totalOfficialStudents: officialStudents.length,
      totalBeds,
      occupiedBeds,
      totalColleges: colleges.length,
      totalDepartments: departments.length,
      liveData: {
        students: officialStudents,
        colleges,
        departments,
        dormitories,
        rooms,
        applications,
        complaints,
        properties
      }
    });

    const aiMsg: ChatMessage = {
      id: `ai-${Date.now()}`,
      sender: 'ai',
      text: response.text,
      amharicText: response.amharicText,
      displayLang: response.effectiveLanguage,
      action: response.action,
      confidence: response.confidence,
      model: response.model,
      poweredBy: response.poweredBy,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, aiMsg]);
    setIsAiTyping(false);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    void submitAiQuery(chatInput.trim());
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center sm:justify-end sm:p-6 animate-in fade-in"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md h-[88vh] sm:h-[620px] bg-white dark:bg-[#071129] rounded-t-3xl sm:rounded-3xl border border-sky-200 dark:border-sky-500/40 shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-6 sm:slide-in-from-right-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-sky-500 via-sky-600 to-blue-600 text-white flex items-center justify-between shrink-0 shadow-md">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-xl bg-white/10 backdrop-blur-md border border-white/20">
              <Bot className="w-5 h-5 text-cyan-200" />
            </div>
            <div>
              <h3 className="text-sm font-extrabold flex items-center space-x-1.5">
                <span>{language === 'am' ? 'የዋቸሞ ዩኒቨርሲቲ ኤአይ ረዳት' : 'Wachemo Campus AI Assistant'}</span>
                <Sparkles className="w-3.5 h-3.5 text-cyan-200" />
              </h3>
              <div className="flex items-center space-x-1.5 text-[10px] text-cyan-100">
                <span className={`w-2 h-2 rounded-full animate-pulse ${mlHealthInfo ? 'bg-emerald-400' : 'bg-amber-300'}`} />
                <span>
                  {mlHealthInfo
                    ? (language === 'am'
                        ? `Python ${mlHealthInfo.pythonVersion || '3.12'} ML • ${mlHealthInfo.postgresConnected ? 'PostgreSQL ቀጥታ' : 'ንቁ'}`
                        : `Python ${mlHealthInfo.pythonVersion || '3.12'} scikit-learn • ${mlHealthInfo.postgresConnected ? 'PostgreSQL Live' : 'Active'}`)
                    : (language === 'am' ? 'ባለሁለት ቋንቋ (EN / አማ) ስማርት ረዳት' : 'Bilingual (EN / አማ) Smart Assistance')}
                </span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-white/20 transition cursor-pointer text-white"
            aria-label={language === 'am' ? 'ዝጋ' : 'Close'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Language-Sensitive Quick Suggestions */}
        <div className="p-2.5 bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto text-[11px] font-semibold text-slate-700 dark:text-slate-300 no-scrollbar shrink-0">
          {aiAssistantService.getQuickSuggestions().map((sug) => (
            <button
              key={sug.id}
              type="button"
              onClick={() => void submitAiQuery(language === 'am' ? sug.queryAm : sug.queryEn)}
              className="px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-sky-400 dark:hover:border-sky-400 transition cursor-pointer shrink-0"
            >
              {language === 'am' ? sug.labelAm : sug.labelEn}
            </button>
          ))}
        </div>

        {/* Chat Messages Body */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3.5 text-xs">
          {messages.map((msg) => {
            const msgLang = msg.displayLang || language;
            const displayedText =
              msg.sender === 'ai' && msgLang === 'am' && msg.amharicText
                ? msg.amharicText
                : msg.text;

            return (
              <div
                key={msg.id}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl p-3.5 shadow-sm leading-relaxed whitespace-pre-line ${
                    msg.sender === 'user'
                      ? 'bg-gradient-to-r from-sky-600 to-blue-600 text-white rounded-br-none'
                      : 'bg-slate-100 dark:bg-slate-900/90 text-slate-800 dark:text-slate-200 rounded-bl-none border border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <p>{displayedText}</p>

                  {!currentUser && msg.action === 'REGISTER' && onNavigateToRegister && (
                    <div className="mt-2.5 pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onNavigateToRegister();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-[11px] flex items-center space-x-1 shadow transition cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>{msgLang === 'am' ? 'አሁን ተመዝገብ →' : 'Register as Student →'}</span>
                      </button>
                    </div>
                  )}

                  {!currentUser && msg.action === 'LOGIN' && onNavigateToLogin && (
                    <div className="mt-2.5 pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-end">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onNavigateToLogin();
                        }}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-[11px] flex items-center space-x-1 shadow transition cursor-pointer"
                      >
                        <LogIn className="w-3.5 h-3.5" />
                        <span>{msgLang === 'am' ? 'ወደ ፖርታል ግባ →' : 'Sign In to Portal →'}</span>
                      </button>
                    </div>
                  )}

                  <div className={`text-[9px] mt-1.5 font-mono flex items-center justify-between gap-2 ${msg.sender === 'user' ? 'text-sky-100 justify-end' : 'text-slate-400'}`}>
                    <span>{msg.time}</span>
                    {msg.sender === 'ai' && msg.poweredBy === 'PYTHON_ML' && (
                      <span className="px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-700 font-bold">
                        Python ML • {Math.round((msg.confidence || 0) * 100)}%
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {isAiTyping && (
            <div className="flex justify-start">
              <div className="p-3 rounded-2xl rounded-bl-none bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center space-x-1.5 text-slate-400 text-xs">
                <Sparkles className="w-3.5 h-3.5 text-sky-500 animate-spin" />
                <span>{language === 'am' ? 'ኤአይ ረዳት እያሰበ ነው...' : 'Campus AI is thinking...'}</span>
              </div>
            </div>
          )}

          <div ref={chatMessagesEndRef} />
        </div>

        {/* Input Bar */}
        <form onSubmit={handleSendMessage} className="p-3 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center space-x-2 shrink-0">
          <input
            type="text"
            value={chatInput}
            onChange={(e) => setChatInput(e.target.value)}
            placeholder={language === 'am' ? 'በአማርኛ ወይም በእንግሊዝኛ ይጠይቁ...' : 'Ask in English or Amharic (e.g. dorms, registration, ID)...'}
            className="flex-1 px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-1 focus:ring-sky-500"
          />
          <button
            type="submit"
            className="p-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-bold transition shadow-md cursor-pointer shrink-0"
            aria-label={language === 'am' ? 'ላክ' : 'Send'}
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
