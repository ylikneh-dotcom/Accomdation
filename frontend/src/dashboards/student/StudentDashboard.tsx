import React, { useState, useRef } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { DashboardLayout, TaskListItem } from '../../components/layout/DashboardLayout';
import { StudentIdCardPanel } from '../../components/student/StudentIdCardPanel';
import {
  getBilingual,
  getStudentName,
  getCollegeName,
  getDeptName,
  getDormName,
  formatBatch,
  formatSemester,
  formatStatus,
  formatCategory,
  formatPriority
} from '../../utils/translationUtils';
import { aiAssistantService } from '../../services/aiAssistantService';
import { 
  User, 
  Home, 
  FileText, 
  Wrench, 
  Bot, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Send, 
  RefreshCw, 
  Sparkles, 
  Users, 
  MapPin, 
  Phone, 
  Upload, 
  QrCode,
  ShieldCheck,
  ChevronRight,
  BedDouble,
  Camera,
  X,
  Eye,
  CreditCard
} from 'lucide-react';

export const StudentDashboard: React.FC = () => {
  const { 
    currentUser, 
    officialStudents,
    colleges,
    departments,
    dormitories,
    applications, 
    complaints, 
    rooms, 
    applyForAccommodation, 
    submitComplaint,
    verifyComplaintAsStudent,
    updateUserProfileAvatar
  } = useAuth();
  const { language, t } = useLanguage();

  // Photo Update State
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [photoUpdateMsg, setPhotoUpdateMsg] = useState('');

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        updateUserProfileAvatar(base64);
        setPhotoUpdateMsg(language === 'am' ? 'የፕሮፋይል ፎቶዎ በተሳካ ሁኔታ ተቀይሯል::' : 'Profile photo updated successfully.');
        setTimeout(() => setPhotoUpdateMsg(''), 3000);
      };
      reader.readAsDataURL(file);
    }
  };

  // Active sub-tab
  const [activeTab, setActiveTab] = useState<'profile_dorm' | 'id_card' | 'apply' | 'transfer' | 'complaints' | 'ai_chat'>('profile_dorm');

  // Application Form State
  const [specialNeeds, setSpecialNeeds] = useState(false);
  const [specialNeedsDesc, setSpecialNeedsDesc] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('+251 911 223344');
  const [applicationSubmittedMsg, setApplicationSubmittedMsg] = useState('');

  // Complaint Form State
  const [complaintCategory, setComplaintCategory] = useState<any>('WATER_PLUMBING');
  const [complaintRoom, setComplaintRoom] = useState('B45-101');
  const [complaintPriority, setComplaintPriority] = useState<any>('HIGH');
  const [complaintDesc, setComplaintDesc] = useState('');
  const [complaintPhotoPreview, setComplaintPhotoPreview] = useState('');
  const [complaintSuccessMsg, setComplaintSuccessMsg] = useState('');
  const [previewModalImg, setPreviewModalImg] = useState<string | null>(null);
  const complaintPhotoInputRef = useRef<HTMLInputElement>(null);

  const handleComplaintPhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setComplaintPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Transfer Request Form State
  const [transferReason, setTransferReason] = useState('');
  const [transferMsg, setTransferMsg] = useState('');

  // AI Chatbot State
  const [chatMessages, setChatMessages] = useState<Array<{ id: string; sender: 'user' | 'ai'; text: string; amharicText?: string; displayLang?: 'en' | 'am'; confidence?: number; poweredBy?: 'PYTHON_ML' | 'LOCAL_FALLBACK'; time: string }>>([
    {
      id: 'msg-1',
      sender: 'ai',
      text: 'Hello! I am Wachemo University AI Accommodation Assistant. How can I assist you today regarding dorm allocation, room maintenance, curfew hours, or university property policies?',
      amharicText: 'ሰላም! እኔ የዋቸሞ ዩኒቨርሲቲ የተማሪዎች ማደሪያና መኖሪያ አይ-ረዳት ነኝ:: ስለ ዶርም ደንቦች፣ አልጋ ምደባ፣ የጥገና አገልግሎቶች እና የምግብ ሰዓት ማንኛውንም ጥያቄ መጠየቅ ይችላሉ::',
      time: 'Just now'
    }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isAiTyping, setIsAiTyping] = useState(false);

  // Current student accommodation application
  const myApplication = applications.find(
    a => a.studentIdNumber === currentUser?.studentId || a.studentName === currentUser?.name
  );

  // Student's room and roommates
  const myRoom = rooms.find(r => 
    r.beds.some(b => b.studentId === currentUser?.studentId || b.studentName === currentUser?.name)
  );
  const myBed = myRoom?.beds.find(
    b => b.studentId === currentUser?.studentId || b.studentName === currentUser?.name
  );
  const myRoommates = myRoom?.beds.filter(
    b => b.studentId && b.studentId !== currentUser?.studentId && b.studentName !== currentUser?.name
  ) || [];

  // Student's complaints
  const myComplaints = complaints.filter(
    c => c.studentId === currentUser?.studentId || c.studentName === currentUser?.name
  );

  // Handle Application Submit
  const handleApplySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    const matchedStudent = officialStudents.find(
      s => s.studentId === currentUser.studentId || s.fullName.toLowerCase() === currentUser.name.toLowerCase()
    );

    applyForAccommodation({
      studentId: currentUser.id,
      studentName: currentUser.name,
      studentIdNumber: currentUser.studentId || 'WCU/2024/0001',
      gender: matchedStudent?.gender || 'MALE',
      college: currentUser.collegeId || matchedStudent?.collegeName || 'College of Engineering and Technology',
      department: currentUser.departmentName || matchedStudent?.departmentName || 'Software Engineering',
      batch: currentUser.batch || matchedStudent?.batch || `Batch ${new Date().getFullYear()}`,
      semester: currentUser.semester || 'Semester 1',
      specialNeeds,
      specialNeedsDescription: specialNeedsDesc,
      emergencyContact
    });

    setApplicationSubmittedMsg(
      language === 'am' 
        ? 'የመኖሪያ ማመልከቻዎ በተሳካ ሁኔታ ቀርቧል! በአይ (AI) የተመከረ ዶርም ተመርጧል::' 
        : 'Accommodation application successfully submitted! AI recommendation generated.'
    );
  };

  // Handle Complaint Submit
  const handleComplaintSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !complaintDesc.trim()) return;

    submitComplaint({
      studentId: currentUser.studentId || 'WCU/2024/0001',
      studentName: currentUser.name,
      studentPhone: currentUser.phone || '+251 922 123456',
      dormitoryName: myApplication?.allocatedDorm || 'Block 45 - Tewodros Hall (Men)',
      roomNumber: complaintRoom,
      category: complaintCategory,
      description: complaintDesc,
      priority: complaintPriority,
      imageUrl: complaintPhotoPreview || undefined
    });

    setComplaintSuccessMsg(
      language === 'am'
        ? 'የጥገና ጥያቄዎ በተሳካ ሁኔታ ተመዝግቧል! ወዲያውኑ ለዶርም ኃላፊ፣ ለጥገና ባለሙያ እና ለዋና አስተዳዳሪ ተልኳል::'
        : 'Maintenance request logged! Dispatched in real time to Dormitory Staff, Maintenance Staff, and Super Admin.'
    );
    setComplaintDesc('');
    setComplaintPhotoPreview('');
    setTimeout(() => setComplaintSuccessMsg(''), 4000);
  };

  // Handle Transfer Submit
  const handleTransferSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferReason.trim()) return;

    setTransferMsg(
      language === 'am' 
        ? 'የዶርም ቅያሬ ጥያቄዎ ለመኖሪያ ኦፊሰሩ (Accommodation Officer) ተልኳል::' 
        : 'Room transfer request forwarded to the Accommodation Office.'
    );
    setTransferReason('');
  };

  // Handle AI Chat (Live Python scikit-learn ML inference + offline fallback)
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userText = chatInput.trim();
    const newMsg = {
      id: `msg-${Date.now()}`,
      sender: 'user' as const,
      text: userText,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatMessages(prev => [...prev, newMsg]);
    setChatInput('');
    setIsAiTyping(true);

    const res = await aiAssistantService.queryMlAssistant(userText, language, {
      studentId: currentUser?.studentId,
      allocatedDorm: myApplication?.allocatedDorm,
      allocatedRoom: myRoom?.roomNumber,
      allocatedBed: myBed?.bedNumber,
      liveData: {
        students: officialStudents,
        colleges,
        departments,
        dormitories,
        rooms,
        applications,
        complaints
      }
    });
    const msgLang = res.effectiveLanguage || language;

    setChatMessages(prev => [
      ...prev,
      {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: res.text,
        amharicText: res.amharicText,
        displayLang: msgLang,
        confidence: res.confidence,
        poweredBy: res.poweredBy,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
    setIsAiTyping(false);
  };

  // Bilingual Bed Text helper
  const formatBedName = (bedStr?: string) => {
    if (!bedStr) return '';
    if (language === 'am') {
      return bedStr
        .replace('Bed', 'አልጋ')
        .replace('Lower', 'ታች')
        .replace('Upper', 'ላይ');
    }
    return bedStr;
  };

  const studentTaskLists: TaskListItem[] = [
    {
      id: 'profile_dorm',
      label: 'My Room & Profile',
      amharicLabel: 'የእኔ ክፍልና መረጃ',
      icon: Home,
      hasChevron: true
    },
    {
      id: 'id_card',
      label: 'Official ID Card (CR80)',
      amharicLabel: 'ዓለም አቀፍ የተማሪ መታወቂያ',
      icon: CreditCard,
      badge: currentUser?.idCardGenerated ? (language === 'am' ? 'የተሰጠ' : 'Issued') : (language === 'am' ? '1 ጊዜ' : '1x Only'),
      badgeColor: 'bg-sky-500/20 text-sky-300 border border-sky-400/40',
      hasChevron: true
    },
    {
      id: 'apply',
      label: 'Accommodation Application',
      amharicLabel: 'የማደሪያ ማመልከቻ',
      icon: FileText,
      hasChevron: true
    },
    {
      id: 'transfer',
      label: 'Room Transfer Request',
      amharicLabel: 'የክፍል ቅያሬ ጥያቄ',
      icon: RefreshCw,
      hasChevron: true
    },
    {
      id: 'complaints',
      label: 'Maintenance Complaints',
      amharicLabel: 'የጥገና ቅሬታ ዴስክ',
      icon: Wrench,
      badge: `${complaints.filter(c => c.studentId === currentUser?.studentId).length || 1}`,
      badgeColor: 'bg-amber-500/20 text-amber-300 border border-amber-500/40',
      hasChevron: true
    },
    {
      id: 'ai_chat',
      label: 'AI Accommodation Assistant',
      amharicLabel: 'አይ-ማደሪያ ረዳት',
      icon: Bot
    }
  ];

  return (
    <DashboardLayout
      activeTab={activeTab}
      onTabChange={(tab) => setActiveTab(tab as any)}
      taskLists={studentTaskLists}
      bannerImage="/assets/images/dormitory_blocks.jpg"
    >
      <div className="space-y-6 animate-in fade-in">
      {/* Student Profile Card Header */}
      <div className="relative rounded-3xl overflow-hidden border-2 border-sky-300/90 dark:border-sky-500/40 p-6 bg-gradient-to-r from-sky-50 via-white to-sky-100/80 dark:from-[#071129] dark:via-[#0D1E42] dark:to-[#071636] shadow-lg">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-sky-400 via-sky-500 to-blue-500" />
        {photoUpdateMsg && (
          <div className="mb-3 px-3.5 py-2 bg-emerald-600 text-white text-xs font-bold rounded-xl shadow-md flex items-center space-x-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4" />
            <span>{photoUpdateMsg}</span>
          </div>
        )}

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            {/* Student Verified Profile Photo with Upload Trigger */}
            <div className="relative group shrink-0">
              <input
                type="file"
                ref={avatarInputRef}
                onChange={handleAvatarUpload}
                accept="image/png, image/jpeg, image/jpg, image/webp"
                className="hidden"
                id="student-avatar-update-input"
              />
              <img 
                src={currentUser?.avatar || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150'} 
                alt="Student Avatar" 
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-cyan-500 dark:border-cyan-400 shadow-md group-hover:brightness-90 transition"
              />
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                className="absolute inset-0 rounded-2xl bg-black/40 text-white flex flex-col items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                title={language === 'am' ? 'ፎቶ ቀይር' : 'Update Photo'}
              >
                <Camera className="w-5 h-5 mb-0.5" />
                <span className="text-[9px] font-bold">{language === 'am' ? 'ቀይር' : 'Edit'}</span>
              </button>
              <div className="absolute -bottom-1 -right-1 p-1 bg-emerald-500 rounded-full text-white shadow-sm" title="Officially Verified Student Photo">
                <CheckCircle2 className="w-3.5 h-3.5" />
              </div>
            </div>

            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">
                  {getStudentName(language, currentUser?.name || '', officialStudents)}
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-400 border border-cyan-300 dark:border-cyan-500/40">
                  {currentUser?.studentId || 'WCU/2024/0001'}
                </span>
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300 mt-1 flex flex-wrap items-center gap-2">
                <span>{getDeptName(language, currentUser?.departmentName || 'Software Engineering', departments)}</span>
                <span>•</span>
                <span>{formatBatch(language, currentUser?.batch || 'Batch 2026')}</span>
                <span>•</span>
                <span>{formatSemester(language, currentUser?.semester || 'Semester 1')}</span>
              </div>
              <div className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1 flex items-center space-x-1 font-mono">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>{language === 'am' ? 'በሬጅስትራር ይፋዊ መዝገብ የተረጋገጠ ማንነትና ፎቶ' : 'Officially Verified Identity & ID Photo'}</span>
              </div>
            </div>
          </div>

          {/* Accommodation Status Badge */}
          <div className="p-3 bg-white dark:bg-slate-950/80 rounded-xl border border-slate-200 dark:border-slate-800 text-right shadow-sm">
            <div className="text-[10px] text-slate-500 dark:text-slate-400 uppercase font-mono">
              {language === 'am' ? 'የመኖሪያ ማደሪያ ምደባ' : 'Housing Allocation'}
            </div>
            <div className="text-sm font-bold text-cyan-700 dark:text-cyan-300 flex items-center justify-end space-x-1 mt-0.5">
              <BedDouble className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>
                {myApplication?.allocatedRoom 
                  ? `${myApplication.allocatedRoom} • ${formatBedName(myApplication.allocatedBed)}` 
                  : (language === 'am' ? 'ማመልከቻ በመጠባበቅ ላይ' : 'Pending Application')}
              </span>
            </div>
            <div className="text-[10px] text-slate-500 mt-0.5">
              {getDormName(language, myApplication?.allocatedDorm || 'Block 45 - Tewodros Hall (Men)', dormitories)}
            </div>
          </div>
        </div>
      </div>

      {/* Quick International CR80 ID Card Banner */}
      {activeTab !== 'id_card' && (
        <div className="no-print p-4 rounded-2xl bg-gradient-to-r from-sky-100/90 via-sky-50 to-white dark:from-sky-950/70 dark:via-slate-900 dark:to-sky-950/50 border-2 border-sky-300 dark:border-sky-500/40 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-sky-500 text-white shadow-sm shrink-0">
              <CreditCard className="w-5 h-5" />
            </div>
            <div className="text-xs">
              <div className="font-black text-slate-900 dark:text-white flex flex-wrap items-center gap-2">
                <span>
                  {language === 'am'
                    ? 'ዓለም አቀፍ ደረጃ የተማሪ መታወቂያ ካርድ (CR80 • 85.60×53.98 mm)'
                    : 'International Student ID Card (CR80 • Front & Back Pages)'}
                </span>
                {(currentUser?.studentCategory === 'FRESHMAN' || currentUser?.studentCategory === 'REMEDIAL') && (
                  <span className="px-2 py-0.5 rounded-full bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 border border-sky-300 font-mono text-[10px]">
                    {currentUser.studentCategory} • {currentUser.studentId}
                  </span>
                )}
              </div>
              <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                {currentUser?.idCardGenerated
                  ? language === 'am'
                    ? `መታወቂያዎ አንድ ጊዜ ተፈጥሯል (${currentUser.idCardSerial}):: ለማየት ወይም ለማተም ይጫኑ::`
                    : `Your one-time official CR80 ID Card (${currentUser.idCardSerial}) is issued. Click to view or print.`
                  : language === 'am'
                  ? 'ከምዝገባ በኋላ የፊት እና የጀርባ ገጽ ያለው መታወቂያ ካርድዎን አንድ ጊዜ ብቻ ማዘጋጀት ይችላሉ::'
                  : 'Generate your official Front & Back ID Card once after registration (locked after 1 generation).'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('id_card')}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white text-xs font-extrabold shadow-md shadow-sky-500/20 flex items-center space-x-1.5 transition cursor-pointer shrink-0"
          >
            <CreditCard className="w-4 h-4" />
            <span>
              {currentUser?.idCardGenerated
                ? language === 'am'
                  ? 'መታወቂያ ካርድ ተመልከት'
                  : 'View Issued ID Card'
                : language === 'am'
                ? 'መታወቂያ ካርድ ፍጠር (1 ጊዜ)'
                : 'Generate ID Card (1x)'}
            </span>
          </button>
        </div>
      )}

      {/* ==================================================== */}
      {/* TAB: INTERNATIONAL CR80 STUDENT ID CARD (FRONT/BACK) */}
      {/* ==================================================== */}
      {activeTab === 'id_card' && <StudentIdCardPanel />}

      {/* ==================================================== */}
      {/* TAB 1: ASSIGNED DORMITORY & ROOMMATES */}
      {/* ==================================================== */}
      {activeTab === 'profile_dorm' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in">
          {/* Main Dorm Card with authentic uploaded image */}
          <div className="lg:col-span-2 space-y-6">
            <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80 shadow-md">
              <div className="relative h-64 w-full overflow-hidden">
                <img 
                  src="/assets/images/dormitory_blocks.jpg" 
                  alt="Wachemo University Dormitory Blocks" 
                  className="w-full h-full object-cover object-center hover:scale-105 transition duration-500 brightness-105 contrast-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 via-30% to-transparent to-60%"></div>
                
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between">
                  <div>
                    <span className="px-2.5 py-1 rounded bg-cyan-600 text-white font-extrabold text-xs shadow-sm">
                      {language === 'am' ? 'ይፋዊ ምደባ' : 'OFFICIAL ASSIGNMENT'}
                    </span>
                    <h3 className="text-xl font-bold text-white mt-1">
                      {getDormName(language, myApplication?.allocatedDorm || 'Block 45 - Tewodros Hall (Men)', dormitories)}
                    </h3>
                    <p className="text-xs text-slate-300">
                      {language === 'am' ? 'ሆሳዕና ዋና ግቢ • የተማሪዎች አገልግሎት ዳይሬክቶሬት' : 'Hosanna Main Campus • Directorate of Student Services'}
                    </p>
                  </div>

                  <div className="text-right">
                    <div className="text-xs text-slate-300">{language === 'am' ? 'የክፍል ቁጥር' : 'Room Number'}</div>
                    <div className="text-2xl font-black text-cyan-400 font-mono">
                      {myRoom?.roomNumber || 'B45-101'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Room Details Grid */}
              <div className="p-6 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs border-b border-slate-200 dark:border-slate-800">
                <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div className="text-slate-500 dark:text-slate-400">{language === 'am' ? 'ፎቅ' : 'Floor Level'}</div>
                  <div className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">
                    {language === 'am' ? 'ፎቅ 1 (ምድር ፎቅ)' : 'Floor 1 (Ground)'}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div className="text-slate-500 dark:text-slate-400">{language === 'am' ? 'የተመደበው አልጋ' : 'Assigned Bed'}</div>
                  <div className="font-bold text-cyan-700 dark:text-cyan-300 text-sm mt-0.5">
                    {formatBedName(myBed?.bedNumber || 'Bed 1 (Lower)')}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div className="text-slate-500 dark:text-slate-400">{language === 'am' ? 'የክፍል አቅም' : 'Room Capacity'}</div>
                  <div className="font-bold text-slate-900 dark:text-white text-sm mt-0.5">
                    {language === 'am' ? '4 ተማሪዎች' : '4 Students'}
                  </div>
                </div>
                <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div className="text-slate-500 dark:text-slate-400">{language === 'am' ? 'የፕሮክተር ስልክ' : 'Proctor Contact'}</div>
                  <div className="font-bold text-slate-900 dark:text-white text-sm mt-0.5 font-mono">+251 912 345678</div>
                </div>
              </div>

              {/* Roommates List */}
              <div className="p-6">
                <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center space-x-2 mb-3">
                  <Users className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                  <span>{language === 'am' ? 'የዶርም ጓደኞች (Roommates)' : 'My Assigned Roommates'}</span>
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {myRoommates.map((rm) => (
                    <div key={rm.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-center space-x-3">
                      <div className="w-9 h-9 rounded-full bg-cyan-100 dark:bg-cyan-950 border border-cyan-300 dark:border-cyan-500/30 flex items-center justify-center font-bold text-cyan-800 dark:text-cyan-400 text-xs shrink-0">
                        {getStudentName(language, rm.studentName || '', officialStudents).charAt(0)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-slate-900 dark:text-white text-xs truncate">
                          {getStudentName(language, rm.studentName || '', officialStudents)}
                        </div>
                        <div className="text-[10px] text-cyan-700 dark:text-cyan-400/80 truncate">
                          {getDeptName(language, rm.studentDepartment || '', departments)}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          {formatBedName(rm.bedNumber)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Student Gate QR Pass */}
          <div className="space-y-6">
            <div className="p-6 rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-cyan-500/30 shadow-md space-y-4 text-center">
              <div className="relative inline-block p-3 bg-white rounded-2xl border-2 border-cyan-400 dark:border-cyan-500 shadow-md">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(
                    JSON.stringify({
                      studentId: currentUser?.studentId || 'WCU/2024/0001',
                      fullName: currentUser?.name || 'Abebe Kebede Tadesse',
                      dormitory: myApplication?.allocatedDorm || 'Block 45 - Tewodros Hall (Men)',
                      room: myApplication?.allocatedRoom || 'B45-101',
                      bed: myApplication?.allocatedBed || 'Bed 1 (Lower)',
                      academicYear: '2026/27 (2019 E.C.)',
                      verified: true
                    })
                  )}`}
                  alt="Official Student QR Gate Pass"
                  className="w-36 h-36 mx-auto rounded-lg object-contain"
                  loading="eager"
                />
                <div className="absolute -bottom-2 -right-2 p-1.5 bg-emerald-500 text-white rounded-full shadow-md" title="Active Verified Gate Pass">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </div>

              <div>
                <div className="font-bold text-slate-900 dark:text-white text-sm">
                  {language === 'am' ? 'ዲጂታል የዶርም መግቢያ ፈቃድ (QR Code)' : 'Official Digital Dorm Gate Pass'}
                </div>
                <div className="text-xs font-mono font-bold text-cyan-700 dark:text-cyan-400 mt-0.5">
                  ID: {currentUser?.studentId || 'WCU/2024/0001'}
                </div>
              </div>

              <div className="p-2.5 bg-cyan-50 dark:bg-cyan-950/40 rounded-xl border border-cyan-200 dark:border-cyan-800/40 text-[11px] text-cyan-800 dark:text-cyan-300">
                {language === 'am'
                  ? 'ይህን የQR ኮድ በብሎክ 45 ጥበቃ በር ላይ ወይም ለፕሮክተሩ በማሳየት ፈጣን መግቢያና መውጫ ያግኙ::'
                  : 'Scan this verified QR code at the proctor check-in station or building security gate for instant check-in.'}
              </div>
            </div>

            {/* Quick Links */}
            <div className="p-4 rounded-xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <div className="font-bold text-slate-900 dark:text-white mb-2">
                {language === 'am' ? 'የግቢ መኖሪያ መመሪያዎች፡' : 'Campus Residential Guidelines:'}
              </div>
              <div className="flex items-center text-slate-600 dark:text-slate-300 space-x-2">
                <Clock className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>{language === 'am' ? 'የዶርም መግቢያ ሰዓት፡ ምሽት 3:30 (9:30 PM)' : 'Dorm Curfew: 9:30 PM (3:30 local)'}</span>
              </div>
              <div className="flex items-center text-slate-600 dark:text-slate-300 space-x-2">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                <span>{language === 'am' ? 'ያልተፈቀደለት እንግዳ ማስገባት በጥብቅ የተከለከለ ነው' : 'Strictly no unauthorized visitors'}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* TAB 2: APPLY FOR ACCOMMODATION */}
      {/* ==================================================== */}
      {activeTab === 'apply' && (
        <div className="max-w-2xl mx-auto p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900/90 border-2 border-blue-200/90 dark:border-blue-500/30 shadow-lg dark:shadow-2xl space-y-6 animate-in fade-in relative overflow-hidden transition-all">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-400" />
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-cyan-400 border border-blue-200 dark:border-blue-500/30 shadow-sm">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white">
                {language === 'am' ? 'የዶርም መኖሪያ ማመልከቻ' : 'Student Accommodation Application'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {language === 'am'
                  ? 'የመኖሪያ ማመልከቻዎን ያስገቡ:: ሲስተሙ በቅደም ተከተል መሠረት (ልዩ ፍላጎት ካልሆነ በቀር) በመጀመሪያ የአንድ ዲፓርትመንትና ባች፣ ቀጥሎ የአንድ ዲፓርትመንት፣ ከዚያም የአንድ ኮሌጅ ተማሪዎችን አብሮ ይመድባል::'
                  : 'Submit your accommodation request. Unless there is a special case override, the system places you step-by-step: same department & batch → same department → same college.'}
              </p>
            </div>
          </div>

          {applicationSubmittedMsg && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-500 rounded-xl text-emerald-800 dark:text-emerald-300 text-xs flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{applicationSubmittedMsg}</span>
            </div>
          )}

          <form onSubmit={handleApplySubmit} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                  {language === 'am' ? 'የተማሪ መታወቂያ' : 'Student ID'}
                </label>
                <input
                  type="text"
                  value={currentUser?.studentId || 'WCU/2024/0001'}
                  disabled
                  className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-500 dark:text-slate-400 font-mono"
                />
              </div>
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                  {language === 'am' ? 'ሙሉ ስም' : 'Full Name'}
                </label>
                <input
                  type="text"
                  value={getStudentName(language, currentUser?.name || '', officialStudents)}
                  disabled
                  className="w-full px-3 py-2 bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-500 dark:text-slate-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                {language === 'am' ? 'የአስቸኳይ ጊዜ ተጠሪ (ስም እና ስልክ)' : 'Emergency Contact (Name & Phone)'} *
              </label>
              <input
                type="text"
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                placeholder="e.g. Ato Kebede Tadesse - +251 911 223344"
                className="w-full px-3 py-2 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-white"
                required
              />
            </div>

            {/* Special Needs */}
            <div className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <label className="flex items-center space-x-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={specialNeeds}
                  onChange={(e) => setSpecialNeeds(e.target.checked)}
                  className="w-4 h-4 text-cyan-600 rounded"
                />
                <span className="text-slate-800 dark:text-white font-semibold">
                  {language === 'am' 
                    ? 'ልዩ ድጋፍ ወይም የህክምና ሁኔታ አለብኝ (ምቹ ክፍል የሚያስፈልገው)'
                    : 'I have special accommodation needs / medical conditions (requires accessible room)'}
                </span>
              </label>

              {specialNeeds && (
                <textarea
                  rows={2}
                  value={specialNeedsDesc}
                  onChange={(e) => setSpecialNeedsDesc(e.target.value)}
                  placeholder={language === 'am' ? 'የጤና ወይም የአካል ጉዳት ሁኔታዎን ይግለጹ (ምሳሌ፡ ዊልቼር፣ የታች አልጋ ፍላጎት)...' : 'Describe your medical or physical mobility requirement (e.g. Wheelchair access, lower bunk requirement).'}
                  className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-white text-xs mt-2"
                />
              )}
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-blue-600 via-sky-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-extrabold rounded-xl text-xs sm:text-sm shadow-lg shadow-blue-500/25 transition-all cursor-pointer hover:scale-[1.01] active:scale-95"
            >
              {language === 'am' ? '✨ ማመልከቻውን ላክና በአይ (AI) ምከር' : '✨ Submit Application & Generate AI Recommendation'}
            </button>
          </form>
        </div>
      )}

      {/* ==================================================== */}
      {/* TAB 3: ROOM TRANSFER REQUEST */}
      {/* ==================================================== */}
      {activeTab === 'transfer' && (
        <div className="max-w-xl mx-auto p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900/90 border-2 border-sky-200/90 dark:border-sky-500/30 shadow-lg dark:shadow-2xl space-y-5 animate-in fade-in relative overflow-hidden transition-all">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-sky-400 via-sky-500 to-blue-500" />
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-sky-100 dark:bg-sky-500/20 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-500/30 shadow-sm">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                {language === 'am' ? 'የዶርም ክፍል ቅያሬ ማመልከቻ' : 'Request Accommodation Transfer'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {language === 'am'
                  ? 'ክፍል ወይም ህንጻ ለመቀየር ጥያቄ ያቅርቡ:: ጥያቄዎች በመኖሪያ ኦፊሰሩ ተገምግመው ይወሰናሉ::'
                  : 'Apply to change rooms or switch buildings. Requests are reviewed by the Accommodation Officer.'}
              </p>
            </div>
          </div>

          {transferMsg && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 text-emerald-800 dark:text-emerald-300 text-xs rounded-xl flex items-center space-x-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
              <span>{transferMsg}</span>
            </div>
          )}

          <form onSubmit={handleTransferSubmit} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                {language === 'am' ? 'የአሁን ምደባ' : 'Current Assignment'}
              </label>
              <input
                type="text"
                value={`${getDormName(language, myApplication?.allocatedDorm || 'Block 45', dormitories)} - ${language === 'am' ? 'ክፍል' : 'Room'} ${myRoom?.roomNumber || 'B45-101'}`}
                disabled
                className="w-full px-3.5 py-2.5 bg-slate-100 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-600 dark:text-slate-400 font-medium"
              />
            </div>

            <div>
              <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                {language === 'am' ? 'የቅያሬው ምክንያት *' : 'Reason for Transfer Request *'}
              </label>
              <textarea
                rows={4}
                value={transferReason}
                onChange={(e) => setTransferReason(e.target.value)}
                placeholder={language === 'am' ? 'ምክንያትዎን በዝርዝር ይግለጹ (ምሳሌ፡ የጤና እክል፣ የጥናት ቡድን፣ የአካል ተደራሽነት)...' : 'State your justification (e.g. Health condition, department study group alignment, physical floor accessibility).'}
                className="w-full p-3 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-gradient-to-r from-sky-500 via-sky-600 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-extrabold rounded-xl text-xs sm:text-sm shadow-lg shadow-sky-500/25 transition-all cursor-pointer hover:scale-[1.01] active:scale-95"
            >
              {language === 'am' ? 'የቅያሬ ጥያቄውን ላክ' : 'Submit Transfer Request'}
            </button>
          </form>
        </div>
      )}

      {/* ==================================================== */}
      {/* TAB 4: MAINTENANCE COMPLAINTS DESK */}
      {/* ==================================================== */}
      {activeTab === 'complaints' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in fade-in">
          {/* Submit Complaint Form */}
          <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-slate-900/90 border-2 border-sky-200/90 dark:border-sky-500/30 shadow-lg dark:shadow-2xl space-y-4 relative overflow-hidden transition-all">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-sky-400 via-sky-500 to-blue-500" />
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-sky-100 dark:bg-sky-500/20 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-500/30 shadow-sm">
                <Wrench className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  {language === 'am' ? 'የዶርም ጥገና ችግር ሪፖርት ማድረጊያ' : 'Report Dormitory Maintenance Issue'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {language === 'am' ? 'የውሃ፣ ኤሌክትሪክ ወይም እቃ ብልሽትን በፍጥነት ሪፖርት ያድርጉ' : 'Report facility damages for rapid proctor & engineering dispatch'}
                </p>
              </div>
            </div>

            {complaintSuccessMsg && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 text-emerald-800 dark:text-emerald-300 text-xs rounded-xl flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{complaintSuccessMsg}</span>
              </div>
            )}

            <form onSubmit={handleComplaintSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                    {language === 'am' ? 'የብልሽት ዓይነት *' : 'Problem Category *'}
                  </label>
                  <select
                    value={complaintCategory}
                    onChange={(e) => setComplaintCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-white font-medium"
                  >
                    <option value="WATER_PLUMBING">{formatCategory(language, 'WATER_PLUMBING')}</option>
                    <option value="ELECTRICITY">{formatCategory(language, 'ELECTRICITY')}</option>
                    <option value="BED_FURNITURE">{formatCategory(language, 'BED_FURNITURE')}</option>
                    <option value="INTERNET_WIFI">{formatCategory(language, 'INTERNET_WIFI')}</option>
                    <option value="DOORS_WINDOWS">{formatCategory(language, 'DOORS_WINDOWS')}</option>
                    <option value="SANITATION_TOILET">{formatCategory(language, 'SANITATION_TOILET')}</option>
                    <option value="OTHER">{formatCategory(language, 'OTHER')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                    {language === 'am' ? 'ክፍል / ቦታ *' : 'Room / Location *'}
                  </label>
                  <input
                    type="text"
                    value={complaintRoom}
                    onChange={(e) => setComplaintRoom(e.target.value)}
                    placeholder="e.g. B45-101"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-white font-mono"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                  {language === 'am' ? 'የአስቸኳይነት ደረጃ' : 'Urgency Priority'}
                </label>
                <select
                  value={complaintPriority}
                  onChange={(e) => setComplaintPriority(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-white font-semibold"
                >
                  <option value="URGENT">{formatPriority(language, 'URGENT')}</option>
                  <option value="HIGH">{formatPriority(language, 'HIGH')}</option>
                  <option value="MEDIUM">{formatPriority(language, 'MEDIUM')}</option>
                  <option value="LOW">{formatPriority(language, 'LOW')}</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                  {language === 'am' ? 'የብልሽቱ ማብራሪያ *' : 'Description of Issue *'}
                </label>
                <textarea
                  rows={3}
                  value={complaintDesc}
                  onChange={(e) => setComplaintDesc(e.target.value)}
                  placeholder={language === 'am' ? 'ቴክኒሻኑ ተገቢውን መለዋወጫ ይዞ እንዲመጣ ብልሽቱን በዝርዝር ይግለጹ...' : 'Describe the defect in detail so our technicians bring proper spare parts.'}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-white"
                  required
                />
              </div>

              {/* Optional Photo Attachment */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-slate-700 dark:text-slate-300 font-bold">
                    {language === 'am' ? 'የብልሽቱ ፎቶ ያያይዙ' : 'Attach Damage Photo'}
                  </label>
                  <span className="text-[10px] text-cyan-700 dark:text-cyan-400 font-semibold px-2 py-0.5 rounded-full bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800">
                    {language === 'am' ? 'አማራጭ - አስፈላጊ ሆኖ ሲገኝ' : 'Optional - When Helpful'}
                  </span>
                </div>

                <input
                  type="file"
                  ref={complaintPhotoInputRef}
                  onChange={handleComplaintPhotoUpload}
                  accept="image/png, image/jpeg, image/jpg, image/webp"
                  className="hidden"
                />

                {complaintPhotoPreview ? (
                  <div className="relative rounded-xl overflow-hidden border border-cyan-400 dark:border-cyan-500/50 bg-slate-50 dark:bg-slate-950 p-2.5 flex items-center space-x-3 shadow-sm">
                    <img
                      src={complaintPhotoPreview}
                      alt="Damage defect preview"
                      className="w-14 h-14 rounded-lg object-cover border border-slate-300 dark:border-slate-700 shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                        {language === 'am' ? 'የተያያዘ የብልሽት ፎቶ' : 'Damage Photo Attached'}
                      </p>
                      <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                        {language === 'am' ? '✔ ለጥገና ኢንጂነሩ ይላካል' : '✔ Ready to dispatch to technician'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setComplaintPhotoPreview('')}
                      className="p-1.5 rounded-lg bg-red-100 hover:bg-red-200 dark:bg-red-950/80 dark:hover:bg-red-900 text-red-600 dark:text-red-300 text-xs font-bold transition cursor-pointer"
                      title={language === 'am' ? 'ፎቶ አስወግድ' : 'Remove Photo'}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => complaintPhotoInputRef.current?.click()}
                    className="w-full py-2.5 px-3 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-cyan-500 dark:hover:border-cyan-400 bg-slate-50 dark:bg-slate-950/50 text-slate-600 dark:text-slate-300 flex items-center justify-center space-x-2 transition cursor-pointer group"
                  >
                    <Camera className="w-4 h-4 text-slate-400 group-hover:text-cyan-500 transition-colors" />
                    <span className="text-xs font-medium group-hover:text-cyan-600 dark:group-hover:text-cyan-400">
                      {language === 'am' ? 'የተበላሸውን እቃ ወይም ቦታ ፎቶ ያያይዙ (አማራጭ)' : 'Attach defect photo (Optional - when necessary)'}
                    </span>
                  </button>
                )}
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-gradient-to-r from-sky-500 via-sky-600 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-extrabold rounded-xl text-xs sm:text-sm shadow-lg shadow-sky-500/25 transition-all cursor-pointer hover:scale-[1.01] active:scale-95"
              >
                {language === 'am' ? '🔧 የጥገና ጥያቄውን መዝግብ' : '🔧 Log Maintenance Ticket'}
              </button>
            </form>
          </div>

          {/* My Tickets List */}
          <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-slate-900/90 border-2 border-sky-200/90 dark:border-sky-500/30 shadow-lg dark:shadow-2xl space-y-4 relative overflow-hidden transition-all">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-cyan-400 via-sky-500 to-blue-500" />
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-sky-100 dark:bg-sky-500/20 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-500/30 shadow-sm">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  {language === 'am' ? 'የቀደምት ጥገና ጥያቄዎቼ' : 'My Maintenance Tickets'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {language === 'am' ? 'የቀረቡ የጥገና ጥያቄዎች ሁኔታና ማረጋገጫዎች' : 'Real-time repair progress & proctor notes'}
                </p>
              </div>
            </div>

            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {myComplaints.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-400">
                  {language === 'am' ? 'እስካሁን ያቀረቡት የጥገና ጥያቄ የለም::' : 'You have not submitted any maintenance complaints yet.'}
                </div>
              ) : (
                myComplaints.map((c) => (
                  <div key={c.id} className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-cyan-700 dark:text-cyan-400">{c.ticketNumber}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        c.status === 'COMPLETED' ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-400 border border-emerald-300' :
                        c.status === 'IN_PROGRESS' ? 'bg-blue-100 dark:bg-blue-950 text-blue-800 dark:text-blue-400 border border-blue-300' :
                        'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-400 border border-amber-300'
                      }`}>
                        {formatStatus(language, c.status)}
                      </span>
                    </div>

                    <div className="text-slate-800 dark:text-slate-300 font-medium">{c.description}</div>

                    {c.imageUrl && (
                      <div className="pt-1">
                        <button
                          type="button"
                          onClick={() => setPreviewModalImg(c.imageUrl!)}
                          className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-cyan-50 dark:bg-cyan-950/60 border border-cyan-200 dark:border-cyan-800 text-cyan-800 dark:text-cyan-300 text-[11px] font-bold hover:bg-cyan-100 dark:hover:bg-cyan-900 transition cursor-pointer"
                        >
                          <img src={c.imageUrl} alt="Damage defect" className="w-5 h-5 rounded object-cover border border-cyan-400" />
                          <Eye className="w-3.5 h-3.5" />
                          <span>{language === 'am' ? 'የብልሽቱን ፎቶ ተመልከት' : 'View Damage Photo'}</span>
                        </button>
                      </div>
                    )}
                    
                    <div className="text-[10px] text-slate-500 flex items-center justify-between pt-1 border-t border-slate-200 dark:border-slate-900">
                      <span>{language === 'am' ? 'ክፍል' : 'Room'}: {c.roomNumber} • {formatCategory(language, c.category)}</span>
                      <span>{c.createdAt}</span>
                    </div>

                    {c.repairNotes && (
                      <div className="p-2 bg-emerald-50 dark:bg-emerald-950/40 rounded border border-emerald-200 dark:border-emerald-800/40 text-[11px] text-emerald-800 dark:text-emerald-300">
                        {language === 'am' ? 'የቴክኒሻን ማስታወሻ፡ ' : 'Technician Note: '}{c.repairNotes}
                      </div>
                    )}

                    {c.dormStaffAcknowledged && (
                      <div className="p-2 bg-sky-50 dark:bg-sky-950/40 rounded border border-sky-200 dark:border-sky-800/40 text-[11px] text-sky-800 dark:text-sky-200">
                        <strong>{language === 'am' ? 'የዶርም ኃላፊ ማረጋገጫ፡ ' : 'Dormitory Staff Acknowledged: '}</strong>
                        {c.dormStaffName || 'Proctor'}{c.dormStaffNote ? ` — ${c.dormStaffNote}` : ''}
                      </div>
                    )}

                    {c.studentVerificationStatus === 'VERIFIED' && (
                      <div className="p-2 bg-emerald-100/70 dark:bg-emerald-950/50 rounded border border-emerald-300 dark:border-emerald-700 text-[11px] font-bold text-emerald-800 dark:text-emerald-300">
                        {language === 'am' ? '✓ በተማሪ ተረጋግጧል — ስራው ተጠናቋል' : '✓ Verified by Student — Work Confirmed Completed'}
                      </div>
                    )}

                    {c.studentVerificationStatus === 'REOPENED' && (
                      <div className="p-2 bg-red-50 dark:bg-red-950/50 rounded border border-red-300 dark:border-red-700 text-[11px] font-bold text-red-700 dark:text-red-300">
                        {language === 'am' ? '↻ በተማሪ ተመልሷል — ገና አልተፈታም' : '↻ Reopened by Student — Still Needs Repair'}
                        {c.studentVerificationNote ? `: ${c.studentVerificationNote}` : ''}
                      </div>
                    )}

                    {c.status === 'COMPLETED' && c.studentVerificationStatus !== 'VERIFIED' && (
                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => verifyComplaintAsStudent(c.id, 'VERIFIED', 'Confirmed completed by student')}
                          className="flex-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                        >
                          {language === 'am' ? '✓ ጥገናው ተጠናቋል (አረጋግጥ)' : '✓ Verify Work Completed'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const note = window.prompt(
                              language === 'am' ? 'ያልተፈታው ችግር ምንድን ነው?' : 'Briefly describe what is still not fixed:'
                            ) || 'Issue not resolved yet';
                            verifyComplaintAsStudent(c.id, 'REOPENED', note);
                          }}
                          className="flex-1 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-[11px] font-bold cursor-pointer"
                        >
                          {language === 'am' ? '↻ አልተፈታም (መልስ)' : '↻ Not Fixed — Reopen'}
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* TAB 5: AI HOUSING ASSISTANT CHATBOT */}
      {/* ==================================================== */}
      {activeTab === 'ai_chat' && (
        <div className="max-w-2xl mx-auto rounded-3xl bg-white dark:bg-slate-900/90 border-2 border-cyan-300/80 dark:border-cyan-500/40 shadow-xl flex flex-col h-[520px] overflow-hidden animate-in fade-in">
          {/* Chat Header */}
          <div className="p-4 bg-gradient-to-r from-sky-500 via-sky-600 to-blue-600 text-white flex items-center justify-between shadow-md">
            <div className="flex items-center space-x-3">
              <div className="p-2 rounded-xl bg-white/15 backdrop-blur-sm border border-white/30 text-white">
                <Bot className="w-5 h-5" />
              </div>
              <div>
                <div className="font-extrabold text-white text-sm flex items-center space-x-1.5">
                  <span>{language === 'am' ? 'የዋቸሞ ዩኒቨርሲቲ አይ-ረዳት' : 'Wachemo Housing AI'}</span>
                  <Sparkles className="w-3.5 h-3.5 text-yellow-300 animate-pulse" />
                </div>
                <div className="text-[10px] text-cyan-100 flex items-center space-x-1 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-300 animate-pulse"></span>
                  <span>{language === 'am' ? 'ዝግጁ • በእንግሊዝኛና በአማርኛ' : 'Online • English & Amharic'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Messages Body */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 text-xs">
            {chatMessages.map((msg) => (
              <div 
                key={msg.id}
                className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[80%] rounded-2xl p-3 ${
                  msg.sender === 'user'
                    ? 'bg-cyan-600 text-white font-medium rounded-br-none shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800/90 text-slate-800 dark:text-slate-200 rounded-bl-none border border-slate-200 dark:border-slate-700/80 shadow-sm'
                }`}>
                  <p className="leading-relaxed whitespace-pre-line">
                    {msg.sender === 'ai' && (msg.displayLang || language) === 'am' && msg.amharicText ? msg.amharicText : msg.text}
                  </p>
                  <div className={`text-[9px] mt-1 flex items-center justify-between gap-2 ${msg.sender === 'user' ? 'text-white/70 justify-end' : 'text-slate-400'}`}>
                    <span>{msg.time}</span>
                    {msg.sender === 'ai' && msg.poweredBy === 'PYTHON_ML' && (
                      <span className="px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-700 font-mono font-bold">
                        Python ML • {Math.round((msg.confidence || 0) * 100)}%
                      </span>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {isAiTyping && (
              <div className="flex justify-start">
                <div className="bg-slate-100 dark:bg-slate-800 p-3 rounded-2xl rounded-bl-none text-slate-500 text-xs flex items-center space-x-1.5">
                  <div className="w-2 h-2 rounded-full bg-cyan-500 animate-bounce"></div>
                  <div className="w-2 h-2 rounded-full bg-cyan-500 animate-bounce delay-100"></div>
                  <div className="w-2 h-2 rounded-full bg-cyan-500 animate-bounce delay-200"></div>
                </div>
              </div>
            )}
          </div>

          {/* Input Box */}
          <form onSubmit={handleSendMessage} className="p-3 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center space-x-2">
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={language === 'am' ? 'ጥያቄዎን እዚህ ይጻፉ (ለምሳሌ፡ የዶርም ሰዓት ስንት ነው?)...' : 'Ask about dorm rules, room change, curfew, maintenance...'}
              className="flex-1 px-4 py-2 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              className="p-2.5 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-xl transition cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}
      </div>

      {/* Enlarged Defect Photo Modal */}
      {previewModalImg && (
        <div 
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setPreviewModalImg(null)}
        >
          <div 
            className="relative max-w-lg w-full bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-2xl p-4 animate-in zoom-in-95" 
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-3">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <Camera className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                <span>{language === 'am' ? 'የተያያዘ የብልሽት ፎቶ' : 'Attached Maintenance Defect Photo'}</span>
              </h4>
              <button 
                onClick={() => setPreviewModalImg(null)} 
                className="p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                title={language === 'am' ? 'ዝጋ' : 'Close'}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="rounded-xl overflow-hidden bg-slate-950 flex items-center justify-center">
              <img src={previewModalImg} alt="Damage defect full view" className="w-full max-h-[70vh] object-contain" />
            </div>
            <div className="pt-3 text-right">
              <button
                onClick={() => setPreviewModalImg(null)}
                className="px-4 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold transition cursor-pointer"
              >
                {language === 'am' ? 'ዝጋ' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
