import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import { User } from '../types';
import { EmailSecurityModal } from '../components/common/EmailSecurityModal';
import {
  Lock,
  User as UserIcon,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  HelpCircle,
  X,
  LogIn,
  KeyRound,
  Mail,
  ShieldCheck,
  Send
} from 'lucide-react';

interface LoginPageProps {
  onBackToHome: () => void;
  onGoToRegister: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onBackToHome, onGoToRegister }) => {
  const { loginWithServerCheck, verifyStaffTempIdAndActivate, verifyUserLoginOtp, sendTemporaryIdToEmail } = useAuth();
  const { language } = useLanguage();
  const { theme } = useTheme();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [showEmailSecurityModal, setShowEmailSecurityModal] = useState(false);

  // Multi-account role picker when multiple staff/admin accounts share ylikneh@gmail.com
  const [accountChoices, setAccountChoices] = useState<User[]>([]);

  // Student / Staff / Admin Every-Login 6-Digit Email Verification State
  const [pendingStudentUser, setPendingStudentUser] = useState<User | null>(null);
  const [studentOtpCode, setStudentOtpCode] = useState('');
  const [studentOtpError, setStudentOtpError] = useState('');
  const [studentOtpNotice, setStudentOtpNotice] = useState('');
  const [isSendingStudentOtp, setIsSendingStudentOtp] = useState(false);
  const [isVerifyingStudentOtp, setIsVerifyingStudentOtp] = useState(false);

  // Staff First-Time Temporary ID Verification State
  const [pendingStaffUser, setPendingStaffUser] = useState<User | null>(null);
  const [staffTempId, setStaffTempId] = useState('');
  const [newStaffEmail, setNewStaffEmail] = useState('');
  const [newStaffPassword, setNewStaffPassword] = useState('');
  const [staffVerifyError, setStaffVerifyError] = useState('');
  const [staffVerifyNotice, setStaffVerifyNotice] = useState('');
  const [isSendingStaffTempId, setIsSendingStaffTempId] = useState(false);

  const dispatchStudentLoginOtp = async (user: User) => {
    setIsSendingStudentOtp(true);
    setStudentOtpError('');
    const purpose = user.role === 'STUDENT' ? 'STUDENT_LOGIN' : 'STAFF_LOGIN';
    const targetVerifyEmail = user.verificationEmail || user.email;
    setStudentOtpNotice(
      language === 'am'
        ? `ባለ 6 አሃዝ የማረጋገጫ ኮድ ወደ ${targetVerifyEmail} በመላክ ላይ...`
        : `Sending 6-digit verification code to ${targetVerifyEmail}...`
    );
    try {
      const res = await sendTemporaryIdToEmail(targetVerifyEmail, user.name, purpose);
      if (res.success) {
        setStudentOtpNotice(
          language === 'am'
            ? `ባለ 6 አሃዝ የማረጋገጫ ኮድ ወደ ${targetVerifyEmail} ተልኳል:: Gmail ኢንቦክስዎን (እና Spam) በመክፈት ኮዱን ከታች ያስገቡ::`
            : `A 6-digit verification code has been sent to ${targetVerifyEmail}. Check your Gmail inbox (and Spam folder) and enter it below.`
        );
      } else {
        setStudentOtpNotice('');
        setStudentOtpError(res.message);
      }
    } finally {
      setIsSendingStudentOtp(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (!identifier.trim()) {
      setLoginError(language === 'am' ? 'እባክዎ የተማሪ መታወቂያ ወይም ኢሜይል ያስገቡ' : 'Please enter your Student ID or Email.');
      return;
    }

    if (!password) {
      setLoginError(language === 'am' ? 'እባክዎ የይለፍ ቃል ያስገቡ' : 'Please enter your password.');
      return;
    }

    const result = await loginWithServerCheck(identifier, password);
    if (!result.success) {
      if (result.requiresAccountChoice && result.matchingAccounts && result.matchingAccounts.length > 0) {
        setPendingStaffUser(null);
        setPendingStudentUser(null);
        setAccountChoices(result.matchingAccounts);
        setLoginError('');
      } else if (result.requiresLoginEmailOtp && result.pendingUser) {
        setAccountChoices([]);
        setPendingStaffUser(null);
        setPendingStudentUser(result.pendingUser);
        setStudentOtpCode('');
        setStudentOtpError('');
        setLoginError('');
        void dispatchStudentLoginOtp(result.pendingUser);
      } else if (result.requiresTempIdVerification && result.pendingUser) {
        setAccountChoices([]);
        setPendingStudentUser(null);
        setPendingStaffUser(result.pendingUser);
        setNewStaffEmail(result.pendingUser.email || '');
        setNewStaffPassword('');
        setStaffTempId('');
        setStaffVerifyError('');
        setStaffVerifyNotice(result.message || '');
        setLoginError('');
      } else {
        setAccountChoices([]);
        setLoginError(result.message || (language === 'am' ? 'የተሳሳተ መረጃ ገብቷል::' : 'Invalid credentials.'));
      }
    }
  };

  const handleVerifyStudentOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingStudentUser) return;
    setStudentOtpError('');
    const digitsOnly = studentOtpCode.replace(/\D/g, '');
    if (digitsOnly.length !== 6) {
      setStudentOtpError(
        language === 'am'
          ? 'እባክዎ ትክክለኛ ባለ 6 አሃዝ ቁጥር ኮድ ያስገቡ::'
          : 'Please enter the exact 6-digit numeric verification code sent to your email.'
      );
      return;
    }
    setIsVerifyingStudentOtp(true);
    try {
      const res = await verifyUserLoginOtp({
        userId: pendingStudentUser.id,
        code: digitsOnly,
        pendingUser: pendingStudentUser,
      });
      if (!res.success) {
        setStudentOtpError(res.message);
      } else {
        setPendingStudentUser(null);
        setStudentOtpCode('');
      }
    } finally {
      setIsVerifyingStudentOtp(false);
    }
  };

  const handleVerifyStaffTempId = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingStaffUser) return;
    setStaffVerifyError('');

    if (!staffTempId.trim()) {
      setStaffVerifyError(
        language === 'am'
          ? 'እባክዎ ወደ ኢሜይልዎ የተላከውን ጊዜያዊ መታወቂያ (Temporary ID) ያስገቡ::'
          : 'Please enter the Temporary ID sent to your Gmail account.'
      );
      return;
    }

    if (newStaffPassword.trim() && newStaffPassword.trim().length < 6) {
      setStaffVerifyError(
        language === 'am'
          ? 'አዲሱ የይለፍ ቃል ቢያንስ 6 ፊደላት መሆን አለበት::'
          : 'New password must be at least 6 characters.'
      );
      return;
    }

    const normalizedNewEmail = newStaffEmail.trim().toLowerCase();
    const res = await verifyStaffTempIdAndActivate({
      userId: pendingStaffUser.id,
      tempId: staffTempId.trim(),
      newEmail: normalizedNewEmail && normalizedNewEmail !== pendingStaffUser.email.toLowerCase() ? normalizedNewEmail : undefined,
      newPassword: newStaffPassword.trim() || undefined,
    });

    if (!res.success) {
      setStaffVerifyError(res.message);
    } else {
      setPendingStaffUser(null);
    }
  };

  const handleResendStaffTempId = async () => {
    if (!pendingStaffUser) return;
    setIsSendingStaffTempId(true);
    setStaffVerifyError('');
    try {
      const res = await sendTemporaryIdToEmail(
        pendingStaffUser.verificationEmail || pendingStaffUser.email,
        pendingStaffUser.name,
        'STAFF_INVITE'
      );
      if (res.success) {
        setStaffVerifyNotice(res.message);
      } else {
        setStaffVerifyError(res.message);
      }
    } finally {
      setIsSendingStaffTempId(false);
    }
  };

  return (
    <div className="relative min-h-[calc(100vh-3.5rem)] flex items-center justify-center px-4 py-8 sm:py-12 overflow-hidden">

      {/* High-Brightness & Crisp Campus Image Background */}
      <div className="absolute inset-0 pointer-events-none">
        <img
          src="/assets/images/campus_gate.jpg"
          alt="Wachemo Campus"
          className="w-full h-full object-cover brightness-105 contrast-105"
        />
        {/* Subtle non-blurring overlay to guarantee crisp photo clarity */}
        <div className="absolute inset-0 bg-white/20 dark:bg-black/30" />
      </div>

      <div className="relative z-10 w-full max-w-md mx-auto">
        {/* Back to Home Button */}
        <button
          onClick={onBackToHome}
          className="inline-flex items-center space-x-1.5 px-3 py-1.5 rounded-xl bg-white/95 dark:bg-slate-900/90 hover:bg-white text-slate-800 dark:text-slate-200 text-xs font-bold shadow-md border border-slate-200 dark:border-slate-700 mb-4 transition-all hover:scale-105 cursor-pointer backdrop-blur-md"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{language === 'am' ? 'ወደ ዋናው ገጽ ይመለሱ' : 'Back to Home'}</span>
        </button>

        {/* Login Card with Pure Light Blue Theme */}
        <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 backdrop-blur-xl transition-all duration-300
          /* Light Mode: Pure Light Sky Blue */
          bg-gradient-to-br from-sky-50/95 via-white/95 to-sky-100/90 border-2 border-sky-400 shadow-2xl shadow-sky-950/20
          /* Dark Mode: Deep Sky Navy */
          dark:from-[#061229]/95 dark:via-[#0A1936]/95 dark:to-[#071636]/95 dark:border-sky-400/60 dark:shadow-sky-950/60"
        >
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-sky-400 via-sky-500 to-blue-500" />
          {/* Card Header */}
          <div className="text-center mb-6">
            <div className="inline-flex p-1.5 rounded-full bg-sky-100 dark:bg-sky-950/70 border-2 border-sky-400 mb-3 shadow-lg shadow-sky-400/20">
              <img
                src="/assets/images/wachemo_logo.jpg"
                alt="Wachemo Logo"
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-full object-cover bg-white"
              />
            </div>

            <div className="flex items-center justify-center space-x-1.5 text-sky-700 dark:text-cyan-400 font-bold text-xs font-mono uppercase tracking-wider mb-1">
              <LogIn className="w-3.5 h-3.5" />
              <span>{language === 'am' ? 'የተጠቃሚ መግቢያ' : 'Portal Sign In'}</span>
            </div>

            <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
              {language === 'am' ? 'ወደ ሲስተሙ ይግቡ' : 'Welcome to Wachemo Portal'}
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-xs mx-auto">
              {language === 'am'
                ? 'የተማሪ መታወቂያ ቁጥር ወይም ሰራተኛ ኢሜይል እና የይለፍ ቃል ያስገቡ'
                : 'Enter your Student ID or Official Staff Email to access your portal.'}
            </p>
          </div>

          {/* Error Banner */}
          {loginError && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-300 dark:border-red-500/60 text-red-700 dark:text-red-300 text-xs flex items-start space-x-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-500" />
              <span>{loginError}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                {language === 'am' ? 'የተማሪ መታወቂያ / ሰራተኛ ኢሜይል' : 'Student ID or Official Staff Email'} *
              </label>
              <div className="relative">
                <UserIcon className="absolute left-3.5 top-3 w-4 h-4 text-sky-600 dark:text-cyan-400" />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="e.g. WCU/2024/0001 or admin@wachemo.edu.et"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-50/90 dark:bg-slate-950/80 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 font-medium transition"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-800 dark:text-slate-200 mb-1.5">
                {language === 'am' ? 'የይለፍ ቃል' : 'Password'} *
              </label>
              <div className="relative">
                <Lock className="absolute left-3.5 top-3 w-4 h-4 text-sky-600 dark:text-cyan-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-10 py-2.5 bg-slate-50/90 dark:bg-slate-950/80 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 font-medium transition"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 bg-gradient-to-r from-sky-500 via-sky-600 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-extrabold rounded-xl shadow-lg shadow-sky-500/30 text-sm flex items-center justify-center space-x-2 transition-all duration-200 cursor-pointer hover:scale-[1.01]"
            >
              <span>{language === 'am' ? 'ወደ ሲስተሙ ግባ' : 'Sign In to Portal'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Role/Account Picker when multiple staff/admin accounts share ylikneh@gmail.com */}
          {accountChoices.length > 0 && (
            <div className="mt-5 p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/70 border border-sky-300 dark:border-sky-700 space-y-2.5 animate-in fade-in">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-sky-900 dark:text-sky-100">
                  {language === 'am'
                    ? 'የሚገቡበትን የስራ ድርሻ (Role) ይምረጡ — ኮድ ወደ ylikneh@gmail.com ይላካል'
                    : 'Choose Account Role — 6-digit code will be sent to ylikneh@gmail.com'}
                </span>
                <button
                  type="button"
                  onClick={() => setAccountChoices([])}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2">
                {accountChoices.map(acc => (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => {
                      setAccountChoices([]);
                      setPendingStudentUser(acc);
                      setStudentOtpCode('');
                      setStudentOtpError('');
                      void dispatchStudentLoginOtp(acc);
                    }}
                    className="w-full text-left p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-700 hover:border-sky-500 transition flex items-center justify-between cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white">{acc.name}</div>
                      <div className="text-[10px] font-mono text-sky-700 dark:text-sky-400">{acc.role} • {acc.studentId || acc.email}</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-sky-600 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Student Every-Login 6-Digit Email Verification Panel */}
          {pendingStudentUser && (
            <div className="mt-5 p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/70 border-2 border-sky-400 dark:border-sky-600 space-y-3 animate-in fade-in">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 text-sky-900 dark:text-sky-200 font-bold text-xs">
                  <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                  <span>
                    {pendingStudentUser.role === 'STUDENT'
                      ? (language === 'am' ? 'የተማሪ መግቢያ ባለ 6 አሃዝ የኢሜይል ማረጋገጫ' : 'Student 6-Digit Email Login Verification')
                      : (language === 'am' ? 'የሰራተኛ / አስተዳዳሪ ባለ 6 አሃዝ የኢሜይል ማረጋገጫ' : 'Staff / Admin 6-Digit Email Login Verification')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setPendingStudentUser(null);
                    setStudentOtpCode('');
                    setStudentOtpError('');
                    setStudentOtpNotice('');
                  }}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {studentOtpNotice && (
                <p className="text-[11px] text-sky-800 dark:text-sky-200 bg-white/80 dark:bg-slate-900/70 p-2.5 rounded-lg border border-sky-200 dark:border-sky-800">
                  {studentOtpNotice}
                </p>
              )}

              {studentOtpError && (
                <p className="text-[11px] text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/60 p-2.5 rounded-lg border border-red-200 dark:border-red-800">
                  {studentOtpError}
                </p>
              )}

              <form onSubmit={handleVerifyStudentOtp} className="space-y-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center justify-between">
                    <span>{language === 'am' ? 'ባለ 6 አሃዝ ኮድ *' : '6-Digit Email Code *'}</span>
                    <span className="font-mono text-sky-600 dark:text-sky-400">{studentOtpCode.length}/6</span>
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={studentOtpCode}
                    onChange={(e) => setStudentOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="w-full py-2.5 px-4 rounded-xl bg-white dark:bg-slate-900 border-2 border-sky-300 dark:border-sky-700 font-mono text-lg font-black tracking-[0.5em] text-center text-sky-800 dark:text-sky-200 focus:outline-none focus:ring-2 focus:ring-sky-500"
                    required
                    autoFocus
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void dispatchStudentLoginOtp(pendingStudentUser)}
                    disabled={isSendingStudentOtp}
                    className="px-3 py-2 rounded-xl border border-sky-300 dark:border-sky-700 text-[11px] font-bold text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/40 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3 h-3" />
                    <span>{isSendingStudentOtp ? (language === 'am' ? 'በመላክ ላይ...' : 'Sending...') : (language === 'am' ? 'እንደገና ላክ' : 'Resend Code')}</span>
                  </button>
                  <button
                    type="submit"
                    disabled={isVerifyingStudentOtp || studentOtpCode.length !== 6}
                    className="flex-1 py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
                  >
                    {isVerifyingStudentOtp
                      ? (language === 'am' ? 'በማረጋገጥ ላይ...' : 'Verifying...')
                      : (language === 'am' ? 'ኮዱን አረጋግጥና ግባ' : 'Verify 6-Digit Code & Sign In')}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Staff First-Time Temporary ID Verification Panel */}
          {pendingStaffUser && (
            <div className="mt-5 p-4 rounded-2xl bg-sky-50 dark:bg-sky-950/70 border border-sky-300 dark:border-sky-700 space-y-3 animate-in fade-in">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 text-sky-800 dark:text-sky-200 font-bold text-xs">
                  <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                  <span>
                    {language === 'am'
                      ? 'የሰራተኛ ኢሜይል ጊዜያዊ መታወቂያ ማረጋገጫ'
                      : 'Staff First-Login Email Verification'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingStaffUser(null)}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {staffVerifyNotice && (
                <p className="text-[11px] text-sky-800 dark:text-sky-200 bg-white/70 dark:bg-slate-900/60 p-2 rounded-lg border border-sky-200 dark:border-sky-800">
                  {staffVerifyNotice}
                </p>
              )}

              {staffVerifyError && (
                <p className="text-[11px] text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/60 p-2 rounded-lg border border-red-200 dark:border-red-800">
                  {staffVerifyError}
                </p>
              )}

              <form onSubmit={handleVerifyStaffTempId} className="space-y-2.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                    {language === 'am' ? 'ወደ ኢሜይል የተላከ ጊዜያዊ መታወቂያ *' : 'Temporary ID Sent to Email *'}
                  </label>
                  <div className="relative">
                    <KeyRound className="w-3.5 h-3.5 text-sky-600 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={staffTempId}
                      onChange={(e) => setStaffTempId(e.target.value.toUpperCase())}
                      placeholder="TMP-STF-XXXXXX"
                      className="w-full pl-8 pr-3 py-2 rounded-xl bg-white dark:bg-slate-900 border border-sky-300 dark:border-slate-700 font-mono text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {language === 'am' ? 'ኢሜይል ቀይር (አማራጭ)' : 'Update Email (Optional)'}
                    </label>
                    <input
                      type="email"
                      value={newStaffEmail}
                      onChange={(e) => setNewStaffEmail(e.target.value)}
                      className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-700 dark:text-slate-300 mb-1">
                      {language === 'am' ? 'አዲስ የይለፍ ቃል (አማራጭ)' : 'New Password (Optional)'}
                    </label>
                    <input
                      type="password"
                      value={newStaffPassword}
                      onChange={(e) => setNewStaffPassword(e.target.value)}
                      placeholder="Min 6 chars"
                      className="w-full px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={handleResendStaffTempId}
                    disabled={isSendingStaffTempId}
                    className="px-3 py-2 rounded-xl border border-sky-300 dark:border-sky-700 text-[11px] font-bold text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/40 flex items-center gap-1 cursor-pointer disabled:opacity-50"
                  >
                    <Send className="w-3 h-3" />
                    <span>{language === 'am' ? 'እንደገና ላክ' : 'Resend'}</span>
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs cursor-pointer"
                  >
                    {language === 'am' ? 'አረጋግጥና ወደ ዳሽቦርድ ግባ' : 'Verify Temporary ID & Enter Portal'}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* Switch to Register */}
          <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 text-center space-y-2.5">
            <button
              type="button"
              onClick={() => setShowEmailSecurityModal(true)}
              className="text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline flex items-center justify-center gap-1.5 mx-auto cursor-pointer"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>
                {language === 'am'
                  ? 'ኢሜይል ወይም የይለፍ ቃል በኢሜይል ማረጋገጫ ቀይር'
                  : 'Change Email or Reset Password via Email Verification'}
              </span>
            </button>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {language === 'am' ? 'አዲስ ተማሪ ነዎት?' : "Don't have an account yet?"}{' '}
              <button
                onClick={onGoToRegister}
                className="font-bold text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
              >
                {language === 'am' ? 'የተማሪ ምዝገባ' : 'Register Here'}
              </button>
            </p>

            <button
              type="button"
              onClick={() => setShowHelpModal(true)}
              className="mt-3 text-[11px] text-slate-500 dark:text-slate-400 hover:text-cyan-700 dark:hover:text-cyan-300 flex items-center justify-center space-x-1 mx-auto transition cursor-pointer"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{language === 'am' ? 'የመለያዎች መመሪያ (Test Accounts)' : 'Test Credentials Reference'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Credentials Reference Modal */}
      {showHelpModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <HelpCircle className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                <span>{language === 'am' ? 'የሙከራ መለያዎች ዝርዝር' : 'Quick Test Credentials'}</span>
              </h3>
              <button onClick={() => setShowHelpModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400">
              {language === 'am' ? 'የሁሉም ተጠቃሚዎች የጋራ የይለፍ ቃል፡ ' : 'Default password for all roles: '}{' '}
              <code className="text-cyan-600 dark:text-cyan-400 font-mono font-bold">password123</code>
              <span className="block text-[11px] text-sky-700 dark:text-sky-400 mt-1">
                {language === 'am'
                  ? 'የሰራተኞችና አስተዳዳሪ የማረጋገጫ ኮድ (OTP) ወደ ylikneh@gmail.com ይላካል::'
                  : 'Verification OTP codes for Staff & Admin are sent to ylikneh@gmail.com.'}
              </span>
            </p>

            <div className="space-y-2 text-xs max-h-72 overflow-y-auto">
              {[
                {
                  label: language === 'am' ? 'ዋና አስተዳዳሪ (ዶ/ር ሀብታሙ)' : 'Super Admin (Dr. Habtamu)',
                  id: 'admin@wachemo.edu.et',
                  roleColor: 'text-amber-600 dark:text-amber-400'
                },
                {
                  label: language === 'am' ? 'ተማሪ (አበበ ከበደ)' : 'Student (Abebe Kebede)',
                  id: 'WCU/2024/0001',
                  roleColor: 'text-cyan-600 dark:text-cyan-400'
                },
                {
                  label: language === 'am' ? 'የዶርም ኃላፊ (ፕሮክተር ታሪኩ)' : 'Dorm Manager (Proctor Tariku)',
                  id: 'dorm.mgr@wachemo.edu.et',
                  roleColor: 'text-indigo-600 dark:text-indigo-400'
                },
                {
                  label: language === 'am' ? 'የመኖሪያ ምደባ ኦፊሰር (ገነት)' : 'Accommodation Officer (Genet)',
                  id: 'accommodation@wachemo.edu.et',
                  roleColor: 'text-emerald-600 dark:text-emerald-400'
                },
                {
                  label: language === 'am' ? 'የንብረት አስተዳዳሪ (ሰለሞን)' : 'Property Manager (Solomon)',
                  id: 'property@wachemo.edu.et',
                  roleColor: 'text-purple-600 dark:text-purple-400'
                },
                {
                  label: language === 'am' ? 'የጥገና ኢንጂነር (ዳዊት)' : 'Maintenance Engineer (Dawit)',
                  id: 'maintenance@wachemo.edu.et',
                  roleColor: 'text-orange-600 dark:text-orange-400'
                }
              ].map((acc) => (
                <div
                  key={acc.id}
                  onClick={() => {
                    setIdentifier(acc.id);
                    setPassword('password123');
                    setShowHelpModal(false);
                  }}
                  className="p-2.5 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-cyan-500 cursor-pointer flex justify-between items-center transition"
                >
                  <div>
                    <div className={`font-bold ${acc.roleColor}`}>{acc.label}</div>
                    <div className="font-mono text-[11px] text-slate-500">{acc.id}</div>
                  </div>
                  <span className="text-[10px] text-cyan-600 dark:text-cyan-400 font-semibold">
                    {language === 'am' ? 'ምረጥ' : 'Select'}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-2 text-right">
              <button
                onClick={() => setShowHelpModal(false)}
                className="px-4 py-1.5 bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 text-xs font-semibold rounded-lg hover:bg-slate-300 dark:hover:bg-slate-700 transition cursor-pointer"
              >
                {language === 'am' ? 'ዝጋ' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}

      <EmailSecurityModal
        isOpen={showEmailSecurityModal}
        onClose={() => setShowEmailSecurityModal(false)}
        defaultEmail={identifier.includes('@') ? identifier.trim() : ''}
      />
    </div>
  );
};
