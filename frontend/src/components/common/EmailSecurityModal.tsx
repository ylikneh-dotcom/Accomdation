import React, { useEffect, useState } from 'react';
import { X, Mail, KeyRound, ShieldCheck, CheckCircle2, AlertCircle, Send, Lock, Eye, EyeOff, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

interface EmailSecurityModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultEmail?: string;
}

export const EmailSecurityModal: React.FC<EmailSecurityModalProps> = ({
  isOpen,
  onClose,
  defaultEmail = '',
}) => {
  const { sendTemporaryIdToEmail, changeCredentialsByEmail, role } = useAuth();
  const isStaffMember = Boolean(role && ['DORMITORY_MANAGER', 'ACCOMMODATION_OFFICER', 'PROPERTY_MANAGER', 'MAINTENANCE_STAFF'].includes(role));
  const { language } = useLanguage();

  const [step, setStep] = useState<'REQUEST' | 'VERIFY' | 'DONE'>('REQUEST');
  const [currentEmail, setCurrentEmail] = useState(defaultEmail);
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [tempIdInput, setTempIdInput] = useState('');
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setStep('REQUEST');
      setCurrentEmail(defaultEmail || '');
      setNewEmail('');
      setNewPassword('');
      setConfirmPassword('');
      setTempIdInput('');
      setStatusMessage(null);
      setErrorMessage(null);
      setIsBusy(false);
    }
  }, [isOpen, defaultEmail]);

  if (!isOpen) return null;

  const handleSendTempId = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    const trimmedCurrent = currentEmail.trim().toLowerCase();
    const trimmedNewEmail = newEmail.trim().toLowerCase();

    if (!trimmedCurrent || !trimmedCurrent.includes('@')) {
      setErrorMessage(
        language === 'am'
          ? 'እባክዎ ትክክለኛ የአሁኑን ኢሜይል አድራሻ ያስገቡ።'
          : 'Please enter a valid current email address.'
      );
      return;
    }

    if (!trimmedNewEmail && !newPassword) {
      setErrorMessage(
        language === 'am'
          ? 'እባክዎ አዲስ ኢሜይል ወይም አዲስ የይለፍ ቃል (ወይም ሁለቱንም) ያስገቡ።'
          : 'Please enter a new email address or a new password (or both) to update.'
      );
      return;
    }

    if (trimmedNewEmail && !trimmedNewEmail.includes('@')) {
      setErrorMessage(
        language === 'am' ? 'አዲሱ ኢሜይል ትክክለኛ አይደለም።' : 'Please enter a valid new email address.'
      );
      return;
    }

    if (newPassword && newPassword.length < 6) {
      setErrorMessage(
        language === 'am'
          ? 'አዲሱ የይለፍ ቃል ቢያንስ 6 ቁምፊዎች መሆን አለበት።'
          : 'New password must be at least 6 characters.'
      );
      return;
    }

    if (newPassword && newPassword !== confirmPassword) {
      setErrorMessage(
        language === 'am' ? 'የይለፍ ቃሎች አይመሳሰሉም።' : 'New passwords do not match.'
      );
      return;
    }

    const targetEmail = trimmedNewEmail || trimmedCurrent;
    const purpose = trimmedNewEmail ? 'CHANGE_EMAIL' : 'CHANGE_PASSWORD';

    setIsBusy(true);
    try {
      const res = await sendTemporaryIdToEmail(
        targetEmail,
        trimmedCurrent,
        purpose
      );
      if (!res.success) {
        setErrorMessage(res.message);
      } else {
        setStatusMessage(
          language === 'am'
            ? `ጊዜያዊ መታወቂያ (Temporary ID) ወደ ${targetEmail} Gmail አድራሻ ተልኳል። እባክዎ Gmail ኢንቦክስዎን ይመልከቱ።`
            : `Temporary ID sent to ${targetEmail}. Check your Gmail inbox (and Spam folder) and enter the code below.`
        );
        setStep('VERIFY');
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleVerifyAndApply = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setStatusMessage(null);

    if (!tempIdInput.trim()) {
      setErrorMessage(
        language === 'am'
          ? 'እባክዎ ወደ ኢሜይልዎ የተላከውን ጊዜያዊ መታወቂያ ያስገቡ።'
          : 'Please enter the Temporary ID sent to the email.'
      );
      return;
    }

    setIsBusy(true);
    try {
      const res = await changeCredentialsByEmail({
        currentEmail: currentEmail.trim(),
        tempId: tempIdInput.trim(),
        newEmail: newEmail.trim() || undefined,
        newPassword: newPassword || undefined,
      });

      if (!res.success) {
        setErrorMessage(res.message);
      } else {
        setStatusMessage(res.message);
        setStep('DONE');
      }
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-700 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-sky-600 to-blue-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5" />
            <div>
              <h3 className="font-bold text-base leading-tight">
                {language === 'am' ? 'በኢሜይል ማረጋገጫ መረጃ መቀየር' : 'Email Verification & Security'}
              </h3>
              <p className="text-[11px] text-sky-100">
                {language === 'am'
                  ? 'ኢሜይል ወይም የይለፍ ቃል በጊዜያዊ መታወቂያ ይቀይሩ'
                  : 'Change Email or Password using Temporary ID'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/15 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {errorMessage && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/40 flex items-start gap-2.5 text-xs text-red-700 dark:text-red-300">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {statusMessage && step !== 'DONE' && (
            <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-900/20 border border-sky-200 dark:border-sky-800/40 flex items-start gap-2.5 text-xs text-sky-800 dark:text-sky-200">
              <Mail className="w-4 h-4 shrink-0 mt-0.5 text-sky-600 dark:text-sky-400" />
              <p>{statusMessage}</p>
            </div>
          )}

          {step === 'REQUEST' && (
            <form onSubmit={handleSendTempId} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {language === 'am' ? 'የአሁኑ ኢሜይል አድራሻ *' : 'Current Registered Email *'}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-sky-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={currentEmail}
                    onChange={(e) => setCurrentEmail(e.target.value)}
                    placeholder="user@wcu.edu.et"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-sky-50/40 dark:bg-slate-800 border border-sky-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {language === 'am' ? 'አዲስ ኢሜይል አድራሻ (አማራጭ)' : 'New Email Account (Optional)'}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="new.email@wcu.edu.et"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                {isStaffMember && newEmail.trim() && (
                  <p className="text-[11px] text-amber-700 dark:text-amber-300 mt-1.5 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/40 rounded-lg px-2.5 py-1.5">
                    {language === 'am'
                      ? 'ማሳሰቢያ፡ የሰራተኛ ኢሜይል ለውጥ የሚተገበረው በዋና አስተዳዳሪ (Super Admin) ከተረጋገጠ በኋላ ብቻ ነው::'
                      : 'Note: Staff email changes only take effect after Super Admin approves & verifies your request.'}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {language === 'am' ? 'አዲስ የይለፍ ቃል (አማራጭ)' : 'New Password (Optional)'}
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••"
                      className="w-full pl-9 pr-8 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {language === 'am' ? 'የይለፍ ቃሉን ያረጋግጡ' : 'Confirm Password'}
                  </label>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••"
                    disabled={!newPassword}
                    className="w-full px-3 py-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500 disabled:opacity-50"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isBusy}
                className="w-full py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-all disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                <span>
                  {isBusy
                    ? language === 'am' ? 'በመላክ ላይ...' : 'Sending Temporary ID...'
                    : language === 'am' ? 'ጊዜያዊ መታወቂያ ወደ ኢሜይል ላክ' : 'Send Temporary ID to Email'}
                </span>
              </button>
            </form>
          )}

          {step === 'VERIFY' && (
            <form onSubmit={handleVerifyAndApply} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {language === 'am' ? 'ወደ ኢሜይል የተላከ ጊዜያዊ መታወቂያ *' : 'Temporary ID Sent to Email *'}
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-sky-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={tempIdInput}
                    onChange={(e) => setTempIdInput(e.target.value.toUpperCase())}
                    placeholder="TMP-WCU-XXXXXX"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-sky-50/40 dark:bg-slate-800 border border-sky-300 dark:border-slate-600 font-mono text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
              </div>

              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep('REQUEST')}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  {language === 'am' ? 'ተመለስ' : 'Back'}
                </button>
                <button
                  type="submit"
                  disabled={isBusy}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all disabled:opacity-60"
                >
                  <span>
                    {isBusy
                      ? language === 'am' ? 'በማረጋገጥ ላይ...' : 'Verifying...'
                      : language === 'am' ? 'አረጋግጥና ለውጡን አስቀምጥ' : 'Verify & Save Changes'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {step === 'DONE' && (
            <div className="text-center py-4 space-y-4">
              <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-slate-900 dark:text-white">
                  {language === 'am' ? 'ለውጡ በተሳካ ሁኔታ ተጠናቋል' : 'Verified & Updated'}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400">{statusMessage}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-full py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-semibold text-sm"
              >
                {language === 'am' ? 'ዝጋ' : 'Done'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
