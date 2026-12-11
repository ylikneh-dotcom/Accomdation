import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { getDeptName, getStudentName, formatBatch } from '../../utils/translationUtils';
import {
  CreditCard,
  ShieldCheck,
  Lock,
  Printer,
  CheckCircle2,
  Sparkles,
  AlertCircle,
  QrCode,
  UserCheck
} from 'lucide-react';

export const StudentIdCardPanel: React.FC = () => {
  const {
    currentUser,
    officialStudents,
    departments,
    generateStudentIdCardOnce
  } = useAuth();
  const { language } = useLanguage();

  const [genFeedback, setGenFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!currentUser) return null;

  const isGenerated = Boolean(currentUser.idCardGenerated);
  const studentDisplayName = getStudentName(language, currentUser.name, officialStudents);
  const deptDisplay = getDeptName(language, currentUser.departmentName || 'General Freshman', departments);
  const batchDisplay = formatBatch(language, currentUser.batch || 'Batch 2026');
  const categoryLabel =
    currentUser.studentCategory === 'FRESHMAN'
      ? language === 'am'
        ? 'ፍሬሽማን ተማሪ'
        : 'FRESHMAN'
      : currentUser.studentCategory === 'REMEDIAL'
      ? language === 'am'
        ? 'ሪሜዲያል ተማሪ'
        : 'REMEDIAL'
      : language === 'am'
      ? 'ነባር ተማሪ'
      : 'SENIOR';

  const qrPayload = JSON.stringify({
    studentId: currentUser.studentId || 'WCU/2026/0001',
    entranceId: currentUser.entranceId || undefined,
    nationalIdFan: currentUser.nationalIdFan || undefined,
    fullName: currentUser.name,
    category: currentUser.studentCategory || 'SENIOR',
    department: currentUser.departmentName || 'Software Engineering',
    batch: currentUser.batch || 'Batch 2026',
    academicYear: '2026/27',
    serial: currentUser.idCardSerial || 'ISSUED-CR80',
    verified: true
  });

  const handleGenerateOnce = () => {
    const res = generateStudentIdCardOnce();
    setGenFeedback({
      type: res.success ? 'success' : 'error',
      text: res.message
    });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-in fade-in max-w-5xl mx-auto">
      {/* Top Control & One-Time Generation Status Card */}
      <div className="no-print p-6 rounded-3xl bg-gradient-to-r from-sky-50 via-white to-sky-100/80 dark:from-[#071129] dark:via-[#0D1E42] dark:to-[#071636] border-2 border-sky-300/90 dark:border-sky-500/40 shadow-lg relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-sky-400 via-sky-500 to-blue-500" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start space-x-3.5">
            <div className="p-3 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-lg shadow-sky-500/25 shrink-0">
              <CreditCard className="w-7 h-7" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
                  {language === 'am'
                    ? 'ዓለም አቀፍ ደረጃ የተማሪ መታወቂያ (CR80)'
                    : 'International Standard Student ID Card (CR80)'}
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-500/40">
                  ISO/IEC 7810 ID-1 • 85.60 × 53.98 mm
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                {language === 'am'
                  ? 'የፊት እና የጀርባ ገጽ ያለው ይፋዊ የዩኒቨርሲቲ መታወቂያ ካርድ:: ማሳሰቢያ፡ መታወቂያ ካርድ የሚመነጨው አንድ ጊዜ ብቻ ነው!'
                  : 'Official two-sided Front & Back ID Card at international CR80 credit-card dimensions. Strict Rule: Generation is permitted ONE TIME ONLY.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {!isGenerated ? (
              <button
                type="button"
                onClick={handleGenerateOnce}
                className="px-5 py-3 rounded-xl bg-gradient-to-r from-sky-500 via-sky-600 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-sky-500/30 flex items-center space-x-2 transition-all hover:scale-[1.02] active:scale-95 cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                <span>
                  {language === 'am'
                    ? 'መታወቂያ ካርድ ፍጠር (1 ጊዜ ብቻ)'
                    : 'Generate Official ID Card (One-Time Only)'}
                </span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled
                  className="px-4 py-2.5 rounded-xl bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 border border-sky-300 dark:border-sky-500/40 text-xs font-bold flex items-center space-x-1.5 cursor-not-allowed opacity-90"
                  title={language === 'am' ? 'መታወቂያ ካርድ አንድ ጊዜ ተፈጥሯል' : 'One-time generation limit reached'}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>
                    {language === 'am' ? 'ተፈጥሯል (1 / 1 ተጠናቋል)' : 'Generated Once (Locked)'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white text-xs font-bold shadow-md shadow-sky-500/25 flex items-center space-x-1.5 transition cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>{language === 'am' ? 'አትም (85.6 × 53.98 mm)' : 'Print Front & Back (CR80)'}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Auto-Generated Student ID highlight for Freshman / Remedial */}
        {(currentUser.studentCategory === 'FRESHMAN' || currentUser.studentCategory === 'REMEDIAL') && (
          <div className="mt-4 p-3.5 rounded-2xl bg-sky-100/70 dark:bg-sky-950/60 border border-sky-300 dark:border-sky-500/40 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center space-x-2 text-sky-900 dark:text-sky-200 font-bold">
              <UserCheck className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
              <span>
                {language === 'am'
                  ? `የእርስዎ ${categoryLabel} ይፋዊ የተማሪ መታወቂያ (በሲስተም የተፈጠረ)፡`
                  : `Your Official ${categoryLabel} Student ID (System Auto-Generated):`}
              </span>
              <span className="font-mono font-black px-2.5 py-0.5 rounded-lg bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 border border-sky-300 dark:border-sky-600">
                {currentUser.studentId}
              </span>
            </div>
            {currentUser.entranceId && (
              <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                {language === 'am' ? 'የመግቢያ ቁጥር፡' : 'Verified Entrance ID:'} <strong>{currentUser.entranceId}</strong>
              </span>
            )}
          </div>
        )}

        {genFeedback && (
          <div
            className={`mt-4 p-3 rounded-xl border text-xs flex items-center space-x-2 ${
              genFeedback.type === 'success'
                ? 'bg-sky-100/80 dark:bg-sky-950/80 border-sky-400 text-sky-900 dark:text-sky-200'
                : 'bg-red-50 dark:bg-red-950/80 border-red-300 text-red-700 dark:text-red-300'
            }`}
          >
            {genFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-sky-600 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-500 shrink-0" />
            )}
            <span className="font-semibold">{genFeedback.text}</span>
          </div>
        )}
      </div>

      {/* BEFORE GENERATION: LOCKED GATE STATE */}
      {!isGenerated ? (
        <div className="no-print p-8 rounded-3xl bg-white dark:bg-slate-900/90 border-2 border-dashed border-sky-300 dark:border-sky-500/40 shadow-md text-center space-y-4">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-sky-100 dark:bg-sky-950/80 border border-sky-300 dark:border-sky-500/40 flex items-center justify-center text-sky-600 dark:text-sky-400">
            <CreditCard className="w-8 h-8" />
          </div>
          <div className="max-w-lg mx-auto space-y-2">
            <h4 className="text-base font-black text-slate-900 dark:text-white">
              {language === 'am'
                ? 'የፊት እና የጀርባ መታወቂያ ካርድ ለማዘጋጀት ዝግጁ ነዎት'
                : 'Ready to Issue Your Official Two-Sided CR80 ID Card'}
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {language === 'am'
                ? `የተረጋገጠ መረጃዎ (${studentDisplayName} • ${currentUser.studentId}) እና ፎቶዎ ዝግጁ ነው:: ከላይ ያለውን "መታወቂያ ካርድ ፍጠር" ቁልፍ ሲጫኑ በዓለም አቀፍ መጠን (85.60mm × 53.98mm) የፊት እና የጀርባ ገጽ አንድ ጊዜ ብቻ ይፈጠራል::`
                : `Your verified record (${studentDisplayName} • ${currentUser.studentId}) and uploaded portrait photo are ready. Clicking Generate will permanently issue your Front Page & Back Page ID card in ISO CR80 format (85.60 × 53.98 mm). You can only generate this card ONCE.`}
            </p>
          </div>
          <button
            type="button"
            onClick={handleGenerateOnce}
            className="px-6 py-3 rounded-xl bg-gradient-to-r from-sky-500 via-sky-600 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white text-xs sm:text-sm font-extrabold shadow-lg shadow-sky-500/30 inline-flex items-center space-x-2 transition-all hover:scale-105 active:scale-95 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {language === 'am' ? 'አሁን መታወቂያ ካርድ ፍጠር (1 ጊዜ ብቻ)' : 'Generate Front & Back ID Card Now (One-Time)'}
            </span>
          </button>
        </div>
      ) : (
        /* AFTER ONE-TIME GENERATION: RENDER INTERNATIONAL CR80 FRONT & BACK PAGES */
        <div className="id-card-print-area space-y-6">
          {/* Print Header Info */}
          <div className="no-print flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-2xl bg-sky-100/80 dark:bg-sky-950/60 border border-sky-300 dark:border-sky-500/40 text-xs">
            <span className="font-bold text-sky-900 dark:text-sky-200 flex items-center space-x-2">
              <ShieldCheck className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>
                {language === 'am'
                  ? `የተፈጠረው መታወቂያ ቁጥር፡ ${currentUser.idCardSerial} • የተዘጋጀበት ቀን፡ ${currentUser.idCardGeneratedAt}`
                  : `Issued Card Serial: ${currentUser.idCardSerial} • Issued On: ${currentUser.idCardGeneratedAt}`}
              </span>
            </span>
            <span className="font-mono text-[11px] font-bold text-sky-700 dark:text-sky-300">
              CR80 Size: 85.60 mm × 53.98 mm (3.375" × 2.125")
            </span>
          </div>

          {/* TWO-SIDED INTERNATIONAL CR80 CARDS GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 justify-items-center items-start">
            {/* ==================== */}
            {/* FRONT PAGE (CR80)    */}
            {/* ==================== */}
            <div className="w-full space-y-2 flex flex-col items-center">
              <span className="no-print text-xs font-mono font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300 text-center">
                {language === 'am' ? 'የፊት ገጽ (Front Page — 85.60 × 53.98 mm)' : 'Front Page — ISO CR80 (85.60 × 53.98 mm)'}
              </span>

              {/* Exact CR80 Aspect Ratio Card (85.6 / 53.98 ≈ 1.5858) */}
              <div
                className="cr80-card relative w-full max-w-[380px] aspect-[85.6/53.98] rounded-2xl overflow-hidden shadow-2xl border-2 border-sky-400 bg-gradient-to-br from-sky-50 via-white to-sky-100 text-slate-900 flex flex-col justify-between select-none"
              >
                {/* Top Header Strip */}
                <div className="bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#38BDF8] px-3.5 py-2 flex items-center justify-between text-white shadow-sm">
                  <div className="flex items-center space-x-2 min-w-0">
                    <img
                      src="/assets/images/wachemo_logo.jpg"
                      alt="WCU Logo"
                      className="w-8 h-8 rounded-full object-cover border border-white bg-white shrink-0"
                    />
                    <div className="min-w-0 leading-tight">
                      <div className="text-[11px] font-black tracking-wide uppercase truncate">
                        WACHEMO UNIVERSITY
                      </div>
                      <div className="text-[9px] font-bold text-sky-100 truncate">
                        ዋቸሞ ዩኒቨርሲቲ • HOSANNA, ETHIOPIA
                      </div>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-white/20 border border-white/40 text-[8px] font-mono font-extrabold tracking-wider shrink-0">
                    {categoryLabel}
                  </span>
                </div>

                {/* Middle Body: Photo + Official Details */}
                <div className="px-3.5 py-2 flex items-center space-x-3 flex-1 bg-[radial-gradient(circle_at_top_right,rgba(56,189,248,0.14),transparent_60%)]">
                  {/* Portrait Photo */}
                  <div className="shrink-0 flex flex-col items-center space-y-1">
                    <div className="w-[74px] h-[90px] rounded-xl overflow-hidden border-2 border-sky-500 shadow-md bg-sky-100">
                      <img
                        src={currentUser.avatar || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150'}
                        alt={currentUser.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <span className="text-[7.5px] font-mono font-bold text-sky-700 uppercase">
                      2026/27 AY
                    </span>
                  </div>

                  {/* Student Identity Fields */}
                  <div className="flex-1 min-w-0 space-y-1 text-left">
                    <div>
                      <div className="text-[8px] font-mono font-bold uppercase text-sky-600">
                        {language === 'am' ? 'ሙሉ ስም / Full Name' : 'Student Full Name'}
                      </div>
                      <div className="text-xs font-black text-slate-900 leading-tight truncate">
                        {currentUser.name}
                      </div>
                      {currentUser.amharicName && (
                        <div className="text-[10px] font-bold text-sky-800 leading-tight truncate">
                          {currentUser.amharicName}
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                      <div>
                        <div className="text-[7.5px] font-mono uppercase text-slate-500 font-bold">
                          Student ID No.
                        </div>
                        <div className="text-[11px] font-mono font-black text-sky-700 truncate">
                          {currentUser.studentId}
                        </div>
                      </div>
                      {currentUser.entranceId ? (
                        <div>
                          <div className="text-[7.5px] font-mono uppercase text-slate-500 font-bold">
                            Entrance ID
                          </div>
                          <div className="text-[10px] font-mono font-bold text-slate-800 truncate">
                            {currentUser.entranceId}
                          </div>
                        </div>
                      ) : (
                        <div>
                          <div className="text-[7.5px] font-mono uppercase text-slate-500 font-bold">
                            Batch
                          </div>
                          <div className="text-[10px] font-bold text-slate-800 truncate">
                            {batchDisplay}
                          </div>
                        </div>
                      )}
                    </div>

                    <div>
                      <div className="text-[7.5px] font-mono uppercase text-slate-500 font-bold">
                        {currentUser.nationalIdFan ? 'FAN (National ID)' : 'Department / Program'} {currentUser.phone ? '• Phone' : ''}
                      </div>
                      <div className="text-[10px] font-bold text-slate-800 truncate font-mono">
                        {currentUser.nationalIdFan ? currentUser.nationalIdFan : deptDisplay}
                        {currentUser.phone ? ` • ${currentUser.phone}` : ''}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Footer Bar */}
                <div className="bg-sky-100/90 border-t border-sky-300 px-3.5 py-1.5 flex items-center justify-between text-[8px] font-mono font-bold text-sky-900">
                  <span>OFFICIAL STUDENT IDENTIFICATION CARD</span>
                  <span>{currentUser.idCardSerial}</span>
                </div>
              </div>
            </div>

            {/* ==================== */}
            {/* BACK PAGE (CR80)     */}
            {/* ==================== */}
            <div className="w-full space-y-2 flex flex-col items-center">
              <span className="no-print text-xs font-mono font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300 text-center">
                {language === 'am' ? 'የጀርባ ገጽ (Back Page — 85.60 × 53.98 mm)' : 'Back Page — ISO CR80 (85.60 × 53.98 mm)'}
              </span>

              {/* Exact CR80 Aspect Ratio Back Card */}
              <div
                className="cr80-card relative w-full max-w-[380px] aspect-[85.6/53.98] rounded-2xl overflow-hidden shadow-2xl border-2 border-sky-400 bg-gradient-to-br from-white via-sky-50 to-sky-100 text-slate-900 flex flex-col justify-between select-none"
              >
                {/* Magnetic / Security Header Strip */}
                <div className="bg-gradient-to-r from-[#0369A1] via-[#0284C7] to-[#38BDF8] h-7 px-3.5 flex items-center justify-between text-white">
                  <span className="text-[8.5px] font-mono font-extrabold tracking-widest uppercase">
                    WACHEMO UNIVERSITY REGISTRAR SECURITY
                  </span>
                  <QrCode className="w-3.5 h-3.5 text-sky-100" />
                </div>

                {/* Middle Body: Scannable QR Code + Terms + Registrar Seal */}
                <div className="px-3.5 py-2 flex items-center space-x-3 flex-1">
                  {/* QR Verification Code */}
                  <div className="shrink-0 flex flex-col items-center p-1.5 bg-white rounded-xl border border-sky-300 shadow-sm">
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=160x160&data=${encodeURIComponent(qrPayload)}`}
                      alt="ID Card Verification QR Code"
                      className="w-[74px] h-[74px] object-contain"
                    />
                    <span className="text-[7px] font-mono font-bold text-sky-700 mt-0.5">
                      SCAN TO VERIFY
                    </span>
                  </div>

                  {/* Institutional Notice & Registrar Seal */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between h-full py-0.5 text-left">
                    <div className="space-y-1">
                      <p className="text-[8.5px] leading-snug text-slate-700 font-semibold">
                        This card is the property of <strong>Wachemo University</strong>. It is non-transferable and valid only for Academic Year <strong>2026/27 (2019 E.C.)</strong>.
                      </p>
                      <p className="text-[8px] leading-snug text-sky-900 font-medium">
                        ይህ መታወቂያ የዋቸሞ ዩኒቨርሲቲ ንብረት ነው:: ቢገኝ ለዋናው ሬጅስትራር ጽ/ቤት ሆሳዕና ይመልሱ::
                      </p>
                    </div>

                    <div className="flex items-end justify-between pt-1 border-t border-sky-200 mt-1">
                      <div>
                        <div className="text-[7px] font-mono uppercase text-slate-500 font-bold">
                          Registrar Signature
                        </div>
                        <div className="text-[10px] italic font-serif font-bold text-sky-800">
                          Office of the Registrar
                        </div>
                      </div>
                      <div className="flex items-center space-x-1">
                        <img
                          src="/assets/images/wachemo_logo.jpg"
                          alt="Official Seal"
                          className="w-6 h-6 rounded-full object-cover border border-sky-400 opacity-90"
                        />
                        <div className="text-[7px] font-mono text-right text-slate-600 leading-tight">
                          <div>Tel: +251 46 555 2024</div>
                          <div>www.wcu.edu.et</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Security Footer */}
                <div className="bg-sky-100/90 border-t border-sky-300 px-3.5 py-1.5 flex items-center justify-between text-[7.5px] font-mono font-bold text-sky-900">
                  <span>ISSUED ONCE • {currentUser.idCardGeneratedAt}</span>
                  <span>ID: {currentUser.studentId}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
