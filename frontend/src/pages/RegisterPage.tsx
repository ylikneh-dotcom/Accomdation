import React, { useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { StudentCategory } from '../types';
import { formatBatch, formatSemester } from '../utils/translationUtils';
import confetti from 'canvas-confetti';
import {
  ShieldCheck,
  ArrowLeft,
  SearchCheck,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Eye,
  EyeOff,
  Fingerprint,
  UserPlus,
  Camera,
  Upload,
  X,
  Phone
} from 'lucide-react';

interface RegisterPageProps {
  onBackToHome: () => void;
  onGoToLogin: () => void;
}

export const RegisterPage: React.FC<RegisterPageProps> = ({ onBackToHome, onGoToLogin }) => {
  const {
    registerAndVerifyStudent,
    colleges,
    departments,
    batches,
    semesters
  } = useAuth();
  const { language } = useLanguage();
  const { theme } = useTheme();

  // Form state
  const [studentCategory, setStudentCategory] = useState<StudentCategory>('SENIOR');
  const [studentId, setStudentId] = useState('');
  const [entranceId, setEntranceId] = useState('');
  const [nationalIdFan, setNationalIdFan] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [college, setCollege] = useState('');
  const [department, setDepartment] = useState('');
  const [batch, setBatch] = useState('Batch 2026');
  const [semester, setSemester] = useState('Semester 1');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Student Photo Upload State
  const [photo, setPhoto] = useState<string>('');
  const [photoError, setPhotoError] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Verification state
  const [isVerifying, setIsVerifying] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error' | 'flagged' | null;
    message: string;
  }>({ type: null, message: '' });

  // Filtered departments by selected college
  const filteredDepartments = departments.filter(d => {
    if (!college) return true;
    return d.collegeName === college;
  });

  const handleCollegeChange = (colName: string) => {
    setCollege(colName);
    const validDepts = departments.filter(d => d.collegeName === colName);
    if (!validDepts.some(d => d.name === department)) {
      setDepartment(validDepts.length > 0 ? validDepts[0].name : '');
    }
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        setPhotoError(language === 'am' ? 'የፎቶው መጠን ከ 5MB በታች መሆን አለበት::' : 'Photo size must be less than 5MB.');
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhoto(reader.result as string);
        setPhotoError('');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback({ type: null, message: '' });

    if (studentCategory === 'SENIOR') {
      if (!studentId || !fullName || !phone.trim() || !college || !department || !batch || !semester || !password) {
        setFeedback({
          type: 'error',
          message: language === 'am' ? 'እባክዎ ስልክ ቁጥርን ጨምሮ ሁሉንም መስኮች በትክክል ይሙሉ::' : 'All registration fields including Phone Number are required.'
        });
        return;
      }

      // MANDATORY ID FORMAT REQUIREMENT: "student id must form of WCU/batch/****"
      const idRegex = /^WCU\/\d{4}\/[A-Za-z0-9]{4}$/i;
      if (!idRegex.test(studentId.trim())) {
        setFeedback({
          type: 'error',
          message: language === 'am'
            ? 'የተማሪ መታወቂያ በ WCU/batch/**** ቅርጽ መሆን አለበት (ለምሳሌ፡ WCU/2026/0001)::'
            : 'Student ID must be in the format WCU/batch/**** (e.g. WCU/2026/0001).'
        });
        return;
      }
    } else {
      const fanDigits = nationalIdFan.replace(/\D/g, '');
      if (!entranceId.trim() || !fullName.trim() || !fanDigits || !phone.trim() || !password) {
        setFeedback({
          type: 'error',
          message: language === 'am'
            ? 'ለፍሬሽማን ወይም ሪሜዲያል ተማሪ የመግቢያ መታወቂያ (Entrance ID)፣ ሙሉ ስም፣ 16 አሃዝ ብሔራዊ መታወቂያ (FAN)፣ ስልክ ቁጥር እና የይለፍ ቃል ያስፈልጋል::'
            : 'Entrance ID, Official Full Name, 16-Digit National ID (FAN), Phone Number, and Password are required.'
        });
        return;
      }

      if (fanDigits.length !== 16) {
        setFeedback({
          type: 'error',
          message: language === 'am'
            ? `ብሔራዊ መታወቂያ / FAN ትክክለኛ 16 አሃዝ ቁጥር መሆን አለበት (አሁን የገባው ${fanDigits.length}/16 አሃዝ):: `
            : `National ID / FAN must be exactly 16 digits (currently ${fanDigits.length}/16 digits).`
        });
        return;
      }
    }

    // Validate phone number (at least 9 digits)
    const digitCount = phone.replace(/\D/g, '').length;
    if (digitCount < 9) {
      setFeedback({
        type: 'error',
        message: language === 'am'
          ? 'እባክዎ ትክክለኛ የሞባይል ስልክ ቁጥር ያስገቡ (ለምሳሌ፡ +251 911 223344 ወይም 0911223344)::'
          : 'Please enter a valid phone number (e.g. +251 911 223344 or 0911223344).'
      });
      return;
    }

    // MANDATORY PHOTO UPLOAD REQUIREMENT: "when student register must upload photo to see profile"
    if (!photo) {
      setFeedback({
        type: 'error',
        message: language === 'am'
          ? 'እባክዎ የተማሪ መታወቂያ ፎቶዎን ይጫኑ፤ ፎቶ ሳይኖር መመዝገብና ፕሮፋይል ማየት አይቻልም::'
          : 'Student ID photo upload is mandatory to view your profile and complete registration.'
      });
      return;
    }

    if (password !== confirmPassword) {
      setFeedback({
        type: 'error',
        message: language === 'am' ? 'የይለፍ ቃሎች አይመሳሰሉም::' : 'Passwords do not match.'
      });
      return;
    }

    if (password.length < 6) {
      setFeedback({
        type: 'error',
        message: language === 'am' ? 'የይለፍ ቃል ቢያንስ 6 ፊደላት ይኑረው::' : 'Password must be at least 6 characters.'
      });
      return;
    }

    setIsVerifying(true);

    setTimeout(() => {
      setIsVerifying(false);
      const regYearBatch = `Batch ${new Date().getFullYear()}`;
      const result = registerAndVerifyStudent({
        studentCategory,
        studentId,
        entranceId,
        nationalIdFan: studentCategory === 'SENIOR' ? undefined : nationalIdFan.replace(/\D/g, ''),
        fullName,
        phone: phone.trim(),
        collegeName: studentCategory === 'SENIOR' ? college : '',
        departmentName: studentCategory === 'SENIOR' ? department : '',
        batch: studentCategory === 'SENIOR' ? batch : regYearBatch,
        semester: studentCategory === 'SENIOR' ? semester : 'Semester 1',
        password,
        avatar: photo,
        photo
      });

      if (result.success) {
        confetti({
          particleCount: 150,
          spread: 80,
          origin: { y: 0.6 }
        });
        setFeedback({
          type: 'success',
          message: result.message
        });
      } else {
        setFeedback({
          type: result.flagReason ? 'flagged' : 'error',
          message: result.message
        });
      }
    }, 1400);
  };

  return (
    <div className="relative min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4 py-8 sm:py-12 overflow-hidden">
      
      {/* High-Brightness & Clear Campus Image Background */}
      <div className="absolute inset-0 pointer-events-none">
        <img
          src="/assets/images/dormitory_blocks.jpg"
          alt="Wachemo Campus Dormitory"
          className="w-full h-full object-cover brightness-105 contrast-105"
        />
        {/* Subtle non-blurring overlay to guarantee crisp photo clarity */}
        <div className="absolute inset-0 bg-white/20 dark:bg-black/30" />
      </div>

      <div className="relative z-10 w-full max-w-lg mx-auto">
        {/* Back to Home */}
        <button
          onClick={onBackToHome}
          className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white/95 dark:bg-slate-900/90 hover:bg-white text-slate-800 dark:text-slate-200 text-xs font-bold shadow-md border border-slate-200 dark:border-slate-700 mb-4 transition-all hover:scale-105 cursor-pointer backdrop-blur-md"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{language === 'am' ? 'ወደ ዋናው ገጽ ይመለሱ' : 'Back to Home'}</span>
        </button>

        {/* Card with Pure Light Blue Theme */}
        <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 backdrop-blur-xl transition-all duration-300
          /* Light Mode: Pure Light Sky Blue */
          bg-gradient-to-br from-sky-50/95 via-white/95 to-sky-100/90 border-2 border-sky-400 shadow-2xl shadow-sky-950/20
          /* Dark Mode: Deep Sleek Sky Slate */
          dark:from-[#061229]/95 dark:via-[#0A1936]/95 dark:to-[#071636]/95 dark:border-sky-400/60 dark:shadow-sky-950/60"
        >
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-sky-400 via-sky-500 to-blue-500" />
          {/* Header */}
          <div className="text-center mb-5">
            <div className="inline-flex p-1.5 rounded-full bg-sky-100 dark:bg-sky-950/70 border-2 border-sky-400 mb-3 shadow-lg shadow-sky-400/20">
              <img
                src="/assets/images/wachemo_logo.jpg"
                alt="Wachemo Logo"
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover bg-white"
              />
            </div>

            <div className="flex items-center justify-center space-x-1.5 text-sky-700 dark:text-sky-400 font-bold text-xs font-mono uppercase tracking-wider mb-1">
              <UserPlus className="w-3.5 h-3.5" />
              <span>{language === 'am' ? 'ይፋዊ የተማሪ ምዝገባ' : 'Student Verification & Registration'}</span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              {language === 'am' ? 'የተማሪዎች ይፋዊ ምዝገባ' : 'Official Student Registration'}
            </h2>

            <div className="mt-2 p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800/40">
              <p className="text-[11px] text-sky-800 dark:text-sky-300/90 flex items-start space-x-1.5 font-medium text-left">
                <Fingerprint className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>
                  {language === 'am'
                    ? 'ማረጋገጫ፡ ምዝገባው የሚጸድቀው በዋና አስተዳዳሪው ከተጫነው ይፋዊ የተማሪዎች ዝርዝር ጋር መረጃዎ ሲመሳከር ብቻ ነው::'
                    : 'Verification Rule: Your submitted information is verified in real-time against the Official Student List entered by the Super Admin.'}
                </span>
              </p>
            </div>
          </div>

          {/* Feedback Banner */}
          {feedback.type && (
            <div className={`mb-4 p-3 rounded-xl border text-xs flex items-start space-x-2 animate-in fade-in ${
              feedback.type === 'success'
                ? 'bg-emerald-50 dark:bg-emerald-950/70 border-emerald-300 dark:border-emerald-500/60 text-emerald-800 dark:text-emerald-300'
                : feedback.type === 'flagged'
                ? 'bg-amber-50 dark:bg-amber-950/70 border-amber-300 dark:border-amber-500/60 text-amber-800 dark:text-amber-300'
                : 'bg-red-50 dark:bg-red-950/70 border-red-300 dark:border-red-500/60 text-red-800 dark:text-red-300'
            }`}>
              {feedback.type === 'success' && <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />}
              {feedback.type === 'flagged' && <AlertCircle className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />}
              {feedback.type === 'error' && <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400 mt-0.5" />}
              <div>
                <div className="font-bold">
                  {feedback.type === 'success'
                    ? (language === 'am' ? 'ማረጋገጫው ተሳክቷል!' : 'Official Verification Passed!')
                    : feedback.type === 'flagged'
                    ? (language === 'am' ? 'ማስጠንቀቂያ፡ መረጃው ተጣቅሷል' : 'Flagged for Super Admin Review')
                    : (language === 'am' ? 'ማረጋገጫው አልተሳካም' : 'Verification Denied')}
                </div>
                <div className="mt-0.5 text-[11px] opacity-90">{feedback.message}</div>
              </div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3">
            {/* FIRST-TIME REGISTRATION: SELECT STUDENT TYPE (FRESHMAN, REMEDIAL, SENIOR) */}
            <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                {language === 'am' ? 'የተማሪ ሁኔታ ይምረጡ (Fresh / Remedial / Senior)' : 'Select Student Registration Type'} *
              </label>
              <div className="grid grid-cols-3 gap-2">
                {([
                  {
                    id: 'FRESHMAN' as StudentCategory,
                    labelEn: 'Freshman',
                    subEn: 'Entrance ID',
                    labelAm: 'ፍሬሽማን',
                    subAm: 'በመግቢያ መታወቂያ'
                  },
                  {
                    id: 'REMEDIAL' as StudentCategory,
                    labelEn: 'Remedial',
                    subEn: 'Entrance ID',
                    labelAm: 'ሪሜዲያል',
                    subAm: 'በመግቢያ መታወቂያ'
                  },
                  {
                    id: 'SENIOR' as StudentCategory,
                    labelEn: 'Senior',
                    subEn: 'WCU/batch/****',
                    labelAm: 'ነባር ተማሪ',
                    subAm: 'WCU/batch/****'
                  }
                ]).map(opt => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setStudentCategory(opt.id);
                      setFeedback({ type: null, message: '' });
                    }}
                    className={`p-2 rounded-xl border-2 text-center transition-all cursor-pointer ${
                      studentCategory === opt.id
                        ? 'bg-gradient-to-br from-sky-500 to-blue-600 border-sky-400 text-white shadow-md shadow-sky-500/25 scale-[1.02]'
                        : 'bg-sky-50/60 dark:bg-slate-950/70 border-sky-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-sky-400'
                    }`}
                  >
                    <div className="text-xs font-extrabold">{language === 'am' ? opt.labelAm : opt.labelEn}</div>
                    <div className={`text-[9px] font-mono mt-0.5 ${studentCategory === opt.id ? 'text-sky-100' : 'text-slate-500 dark:text-slate-400'}`}>
                      {language === 'am' ? opt.subAm : opt.subEn}
                    </div>
                  </button>
                ))}
              </div>

              {(studentCategory === 'FRESHMAN' || studentCategory === 'REMEDIAL') && (
                <div className="mt-2 p-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/60 border border-sky-300 dark:border-sky-500/40 text-[11px] text-sky-900 dark:text-sky-200 flex items-start space-x-2">
                  <Fingerprint className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                  <span>
                    {language === 'am'
                      ? 'በዋና አስተዳዳሪ የገባውን ሙሉ ስምዎን እና የመግቢያ መታወቂያዎን (Entrance ID) ያስገቡ:: ሲረጋገጥ ሲስተሙ በራሱ WCU/batch/**** መታወቂያ ይሰጥዎታል!'
                      : 'Enter the Full Name and Entrance ID recorded by Admin. Upon verification, the system automatically generates your official WCU/batch/**** ID!'}
                  </span>
                </div>
              )}
            </div>

            {/* ID (Student ID for Senior OR Entrance ID for Fresh/Remedial) & Full Name */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {studentCategory === 'SENIOR' ? (
                <div>
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                    {language === 'am' ? 'የተማሪ መታወቂያ (ID)' : 'Student ID'} *
                  </label>
                  <input
                    type="text"
                    value={studentId}
                    onChange={(e) => setStudentId(e.target.value)}
                    placeholder="e.g. WCU/2026/0002"
                    className="w-full px-3 py-2.5 bg-slate-50/90 dark:bg-slate-950/80 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 font-mono transition"
                    required
                  />
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                    {language === 'am' ? 'የመግቢያ መታወቂያ (Entrance ID)' : 'Entrance ID Number'} *
                  </label>
                  <input
                    type="text"
                    value={entranceId}
                    onChange={(e) => setEntranceId(e.target.value)}
                    placeholder={studentCategory === 'FRESHMAN' ? 'e.g. ENT/2026/1001' : 'e.g. REM/2026/2001'}
                    className="w-full px-3 py-2.5 bg-sky-50/70 dark:bg-slate-950/80 border border-sky-300 dark:border-sky-600 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 font-mono transition"
                    required
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                  {language === 'am' ? 'ሙሉ ስም' : 'Official Full Name'} *
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={
                    studentCategory === 'FRESHMAN'
                      ? 'e.g. Hanna Girma Tsegaye'
                      : studentCategory === 'REMEDIAL'
                      ? 'e.g. Bontu Tadesse Alemu'
                      : 'e.g. Tigist Haile Mengistu'
                  }
                  className="w-full px-3 py-2.5 bg-slate-50/90 dark:bg-slate-950/80 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 transition"
                  required
                />
              </div>
            </div>

            {/* Senior-Only Fields: College, Department, and Manual Batch Selection */}
            {studentCategory === 'SENIOR' && (
              <>
                {/* College */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                    {language === 'am' ? 'ኮሌጅ' : 'College'} *
                  </label>
                  <select
                    value={college}
                    onChange={(e) => handleCollegeChange(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50/90 dark:bg-slate-950/80 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-sky-500 transition"
                    required
                  >
                    <option value="">-- {language === 'am' ? 'ኮሌጅ ይምረጡ' : 'Select College'} --</option>
                    {colleges.filter(c => c.isActive).map(c => (
                      <option key={c.id} value={c.name}>
                        {language === 'am' ? c.amharicName : c.name} ({c.code})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Department */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1 flex items-center justify-between">
                    <span>
                      {language === 'am' ? 'ዲፓርትመንት' : 'Department'} *
                    </span>
                    <span className="text-[10px] text-sky-600 dark:text-sky-400 font-mono">
                      {college ? `${filteredDepartments.length} ${language === 'am' ? 'አሉ' : 'available'}` : (language === 'am' ? 'መጀመሪያ ኮሌጅ ይምረጡ' : 'Select college first')}
                    </span>
                  </label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    disabled={!college}
                    className="w-full px-3 py-2.5 bg-slate-50/90 dark:bg-slate-950/80 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-sky-500 disabled:opacity-50 transition"
                    required
                  >
                    <option value="">-- {language === 'am' ? 'ዲፓርትመንት ይምረጡ' : 'Select Department'} --</option>
                    {filteredDepartments.filter(d => d.isActive).map(d => (
                      <option key={d.id} value={d.name}>
                        {language === 'am' ? d.amharicName : d.name} ({d.code})
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            {/* Batch & Semester (Senior ONLY — hidden for Freshman/Remedial) */}
            {studentCategory === 'SENIOR' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                    {language === 'am' ? 'ባች' : 'Batch'} *
                  </label>
                  <select
                    value={batch}
                    onChange={(e) => setBatch(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50/90 dark:bg-slate-950/80 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-sky-500 transition"
                    required
                  >
                    {batches.filter(b => b.isActive).map(b => (
                      <option key={b.id} value={b.name}>
                        {formatBatch(language, b.name)} ({b.yearEC})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                    {language === 'am' ? 'ሴሚስተር' : 'Semester'} *
                  </label>
                  <select
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                    className="w-full px-3 py-2.5 bg-slate-50/90 dark:bg-slate-950/80 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-sky-500 transition"
                    required
                  >
                    {semesters.filter(s => s.isActive).map(s => (
                      <option key={s.id} value={s.name}>
                        {formatSemester(language, s.name)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div className="px-3.5 py-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-700 dark:text-slate-300">
                  {language === 'am' ? 'በምዝገባ ቀን የተሰላ ባች፡' : 'Auto Batch (Registration Date):'}
                </span>
                <span className="font-mono font-bold text-sky-700 dark:text-sky-300">
                  Batch {new Date().getFullYear()} • WCU/{new Date().getFullYear()}/****
                </span>
              </div>
            )}

            {/* Mandatory 16-Digit National ID / FAN (For Freshman & Remedial) */}
            {(studentCategory === 'FRESHMAN' || studentCategory === 'REMEDIAL') && (
              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1 flex items-center justify-between">
                  <span>
                    {language === 'am'
                      ? 'ብሔራዊ መታወቂያ (16 አሃዝ ቁጥር / FAN)'
                      : 'National ID (16-Digit Number / FAN)'} *
                  </span>
                  <span
                    className={`text-[10px] font-mono font-bold ${
                      nationalIdFan.replace(/\D/g, '').length === 16
                        ? 'text-sky-600 dark:text-sky-400'
                        : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {nationalIdFan.replace(/\D/g, '').length}/16 {language === 'am' ? 'አሃዝ' : 'digits'}
                  </span>
                </label>
                <div className="relative">
                  <Fingerprint className="absolute left-3 top-3 w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <input
                    type="text"
                    inputMode="numeric"
                    value={nationalIdFan}
                    onChange={(e) => {
                      const rawDigits = e.target.value.replace(/\D/g, '').slice(0, 16);
                      const grouped = rawDigits.replace(/(\d{4})(?=\d)/g, '$1 ');
                      setNationalIdFan(grouped);
                    }}
                    placeholder="1234 5678 9012 3456"
                    className="w-full pl-9 pr-3 py-2.5 bg-sky-50/70 dark:bg-slate-950/80 border border-sky-300 dark:border-sky-600 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 font-mono tracking-wider transition"
                    required
                  />
                </div>
              </div>
            )}

            {/* Mandatory Phone Number (All Student Types) */}
            <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                {language === 'am' ? 'የሞባይል ስልክ ቁጥር' : 'Phone Number'} *
              </label>
              <div className="relative">
                <Phone className="absolute left-3 top-3 w-4 h-4 text-sky-600 dark:text-sky-400" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. +251 911 223344 or 0911223344"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50/90 dark:bg-slate-950/80 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-500/20 font-mono transition"
                  required
                />
              </div>
            </div>

            {/* MANDATORY STUDENT PHOTO UPLOAD (Required to see profile) */}
            <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5 flex items-center justify-between">
                <span className="flex items-center space-x-1.5">
                  <Camera className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  <span>{language === 'am' ? 'የተማሪ ይፋዊ መታወቂያ ፎቶ' : 'Official Student ID Photo'} *</span>
                </span>
                <span className="text-[10px] text-sky-600 dark:text-sky-400 font-mono font-bold">
                  {language === 'am' ? 'ፕሮፋይል ለማየት ግዴታ ነው' : 'Required to view profile'}
                </span>
              </label>

              <div className="p-3.5 bg-sky-50/70 dark:bg-slate-950/80 border-2 border-dashed border-sky-300 dark:border-sky-600/50 rounded-2xl flex items-center space-x-4 transition hover:border-sky-500">
                {/* Photo Preview Avatar or Placeholder */}
                <div className="relative shrink-0">
                  {photo ? (
                    <div className="relative">
                      <img
                        src={photo}
                        alt="Uploaded Student Portrait"
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border-2 border-sky-500 shadow-md"
                      />
                      <div className="absolute -bottom-1 -right-1 p-1 bg-sky-500 rounded-full text-white shadow-sm" title="Verified Photo">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                      </div>
                    </div>
                  ) : (
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-sky-100/80 dark:bg-sky-950/60 border border-sky-300 dark:border-sky-700 flex flex-col items-center justify-center text-sky-600 dark:text-sky-400">
                      <Camera className="w-6 h-6 mb-1 text-sky-500" />
                      <span className="text-[9px] font-bold uppercase">{language === 'am' ? 'ፎቶ የለም' : 'No Photo'}</span>
                    </div>
                  )}
                </div>

                {/* Upload Action & Instruction */}
                <div className="flex-1 min-w-0">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handlePhotoChange}
                    accept="image/png, image/jpeg, image/jpg, image/webp"
                    className="hidden"
                    id="student-photo-file-input"
                  />
                  <div className="flex items-center space-x-2">
                    <label
                      htmlFor="student-photo-file-input"
                      className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white text-xs font-bold shadow-md shadow-sky-500/20 transition-all cursor-pointer inline-flex items-center space-x-1.5 hover:scale-105 active:scale-95"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{photo ? (language === 'am' ? 'ፎቶ ቀይር' : 'Change Photo') : (language === 'am' ? 'ፎቶ ይጫኑ (Upload)' : 'Upload Photo')}</span>
                    </label>

                    {photo && (
                      <button
                        type="button"
                        onClick={() => setPhoto('')}
                        className="p-2 rounded-xl bg-red-50 hover:bg-red-100 dark:bg-red-950/50 dark:hover:bg-red-900/60 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800 text-xs transition cursor-pointer"
                        title="Remove photo"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1.5 leading-snug">
                    {photo ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center space-x-1">
                        <CheckCircle2 className="w-3 h-3 inline shrink-0" />
                        <span>{language === 'am' ? 'የተማሪ መታወቂያ ፎቶ ተመርጧል::' : 'Student ID photo ready.'}</span>
                      </span>
                    ) : (
                      <span>{language === 'am' ? 'የቅርብ ጊዜ ጥርት ያለ የፊት ፎቶ ይስቀሉ (JPG/PNG, Max 5MB)' : 'Upload clear portrait photo to see profile (JPG/PNG, Max 5MB)'}</span>
                    )}
                  </p>

                  {photoError && (
                    <p className="text-[10px] text-red-500 font-bold mt-1">{photoError}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Passwords */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                  {language === 'am' ? 'የይለፍ ቃል' : 'Password'} *
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full px-3 pr-9 py-2.5 bg-slate-50/90 dark:bg-slate-950/80 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 transition"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-2.5 top-3 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1">
                  {language === 'am' ? 'የይለፍ ቃል ያረጋግጡ' : 'Confirm Password'} *
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-3 py-2.5 bg-slate-50/90 dark:bg-slate-950/80 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:outline-none focus:border-emerald-500 transition"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isVerifying}
              className="w-full mt-2 py-3 px-4 bg-gradient-to-r from-sky-500 via-sky-600 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-extrabold rounded-xl shadow-lg shadow-sky-500/30 text-sm flex items-center justify-center space-x-2 transition-all duration-200 cursor-pointer hover:scale-[1.01] disabled:opacity-50"
            >
              {isVerifying ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>{language === 'am' ? 'ከይፋዊ ሰነድ ጋር እየተመሳከረ ነው...' : 'Verifying against Official Roster...'}</span>
                </>
              ) : (
                <>
                  <SearchCheck className="w-4 h-4" />
                  <span>{language === 'am' ? 'አረጋግጥና ተመዝገብ' : 'Verify & Complete Registration'}</span>
                </>
              )}
            </button>
          </form>

          {/* Switch to Login */}
          <div className="mt-5 pt-3 border-t border-slate-200 dark:border-slate-800 text-center">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {language === 'am' ? 'ቀደም ሲል ተመዝግበዋል?' : 'Already have an account?'}{' '}
              <button
                onClick={onGoToLogin}
                className="font-bold text-sky-700 dark:text-cyan-400 hover:underline cursor-pointer"
              >
                {language === 'am' ? 'ወደ መግቢያ ይሂዱ' : 'Sign In to Portal'}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
