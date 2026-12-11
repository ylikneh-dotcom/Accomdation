import React, { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { aiAssistantService } from '../services/aiAssistantService';
import {
  LogIn,
  UserPlus,
  ArrowRight,
  ShieldCheck,
  Building2,
  GraduationCap,
  Phone,
  MapPin,
  Sun,
  Moon,
  Globe,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Bot,
  Send,
  X,
  HelpCircle,
  CheckCircle2,
  Clock,
  Wrench,
  KeyRound,
  FileText
} from 'lucide-react';

// Authentic Wachemo University campus landmarks (5 slides with crystal-clear daylight fidelity)
const CAMPUS_SLIDES = [
  {
    image: '/assets/images/dormitory_blocks.jpg',
    title: 'Modern Student Residential Dormitory Blocks & Central Campus',
    amharicTitle: 'ዘመናዊ የተማሪዎች የመኖሪያ ዶርሞችና ማዕከላዊ ግቢ'
  },
  {
    image: '/assets/images/campus_gate.jpg',
    title: 'Iconic University Main Entrance Gate',
    amharicTitle: 'የዩኒቨርሲቲው ታሪካዊ ዋና መግቢያ በር'
  },
  {
    image: '/assets/images/campus_fountain.jpg',
    title: 'Central Fountain Monument & Academic Plaza',
    amharicTitle: 'የማዕከላዊ ሀውልትና የውሃ ፏፏቴ አደባባይ'
  },
  {
    image: '/assets/images/campus_aerial.jpg',
    title: 'Wachemo University Campus Panorama & Peace Park',
    amharicTitle: 'የዋቸሞ ዩኒቨርሲቲ ፓኖራማ እይታና የሰላም ፓርክ'
  },
  {
    image: '/assets/images/graduation_ceremony.jpg',
    title: 'Graduation Hall & Academic Excellence Center',
    amharicTitle: 'የምረቃ አዳራሽና የትምህርት ልህቀት ማዕከል'
  }
];

interface HomePageProps {
  onNavigateToLogin: () => void;
  onNavigateToRegister: () => void;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  amharicText?: string;
  action?: 'REGISTER' | 'LOGIN' | null;
  time: string;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigateToLogin, onNavigateToRegister }) => {
  const { language, setLanguage } = useLanguage();
  const { theme, toggleTheme } = useTheme();

  // Slideshow state
  const [currentSlide, setCurrentSlide] = useState(0);

  // AI Assistant Modal / Drawer State
  const [showAiModal, setShowAiModal] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [isAiTyping, setIsAiTyping] = useState(false);
  const chatMessagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-advance slideshow every 4.5 seconds
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % CAMPUS_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const prevSlide = () => setCurrentSlide((prev) => (prev - 1 + CAMPUS_SLIDES.length) % CAMPUS_SLIDES.length);
  const nextSlide = () => setCurrentSlide((prev) => (prev + 1) % CAMPUS_SLIDES.length);

  // Initial welcome messages for AI Assistant
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      sender: 'ai',
      text: 'Welcome to Wachemo University AI Smart Campus Assistant! I am here to help you with dormitory placement, registration, academic calendar 2026/27, student ID formats, and campus property governance. How can I assist you today?',
      amharicText: 'እንኳን ወደ ዋቸሞ ዩኒቨርሲቲ ኤአይ (AI) ረዳት በደህና መጡ! ስለ ዶርም ምደባ፣ የተማሪዎች ምዝገባ (2026/27 ዓ.ም)፣ የተማሪ መታወቂያ ቅርፅ እና የካምፓስ ደንቦች ማንኛውንም ጥያቄ መጠየቅ ይችላሉ:: በምን ልርዳዎት?',
      time: 'Just now'
    }
  ]);

  useEffect(() => {
    if (showAiModal) {
      chatMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, showAiModal, isAiTyping]);

  // AI Smart Response Engine powered by independent campusAssistant.json
  const generateAiResponse = (userInput: string) => {
    return aiAssistantService.getReply(userInput, language);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userText = chatInput.trim();
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: userText,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMsg]);
    setChatInput('');
    setIsAiTyping(true);

    setTimeout(() => {
      const response = generateAiResponse(userText);
      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: response.text,
        amharicText: response.amharicText,
        action: response.action,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages((prev) => [...prev, aiMsg]);
      setIsAiTyping(false);
    }, 700);
  };

  const handleQuickQuestion = (q: string) => {
    setChatInput(q);
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: q,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsAiTyping(true);

    setTimeout(() => {
      const response = generateAiResponse(q);
      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: response.text,
        amharicText: response.amharicText,
        action: response.action,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages((prev) => [...prev, aiMsg]);
      setIsAiTyping(false);
    }, 600);
  };

  return (
    <div className="relative w-full min-h-screen flex flex-col justify-between overflow-x-hidden bg-white dark:bg-[#030712] text-slate-900 dark:text-slate-100 transition-colors duration-200">

      {/* ========================================================= */}
      {/* TOP NAVBAR: LOGO + TITLE (LEFT), CONTROLS + AUTH (RIGHT)  */}
      {/* ========================================================= */}
      <nav className="sticky top-0 z-40 bg-sky-50/95 dark:bg-[#060D1E]/95 backdrop-blur-md border-b-2 border-sky-200 dark:border-sky-500/30 shadow-sm transition-colors duration-200 relative">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-400 via-sky-500 to-blue-500" />
        <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-2 min-h-[60px] sm:h-[70px] py-1.5">

            {/* Left: University Logo & Institutional Title */}
            <div className="flex items-center space-x-2 sm:space-x-3 flex-1 min-w-0 overflow-hidden">
              <div className="p-0.5 rounded-full bg-sky-100 dark:bg-sky-950 border-2 border-sky-400 shadow-md shrink-0">
                <img
                  src="/assets/images/wachemo_logo.jpg"
                  alt="Wachemo Logo"
                  className="w-9 h-9 sm:w-11 sm:h-11 rounded-full object-cover bg-white"
                />
              </div>
              <div className="min-w-0 hidden min-[420px]:block">
                <h1 className="text-xs sm:text-base font-black text-slate-900 dark:text-white leading-tight truncate">
                  {language === 'am' ? 'ዋቸሞ ዩኒቨርሲቲ' : 'Wachemo University'}
                </h1>
                <p className="hidden md:block text-[10px] sm:text-xs font-semibold text-blue-600 dark:text-cyan-400 leading-tight truncate">
                  {language === 'am'
                    ? 'በአይ-የተደገፈ የተማሪዎች ማደሪያና የቋሚ ንብረት አስተዳደር ሲስተም'
                    : 'AI-Powered University Accommodation and Property Management System'}
                </p>
              </div>
            </div>

            {/* Right: AI Assistant, Theme Toggle, Language Switcher, Sign In, Register */}
            <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
              {/* Ask AI Assistant Button in Navbar */}
              <button
                onClick={() => setShowAiModal(true)}
                className="hidden md:flex items-center space-x-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-gradient-to-r from-cyan-500/10 to-blue-500/10 hover:from-cyan-500/20 hover:to-blue-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-400/40 dark:border-cyan-500/50 transition cursor-pointer"
                title={language === 'am' ? 'የዋቸሞ ኤአይ ረዳትን ይጠይቁ' : 'Ask Campus AI Assistant'}
              >
                <Sparkles className="w-3.5 h-3.5 text-cyan-500 animate-pulse" />
                <span>{language === 'am' ? 'ኤአይ ረዳት' : 'Ask AI'}</span>
              </button>

              {/* Theme Toggle */}
              <button
                onClick={toggleTheme}
                className="p-1.5 sm:p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-amber-500 dark:hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/60 cursor-pointer transition-colors"
                title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                aria-label="Toggle Theme"
              >
                {theme === 'dark' ? <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-amber-400" /> : <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-700" />}
              </button>

              {/* Language Switcher */}
              <button
                onClick={() => setLanguage(language === 'en' ? 'am' : 'en')}
                className="flex items-center space-x-1 px-2 sm:px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-cyan-500/30 shadow-sm cursor-pointer transition-all"
                title={language === 'en' ? 'Switch to Amharic (አማርኛ)' : 'Switch to English'}
              >
                <Globe className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-blue-500 dark:text-cyan-400" />
                <span className="font-mono">{language === 'en' ? 'EN' : 'አማ'}</span>
              </button>

              {/* Sign In Button */}
              <button
                onClick={onNavigateToLogin}
                className="flex items-center space-x-1 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-sm font-bold bg-sky-100 hover:bg-sky-200 text-sky-900 dark:bg-sky-950/80 dark:hover:bg-sky-900 dark:text-sky-200 border border-sky-300 dark:border-sky-500/40 shadow-sm transition-all cursor-pointer hover:scale-[1.02] active:scale-95 whitespace-nowrap"
              >
                <LogIn className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                <span>{language === 'am' ? 'ግባ' : 'Sign In'}</span>
              </button>

              {/* Register Button */}
              <button
                onClick={onNavigateToRegister}
                className="flex items-center space-x-1 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl text-[11px] sm:text-sm font-bold bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white shadow-md shadow-sky-500/25 transition-all cursor-pointer hover:scale-[1.02] active:scale-95 whitespace-nowrap"
              >
                <UserPlus className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
                <span>{language === 'am' ? 'ተመዝገብ' : 'Register'}</span>
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* ========================================================= */}
      {/* HERO SECTION: FULL-WIDTH CAMPUS PHOTO WITH LEFT GRADIENT  */}
      {/* ========================================================= */}
      <section className="relative flex-1 min-h-[calc(100vh-140px)] flex items-center justify-center overflow-hidden">
        
        {/* Full-width 5-Picture Campus Slideshow with High Brightness */}
        <div className="absolute inset-0">
          {CAMPUS_SLIDES.map((slide, idx) => (
            <div
              key={idx}
              className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                idx === currentSlide ? 'opacity-100' : 'opacity-0 pointer-events-none'
              }`}
            >
              <img
                src={slide.image}
                alt={slide.title}
                className="w-full h-full object-cover object-center brightness-105 contrast-105"
                loading={idx === 0 ? 'eager' : 'lazy'}
              />
            </div>
          ))}

          {/* Left-side Blue Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#002B66] via-[#0047AB]/90 via-35% to-transparent to-55% pointer-events-none" />
        </div>

        {/* Manual Slideshow Left / Right Arrows (Desktop/Tablet only so they never overlap mobile text) */}
        <button
          onClick={prevSlide}
          className="hidden md:flex absolute left-4 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full bg-white/80 hover:bg-white text-slate-800 dark:bg-slate-900/80 dark:hover:bg-slate-900 dark:text-white backdrop-blur-md shadow-lg transition-all cursor-pointer hover:scale-110"
          aria-label="Previous Slide"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          onClick={nextSlide}
          className="hidden md:flex absolute right-4 top-1/2 -translate-y-1/2 z-20 p-2.5 rounded-full bg-white/80 hover:bg-white text-slate-800 dark:bg-slate-900/80 dark:hover:bg-slate-900 dark:text-white backdrop-blur-md shadow-lg transition-all cursor-pointer hover:scale-110"
          aria-label="Next Slide"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Left-Aligned Hero Text Overlay */}
        <div className="relative z-10 w-full max-w-7xl mx-auto px-5 sm:px-10 md:px-16 lg:px-20 pt-10 pb-24 sm:py-20">
          <div className="max-w-2xl text-left">
            
            {/* University Title (Large) */}
            <h1 className="text-4xl sm:text-5xl lg:text-6xl xl:text-7xl font-black text-white leading-[0.95] tracking-tight drop-shadow-md">
              <span>{language === 'am' ? 'ዋቸሞ' : 'Wachemo'}</span>{' '}
              <span className="font-light italic text-cyan-200">{language === 'am' ? 'ዩኒቨርሲቲ' : 'University'}</span>
            </h1>

            {/* Subtitle */}
            <h2 className="mt-4 sm:mt-5 text-lg sm:text-xl lg:text-2xl font-bold text-white/95 leading-snug drop-shadow">
              {language === 'am'
                ? 'በአይ-የተደገፈ የተማሪዎች ማደሪያና የቋሚ ንብረት አስተዳደር ሲስተም'
                : 'AI-Powered University Accommodation and Property Management System'}
            </h2>

            {/* Light Blue Divider Line */}
            <div className="mt-4 sm:mt-5 w-28 h-1.5 rounded-full bg-gradient-to-r from-sky-300 via-cyan-300 to-blue-400 shadow-md" />

            {/* Tagline */}
            <p className="mt-3.5 sm:mt-4 text-sm sm:text-base italic text-sky-200 font-semibold tracking-wide drop-shadow">
              {language === 'am'
                ? 'ብልህ አስተዳደር • የላቀ አገልግሎት • የተሳሰረ ግቢ'
                : 'Smart Management • Better Service • A Connected Campus'}
            </p>

            {/* Action Buttons: Explore Services + Ask AI Assistant */}
            <div className="mt-8 sm:mt-10 flex flex-wrap items-center gap-3 sm:gap-4">
              <button
                onClick={onNavigateToLogin}
                className="inline-flex items-center space-x-2.5 px-6 sm:px-8 py-3.5 rounded-full bg-sky-900/80 hover:bg-sky-900 text-white text-sm sm:text-base font-bold border border-sky-300/50 shadow-xl backdrop-blur-md transition-all duration-200 cursor-pointer hover:scale-105 active:scale-95"
              >
                <span>{language === 'am' ? 'አገልግሎቶቻችንን ያስሱ' : 'Explore Our Services'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => setShowAiModal(true)}
                className="inline-flex items-center space-x-2 px-5 sm:px-6 py-3.5 rounded-full bg-gradient-to-r from-sky-400 via-sky-500 to-blue-600 hover:from-sky-300 hover:to-blue-500 text-white text-sm sm:text-base font-bold shadow-xl shadow-sky-500/30 transition-all duration-200 cursor-pointer hover:scale-105 active:scale-95 border border-sky-200/60"
              >
                <Sparkles className="w-4 h-4 animate-spin text-white" style={{ animationDuration: '4s' }} />
                <span>{language === 'am' ? 'ኤአይ (AI) ረዳትን ያናግሩ' : 'Chat with Campus AI'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Slideshow Controls: Includes Prev/Next Arrows on Mobile away from Floating AI FAB */}
        <div className="absolute bottom-5 left-5 md:left-1/2 md:-translate-x-1/2 z-20 flex items-center space-x-2 bg-black/45 backdrop-blur-md px-3 py-1.5 rounded-full border border-white/20">
          <button
            onClick={prevSlide}
            className="md:hidden p-1 text-white/85 hover:text-white cursor-pointer"
            aria-label="Previous Slide"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          {CAMPUS_SLIDES.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentSlide(idx)}
              className={`rounded-full transition-all duration-300 cursor-pointer ${
                idx === currentSlide
                  ? 'w-7 h-2 bg-cyan-400 shadow-[0_0_8px_rgba(0,240,255,0.7)]'
                  : 'w-2 h-2 bg-white/50 hover:bg-white'
              }`}
              aria-label={`Slide ${idx + 1}`}
            />
          ))}
          <button
            onClick={nextSlide}
            className="md:hidden p-1 text-white/85 hover:text-white cursor-pointer"
            aria-label="Next Slide"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* ========================================================= */}
      {/* FLOATING AI ASSISTANT WIDGET (BOTTOM-RIGHT)               */}
      {/* ========================================================= */}
      <div className="fixed bottom-20 right-5 sm:right-8 z-30">
        <button
          onClick={() => setShowAiModal(!showAiModal)}
          className="relative group p-3.5 sm:p-4 rounded-full bg-gradient-to-r from-sky-500 via-sky-600 to-blue-600 text-white shadow-2xl shadow-sky-500/35 hover:scale-110 active:scale-95 transition-all duration-300 flex items-center space-x-2.5 border-2 border-sky-200 cursor-pointer"
          title={language === 'am' ? 'የዋቸሞ ኤአይ ረዳት' : 'Wachemo Campus AI Assistant'}
        >
          <Bot className="w-6 h-6 text-white" />
          <span className="hidden sm:inline text-xs font-black tracking-wide pr-1">
            {language === 'am' ? 'ኤአይ ረዳት' : 'Campus AI'}
          </span>
          <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-400 border-2 border-white dark:border-slate-900 animate-pulse" />
        </button>
      </div>

      {/* ========================================================= */}
      {/* INTERACTIVE AI ASSISTANT DIALOG / DRAWER                  */}
      {/* ========================================================= */}
      {showAiModal && (
        <div 
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center sm:justify-end sm:p-6 animate-in fade-in"
          onClick={() => setShowAiModal(false)}
        >
          <div 
            className="w-full sm:max-w-md h-[88vh] sm:h-[620px] bg-white dark:bg-[#071129] rounded-t-3xl sm:rounded-3xl border border-blue-200 dark:border-cyan-500/40 shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-6 sm:slide-in-from-right-8"
            onClick={(e) => e.stopPropagation()}
          >
            {/* AI Header */}
            <div className="p-4 bg-gradient-to-r from-sky-500 via-sky-600 to-blue-600 text-white flex items-center justify-between shrink-0 shadow-md">
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-xl bg-white/10 backdrop-blur-md border border-white/20">
                  <Bot className="w-5 h-5 text-cyan-200" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold flex items-center space-x-1.5">
                    <span>{language === 'am' ? 'የዋቸሞ ዩኒቨርሲቲ ኤአይ ረዳት' : 'Wachemo Campus AI Concierge'}</span>
                    <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
                  </h3>
                  <div className="flex items-center space-x-1.5 text-[10px] text-cyan-100">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>{language === 'am' ? 'የ24/7 ስማርት ካምፓስ ድጋፍ' : 'Live Smart Campus Assistance'}</span>
                  </div>
                </div>
              </div>
              <button
                onClick={() => setShowAiModal(false)}
                className="p-1.5 rounded-xl hover:bg-white/20 transition cursor-pointer text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Suggestion Topic Pills powered by campusAssistant.json */}
            <div className="p-2.5 bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto text-[11px] font-semibold text-slate-700 dark:text-slate-300 no-scrollbar shrink-0">
              {aiAssistantService.getQuickSuggestions().map((sug) => (
                <button
                  key={sug.id}
                  onClick={() => handleQuickQuestion(language === 'am' ? sug.queryAm : sug.queryEn)}
                  className="px-2.5 py-1 rounded-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-cyan-400 dark:hover:border-cyan-400 transition cursor-pointer shrink-0"
                >
                  {language === 'am' ? sug.labelAm : sug.labelEn}
                </button>
              ))}
            </div>

            {/* Chat Messages Body */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3.5 text-xs">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl p-3.5 shadow-sm leading-relaxed ${
                      msg.sender === 'user'
                        ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-br-none'
                        : 'bg-slate-100 dark:bg-slate-900/90 text-slate-800 dark:text-slate-200 rounded-bl-none border border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <p>{language === 'am' && msg.amharicText ? msg.amharicText : msg.text}</p>

                    {/* Interactive Action Shortcuts */}
                    {msg.action === 'REGISTER' && (
                      <div className="mt-2.5 pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-end">
                        <button
                          onClick={() => {
                            setShowAiModal(false);
                            onNavigateToRegister();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] flex items-center space-x-1 shadow transition cursor-pointer"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          <span>{language === 'am' ? 'አሁን ተመዝገብ (Register Now) →' : 'Register as Student →'}</span>
                        </button>
                      </div>
                    )}

                    {msg.action === 'LOGIN' && (
                      <div className="mt-2.5 pt-2 border-t border-slate-200 dark:border-slate-700 flex justify-end">
                        <button
                          onClick={() => {
                            setShowAiModal(false);
                            onNavigateToLogin();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-[11px] flex items-center space-x-1 shadow transition cursor-pointer"
                        >
                          <LogIn className="w-3.5 h-3.5" />
                          <span>{language === 'am' ? 'ወደ ፖርታል ግባ (Sign In) →' : 'Sign In to Portal →'}</span>
                        </button>
                      </div>
                    )}

                    <div className={`text-[9px] mt-1.5 font-mono ${msg.sender === 'user' ? 'text-cyan-100 text-right' : 'text-slate-400'}`}>
                      {msg.time}
                    </div>
                  </div>
                </div>
              ))}

              {isAiTyping && (
                <div className="flex justify-start">
                  <div className="p-3 rounded-2xl rounded-bl-none bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center space-x-1.5 text-slate-400 text-xs">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-500 animate-spin" />
                    <span>{language === 'am' ? 'ኤአይ ረዳት በማሰብ ላይ...' : 'Campus AI is typing...'}</span>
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
                placeholder={language === 'am' ? 'ስለ ዶርም፣ ምዝገባ ወይም ካምፓስ ይጠይቁ...' : 'Ask about dorms, curfew, registration, ID format...'}
                className="flex-1 px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500"
              />
              <button
                type="submit"
                className="p-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold transition shadow-md cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* FOOTER INFO BAR: 5 ITEMS MATCHING MOCKUP                  */}
      {/* ========================================================= */}
      <footer className="relative z-20 w-full bg-sky-50/95 dark:bg-[#060D1E] border-t-2 border-sky-200 dark:border-sky-500/30 shadow-[0_-4px_20px_rgba(0,0,0,0.05)] dark:shadow-none transition-colors duration-200">
        <div className="h-1 w-full bg-gradient-to-r from-sky-400 via-sky-500 to-blue-500" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 sm:py-4">
          <div className="flex flex-wrap items-center justify-center gap-4 sm:gap-6 lg:justify-between text-xs sm:text-sm">

            {/* 1. Location */}
            <div className="flex items-center space-x-2 text-slate-600 dark:text-slate-300">
              <div className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/50">
                <MapPin className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
              </div>
              <div>
                <span className="font-bold text-slate-900 dark:text-white">
                  {language === 'am' ? 'ዋቸሞ ዩኒቨርሲቲ' : 'Wachemo University'}
                </span>
                <span className="hidden sm:inline text-slate-500 dark:text-slate-400 ml-1">
                  {language === 'am' ? 'ሆሳዕና፣ ማዕከላዊ ኢትዮጵያ' : 'Hosanna, Central Ethiopia'}
                </span>
              </div>
            </div>

            {/* 2. Official Verification */}
            <div className="flex items-center space-x-2 text-slate-600 dark:text-slate-300">
              <div className="p-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/50">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <span className="font-semibold">{language === 'am' ? 'ይፋዊ ማረጋገጫ' : 'Official Verification'}</span>
            </div>

            {/* 3. Dormitory Housing */}
            <div className="flex items-center space-x-2 text-slate-600 dark:text-slate-300">
              <div className="p-1.5 rounded-lg bg-sky-50 dark:bg-sky-950/50">
                <Building2 className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              </div>
              <span className="font-semibold">{language === 'am' ? 'የዶርም አገልግሎት' : 'Dormitory Housing'}</span>
            </div>

            {/* 4. Academic Year */}
            <div className="flex items-center space-x-2 text-slate-600 dark:text-slate-300">
              <div className="p-1.5 rounded-lg bg-cyan-50 dark:bg-cyan-950/50">
                <GraduationCap className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              </div>
              <span className="font-semibold">{language === 'am' ? 'የአካዳሚክ ዓመት 2019 ዓ.ም' : 'Academic Year 2026/27'}</span>
            </div>

            {/* 5. Phone */}
            <div className="flex items-center space-x-2 text-slate-600 dark:text-slate-300">
              <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800">
                <Phone className="w-4 h-4 text-slate-600 dark:text-slate-400" />
              </div>
              <span className="font-semibold font-mono">+251 46 555 2024</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};
