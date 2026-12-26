import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { AccommodationApplication } from '../../types';
import { DashboardLayout, TaskListItem } from '../../components/layout/DashboardLayout';
import { aiAssistantService, MlMaintenancePrediction } from '../../services/aiAssistantService';
import {
  getBilingual,
  getStudentName,
  getCollegeName,
  getDeptName,
  getDormName,
  formatBatch,
  formatSemester,
  formatStatus
} from '../../utils/translationUtils';
import { 
  Users, 
  Sparkles, 
  CheckCircle2, 
  XCircle, 
  AlertCircle, 
  BedDouble, 
  Play, 
  Download, 
  Search, 
  Filter, 
  ArrowRight,
  ShieldCheck,
  BrainCircuit,
  Wrench,
  Zap,
  Droplets,
  ThermometerSun,
  Send,
  Activity,
  RefreshCw
} from 'lucide-react';

export const AccommodationDashboard: React.FC = () => {
  const { 
    applications, 
    allocateBed, 
    runAiAutoAllocation, 
    dormitories,
    officialStudents,
    colleges,
    departments,
    complaints,
    submitComplaint
  } = useAuth();
  const { language, t } = useLanguage();

  // Search & Status Filter
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [allocationMsg, setAllocationMsg] = useState('');

  // AI Maintenance Prediction state (Live Python RandomForest inference + offline baseline)
  const [predictionMsg, setPredictionMsg] = useState('');
  const [mlPredictions, setMlPredictions] = useState<MlMaintenancePrediction[] | null>(null);
  const [mlModelName, setMlModelName] = useState<string>('');
  const [mlLoading, setMlLoading] = useState(false);

  const runLiveMlMaintenanceScan = async () => {
    setMlLoading(true);
    await aiAssistantService.retrainMlModels();
    const res = await aiAssistantService.fetchPredictiveMaintenance(dormitories, complaints);
    if (res) {
      setMlPredictions(res.predictions);
      setMlModelName(res.model);
    }
    setMlLoading(false);
  };

  const filteredApps = applications.filter(a => {
    const sName = getStudentName(language, a.studentName, officialStudents).toLowerCase();
    const q = search.toLowerCase();
    const matchesSearch = 
      a.studentName.toLowerCase().includes(q) ||
      sName.includes(q) ||
      a.studentIdNumber.toLowerCase().includes(q) ||
      a.department.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'ALL' || a.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Execute single allocation
  const handleApproveAndAllocate = (app: AccommodationApplication) => {
    const dorm = app.aiRecommendation?.dormitoryName || 'Block 45 - Tewodros Hall (Men)';
    const room = app.aiRecommendation?.roomNumber || 'B45-103';
    const bed = app.aiRecommendation?.bedNumber || 'Bed 2 (Upper)';

    allocateBed(app.id, dorm, room, bed);
    setAllocationMsg(
      language === 'am'
        ? `ለተማሪ ${getStudentName(language, app.studentName, officialStudents)} በ ${getDormName(language, dorm, dormitories)} ክፍል ${room} ላይ አልጋ በተሳካ ሁኔታ ተመደበ!`
        : `Allocated student ${app.studentName} to ${dorm} • Room ${room} • ${bed}!`
    );
    setTimeout(() => setAllocationMsg(''), 4000);
  };

  // Run AI Batch Allocation
  const handleBatchAI = () => {
    const res = runAiAutoAllocation();
    setAllocationMsg(
      language === 'am' 
        ? 'የአይ (AI) አውቶማቲክ ምደባ ለሁሉም ተማሪዎች በተሳካ ሁኔታ ተጠናቋል!' 
        : res.message
    );
    setTimeout(() => setAllocationMsg(''), 4000);
  };

  // Dispatch AI Preventive Maintenance Order
  const handleDispatchMaintenance = (category: string, blockName: string, description: string) => {
    submitComplaint({
      studentId: 'AI-PREDICTIVE-ENGINE',
      studentName: 'AI Predictive Maintenance System',
      studentPhone: 'N/A',
      dormitoryName: blockName,
      roomNumber: 'BLOCK-WIDE',
      category: category as 'WATER_PLUMBING' | 'ELECTRICITY' | 'BED_FURNITURE' | 'INTERNET_WIFI' | 'DOORS_WINDOWS' | 'SANITATION_TOILET' | 'OTHER',
      description: `[AI Predictive Maintenance Order] ${description}`,
      priority: 'HIGH'
    });
    setPredictionMsg(
      language === 'am'
        ? `✔ የአይ ትንበያ ጥገና ትዕዛዝ ለ${blockName} በተሳካ ሁኔታ ተልኳል!`
        : `✔ AI Preventive Maintenance work order dispatched for ${blockName}!`
    );
    setTimeout(() => setPredictionMsg(''), 4000);
  };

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

  // Predictive maintenance data
  const maintenancePredictions = [
    {
      id: 'pred-1',
      block: 'Block 45 - Tewodros Hall (Men)',
      system: language === 'am' ? 'የውሃ / ቧንቧ ስርዓት' : 'Water / Plumbing System',
      risk: 87,
      riskLevel: 'HIGH',
      icon: Droplets,
      iconColor: 'text-blue-600 dark:text-blue-400',
      bgColor: 'bg-blue-50 dark:bg-blue-950/40',
      borderColor: 'border-blue-300 dark:border-blue-500/40',
      analysis: language === 'am' 
        ? '12 ተከታታይ የውሃ ብልሽት ቅሬታዎች ባለፉት 30 ቀናት ተመዝግበዋል:: ፎቅ 2 እና 3 ላይ ያሉ ቧንቧዎች የመተካት ጊዜ ደርሷል::'
        : '12 consecutive water/plumbing complaints logged in last 30 days. Floor 2 and 3 pipes approaching replacement threshold based on 8-year lifecycle.',
      recommendation: language === 'am' ? 'ፎቅ 2-3 ቧንቧ ምርመራ እና መተካት' : 'Schedule Floor 2-3 pipe inspection and preventive replacement',
      category: 'WATER_PLUMBING'
    },
    {
      id: 'pred-2',
      block: 'Block 46 - Queen Eleni Hall (Women)',
      system: language === 'am' ? 'የኤሌክትሪክ ስርዓት' : 'Electrical System',
      risk: 72,
      riskLevel: 'MEDIUM',
      icon: Zap,
      iconColor: 'text-amber-600 dark:text-amber-400',
      bgColor: 'bg-amber-50 dark:bg-amber-950/40',
      borderColor: 'border-amber-300 dark:border-amber-500/40',
      analysis: language === 'am'
        ? '6 የኤሌክትሪክ ብልሽት ቅሬታዎች ተመዝግበዋል:: ፎቅ 4 ወረዳ ሰሌዳ (circuit board) ጫና ከፍተኛ ሲሆን overload ማስጠንቀቂያ ደረጃ ደርሷል::'
        : '6 electrical failure complaints filed. Floor 4 circuit board load analysis shows approaching overload threshold (78% capacity utilization).',
      recommendation: language === 'am' ? 'ፎቅ 4 ወረዳ ሰሌዳ (circuit board) ምርመራ' : 'Inspect Floor 4 electrical circuit board and balance load',
      category: 'ELECTRICITY'
    },
    {
      id: 'pred-3',
      block: 'Block 45 - Tewodros Hall (Men)',
      system: language === 'am' ? 'የበር / መስኮት ስርዓት' : 'Doors & Windows',
      risk: 54,
      riskLevel: 'LOW',
      icon: Wrench,
      iconColor: 'text-slate-600 dark:text-slate-400',
      bgColor: 'bg-slate-50 dark:bg-slate-950/40',
      borderColor: 'border-slate-300 dark:border-slate-700',
      analysis: language === 'am'
        ? '3 የበር ዝግ/ክፍት ችግር በ ፎቅ 1 ላይ ተዘግበዋል:: አንድ ዓመት ከደረሰው ጥገና በኋላ ቁልፎች መተካት ያስፈልግ ይሆናል::'
        : '3 door lock/hinge issues reported on Floor 1. Post annual maintenance cycle suggests lock mechanism replacement may be needed within 60 days.',
      recommendation: language === 'am' ? 'ፎቅ 1 የበር ቁልፎች ቅድመ-ምርመራ' : 'Pre-inspect Floor 1 door locks and hinges',
      category: 'DOORS_WINDOWS'
    },
    {
      id: 'pred-4',
      block: 'Block 46 - Queen Eleni Hall (Women)',
      system: language === 'am' ? 'የመጸዳጃ / ቱቦ ስርዓት' : 'Sanitation / Toilet System',
      risk: 65,
      riskLevel: 'MEDIUM',
      icon: ThermometerSun,
      iconColor: 'text-orange-600 dark:text-orange-400',
      bgColor: 'bg-orange-50 dark:bg-orange-950/40',
      borderColor: 'border-orange-300 dark:border-orange-500/40',
      analysis: language === 'am'
        ? '5 የመጸዳጃ ችግር ቅሬታዎች ባለፉት 2 ሳምንት ተመዝግበዋል:: ፎቅ 3 የፍሳሽ ቱቦ ስርዓት ውስጥ ግፊት ቀንሷል::'
        : '5 sanitation complaints in past 2 weeks. Floor 3 drainage system pressure analysis shows reduced flow rate (42% below normal).',
      recommendation: language === 'am' ? 'ፎቅ 3 የፍሳሽ ቱቦ ምርመራ ና ጽዳት' : 'Deep clean and inspect Floor 3 drainage system',
      category: 'SANITATION_TOILET'
    }
  ];

  const accommodationTaskLists: TaskListItem[] = [
    {
      id: 'applications',
      label: 'Student Applications',
      amharicLabel: 'የተማሪዎች ማመልከቻዎች',
      icon: BedDouble,
      badge: `${applications.length} Apps`,
      hasChevron: true
    },
    {
      id: 'ai_engine',
      label: 'AI Recommendation Engine',
      amharicLabel: 'አይ-ስማርት ምደባ ሞተር',
      icon: BrainCircuit,
      badge: 'Active AI',
      badgeColor: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
    },
    {
      id: 'ai_maintenance_prediction',
      label: 'AI Maintenance Prediction',
      amharicLabel: 'አይ-የጥገና ትንበያ ማዕከል',
      icon: Wrench,
      badge: 'Predictive',
      badgeColor: 'bg-orange-500/20 text-orange-300 border border-orange-500/40'
    }
  ];

  const [activeTab, setActiveTab] = useState<'applications' | 'ai_engine' | 'ai_maintenance_prediction'>('applications');

  useEffect(() => {
    if (activeTab === 'ai_maintenance_prediction' && !mlPredictions) {
      void runLiveMlMaintenanceScan();
    }
  }, [activeTab]);

  const activePredictions = mlPredictions && mlPredictions.length > 0
    ? mlPredictions.map((p) => {
        const isPlumb = p.category === 'WATER_PLUMBING';
        return {
          id: p.id,
          block: language === 'am' ? (p.blockAm || p.block) : p.block,
          system: language === 'am' ? p.systemAm : p.systemEn,
          risk: p.risk,
          riskLevel: p.riskLevel,
          icon: isPlumb ? Droplets : Zap,
          iconColor: p.riskLevel === 'HIGH' ? 'text-red-600 dark:text-red-400' : p.riskLevel === 'MEDIUM' ? 'text-sky-600 dark:text-sky-400' : 'text-emerald-600 dark:text-emerald-400',
          bgColor: p.riskLevel === 'HIGH' ? 'bg-red-50 dark:bg-red-950/40' : 'bg-sky-50 dark:bg-sky-950/40',
          borderColor: p.riskLevel === 'HIGH' ? 'border-red-300 dark:border-red-500/40' : 'border-sky-200 dark:border-sky-500/40',
          analysis: language === 'am' ? p.analysisAm : p.analysisEn,
          recommendation: language === 'am' ? p.recommendationAm : p.recommendationEn,
          category: p.category,
          isPythonMl: true,
        };
      })
    : maintenancePredictions.map(m => ({ ...m, isPythonMl: false }));

  const highRiskCount = activePredictions.filter(p => p.riskLevel === 'HIGH').length;
  const medRiskCount = activePredictions.filter(p => p.riskLevel === 'MEDIUM').length;
  const lowRiskCount = activePredictions.filter(p => p.riskLevel === 'LOW').length;

  return (
    <DashboardLayout
      activeTab={activeTab}
      onTabChange={(tab) => setActiveTab(tab as any)}
      taskLists={accommodationTaskLists}
      bannerImage="/assets/images/campus_fountain.jpg"
    >
      <div className="space-y-6 animate-in fade-in">
      {/* Top Banner */}
      <div className="rounded-3xl border-2 border-sky-300/90 dark:border-sky-500/40 bg-gradient-to-r from-sky-50 via-white to-sky-100/80 dark:from-[#071129] dark:via-[#0D1E42] dark:to-[#071636] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-sky-400 via-sky-500 to-blue-500" />
        <div className="flex items-center space-x-4">
          <div className="p-3.5 bg-gradient-to-br from-sky-500 to-blue-600 rounded-2xl text-white shadow-lg shadow-sky-500/25">
            <BrainCircuit className="w-8 h-8" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                {language === 'am' ? 'የመኖሪያ ምደባና አይ-አልጎሪዝም ማዕከል' : 'Accommodation Allocation & AI Placement Hub'}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-500/40">
                ✨ {language === 'am' ? 'ዘመናዊ ምደባ' : 'SMART PLACEMENT'}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 font-medium">
              {language === 'am'
                ? 'በአይ (AI) የታገዘ የክፍል ምደባ፡ የባች አንድነት፣ የዲፓርትመንት ቅርበት እና የአካል ተደራሽነትን ያገናዘበ::'
                : 'AI-assisted room matching optimizing batch cohesion, department proximity, and mobility accessibility.'}
            </p>
          </div>
        </div>

        {/* Action Button: Batch AI Run */}
        <button
          onClick={handleBatchAI}
          className="px-5 py-3 bg-gradient-to-r from-sky-500 via-sky-600 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-extrabold rounded-xl text-xs sm:text-sm flex items-center space-x-2 transition-all shadow-lg shadow-sky-500/25 hover:scale-[1.02] active:scale-95 cursor-pointer shrink-0 border border-sky-300/40"
        >
          <Sparkles className="w-4 h-4" />
          <span>{language === 'am' ? 'ሁሉንም በመጠባበቅ ላይ ያሉትን በአይ (AI) መድብ' : 'Execute AI Auto-Allocation for All Pending'}</span>
        </button>
      </div>

      {allocationMsg && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-500 rounded-xl text-emerald-800 dark:text-emerald-300 text-xs flex items-center space-x-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4" />
          <span>{allocationMsg}</span>
        </div>
      )}

      {/* Tab 1: Dormitory Applications */}
      {activeTab === 'applications' && (
        <div className="space-y-5 animate-in fade-in">
          {/* Filter and Search Bar */}
          <div className="p-4 rounded-2xl bg-gradient-to-r from-sky-50 via-white to-sky-100/60 dark:from-slate-900 dark:to-slate-900/90 border-2 border-sky-200/80 dark:border-sky-500/30 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-sm">
            <div className="flex flex-1 items-center space-x-3">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={language === 'am' ? 'በተማሪ ስም፣ መታወቂያ ወይም ዲፓርትመንት ፈልግ...' : 'Search by student name, ID, or department...'}
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="ALL">{language === 'am' ? 'ሁሉም ሁኔታዎች' : 'All Application Statuses'}</option>
                <option value="PENDING">{language === 'am' ? 'በመጠባበቅ ላይ' : 'Pending Review'}</option>
                <option value="AI_RECOMMENDED">{language === 'am' ? 'በአይ የተመከረ' : 'AI Recommended'}</option>
                <option value="ALLOCATED">{language === 'am' ? 'የተመደበ' : 'Allocated'}</option>
              </select>
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400 font-mono font-bold">
              {language === 'am' ? `ጠቅላላ ${filteredApps.length} ማመልከቻዎች` : `Showing ${filteredApps.length} Applications`}
            </div>
          </div>

          {/* Applications List with AI Recommendation Cards */}
          <div className="space-y-4">
            {filteredApps.map((app) => (
              <div 
                key={app.id}
                className={`p-5 sm:p-6 rounded-2xl border-2 transition-all relative overflow-hidden ${
                  app.status === 'ALLOCATED'
                    ? 'bg-gradient-to-br from-sky-50/70 via-white to-sky-100/40 dark:from-slate-900/80 dark:to-slate-900/60 border-sky-200/80 dark:border-sky-500/30 shadow-sm'
                    : 'bg-white dark:bg-slate-900/90 border-sky-300/90 dark:border-sky-500/40 shadow-md hover:shadow-lg'
                }`}
              >
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-400 via-sky-500 to-blue-500" />
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  {/* Student Academic Info */}
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {getStudentName(language, app.studentName, officialStudents)}
                      </h3>
                      <span className="font-mono text-xs text-cyan-700 dark:text-cyan-300 font-bold bg-cyan-50 dark:bg-cyan-950 px-2 py-0.5 rounded border border-cyan-200 dark:border-cyan-800">
                        {app.studentIdNumber}
                      </span>
                      {app.specialNeeds && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-400 border border-red-200 dark:border-red-800">
                          {language === 'am' ? 'ልዩ የጤና / ተደራሽነት ቅድሚያ' : 'MEDICAL / ACCESSIBLE PRIORITY'}
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-slate-600 dark:text-slate-300 flex flex-wrap items-center gap-2">
                      <span>{getCollegeName(language, app.college, colleges)}</span>
                      <span>•</span>
                      <span>{getDeptName(language, app.department, departments)}</span>
                      <span>•</span>
                      <span>{formatBatch(language, app.batch)} ({formatSemester(language, app.semester)})</span>
                    </div>

                    {app.specialNeedsDescription && (
                      <div className="text-[11px] text-amber-700 dark:text-amber-300/90 mt-1">
                        {language === 'am' ? 'የልዩ ፍላጎት ማስታወሻ፡ ' : 'Special Need Note: '}{app.specialNeedsDescription}
                      </div>
                    )}
                  </div>

                  {/* Status Badge */}
                  <div className="flex items-center space-x-3">
                    <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                      app.status === 'ALLOCATED'
                        ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-500/40'
                        : app.status === 'AI_RECOMMENDED'
                        ? 'bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-500/40'
                        : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-400 border border-amber-300 dark:border-amber-500/40'
                    }`}>
                      {formatStatus(language, app.status)}
                    </span>
                  </div>
                </div>

                {/* AI Recommendation Box */}
                {app.aiRecommendation && (
                  <div className="mt-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-cyan-500/20 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                    <div className="md:col-span-2 space-y-1">
                      <div className="flex items-center space-x-2 text-xs">
                        <Sparkles className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                        <span className="font-bold text-slate-900 dark:text-white">
                          {language === 'am' ? 'በአይ የተመከረ ምደባ፡' : 'AI Recommended Placement:'}
                        </span>
                        <span className="font-mono text-cyan-700 dark:text-cyan-300 font-semibold">
                          {getDormName(language, app.aiRecommendation.dormitoryName, dormitories)} • {language === 'am' ? 'ክፍል' : 'Room'} {app.aiRecommendation.roomNumber} ({formatBedName(app.aiRecommendation.bedNumber)})
                        </span>
                        <span className="text-[10px] font-mono text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950 px-1.5 rounded border border-emerald-200 dark:border-emerald-800">
                          {language === 'am' ? 'ተኳኋኝነት' : 'Match'}: {app.aiRecommendation.score}%
                        </span>
                      </div>

                      <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                        {language === 'am' ? 'ምክንያት፡ ' : 'Reason: '}{app.aiRecommendation.reason}
                      </p>
                    </div>

                    <div className="flex justify-end space-x-2">
                      {app.status !== 'ALLOCATED' ? (
                        <button
                          onClick={() => handleApproveAndAllocate(app)}
                          className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center space-x-1.5 transition shadow-sm cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{language === 'am' ? 'አጽድቅና አልጋ መድብ' : 'Approve & Allocate Bed'}</span>
                        </button>
                      ) : (
                        <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center space-x-1">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>{language === 'am' ? `በክፍል ${app.allocatedRoom} ተመድቧል` : `Assigned to ${app.allocatedRoom}`}</span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 2: AI Allocation Engine Console */}
      {activeTab === 'ai_engine' && (
        <div className="space-y-6 animate-in fade-in max-w-5xl mx-auto">
          {/* Policy Criteria & Weights */}
          <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-slate-900/90 border-2 border-sky-200/90 dark:border-sky-500/30 shadow-lg space-y-5 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-sky-400 via-sky-500 to-blue-500" />
            <div className="flex items-center space-x-3">
              <div className="p-2.5 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-md">
                <BrainCircuit className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900 dark:text-white">
                  {language === 'am' ? 'በቅደም ተከተል የሚሰራ የአይ-ምደባ ፖሊሲ' : 'Step-by-Step AI Dormitory Placement Policy'}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {language === 'am'
                    ? 'ከልዩ ፍላጎት (Special Case) በቀር ምደባው በቅደም ተከተል ይሄዳል፡ 1ኛ የአንድ ዲፓርትመንትና ባች → 2ኛ የአንድ ዲፓርትመንት → 3ኛ የአንድ ኮሌጅ::'
                    : 'Strict gender-segregated cascade (except special cases): Step 1 Same Dept & Batch → Step 2 Same Dept → Step 3 Same College.'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
              <div className="p-4 rounded-2xl bg-gradient-to-br from-sky-50 to-sky-100/80 dark:from-sky-950/60 dark:to-slate-950 border-2 border-sky-300 dark:border-sky-500/40 shadow-sm">
                <div className="text-[10px] font-black uppercase tracking-wider text-sky-700 dark:text-sky-300">
                  {language === 'am' ? 'ልዩ ሁኔታ (ቅድሚያ)' : 'Special Case Override'}
                </div>
                <div className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
                  {language === 'am' ? 'የጤና / ልዩ ፍላጎት' : 'Accessibility & Medical'}
                </div>
                <div className="text-2xl font-black text-sky-600 dark:text-sky-400 mt-1">Priority 0</div>
                <div className="text-[10px] text-slate-600 dark:text-slate-400 mt-1">
                  {language === 'am' ? 'የ1ኛ ፎቅ (Ground Floor) ቅድሚያ ከደረጃ ውጪ' : 'Immediate Ground / Accessible bed bypasses step queue'}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-gradient-to-br from-sky-50 to-cyan-50/70 dark:from-sky-950/60 dark:to-slate-950 border-2 border-sky-200 dark:border-sky-500/30 shadow-sm">
                <div className="text-[10px] font-black uppercase tracking-wider text-sky-600 dark:text-sky-400">
                  {language === 'am' ? 'ደረጃ 1' : 'Step 1'}
                </div>
                <div className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
                  {language === 'am' ? 'ተመሳሳይ ዲፓርትመንትና ባች' : 'Same Dept + Same Batch'}
                </div>
                <div className="text-2xl font-black text-sky-600 dark:text-cyan-400 mt-1">Tier 1</div>
                <div className="text-[10px] text-slate-600 dark:text-slate-400 mt-1">
                  {language === 'am' ? 'የአንድ ክፍል ባች አጋሮችን መጀመሪያ ያገናኛል' : 'First matches roommates in identical department & entry year'}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-gradient-to-br from-blue-50 to-sky-100/70 dark:from-blue-950/60 dark:to-slate-950 border-2 border-sky-200 dark:border-sky-500/30 shadow-sm">
                <div className="text-[10px] font-black uppercase tracking-wider text-sky-600 dark:text-sky-400">
                  {language === 'am' ? 'ደረጃ 2' : 'Step 2'}
                </div>
                <div className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
                  {language === 'am' ? 'ተመሳሳይ ዲፓርትመንት' : 'Same Department'}
                </div>
                <div className="text-2xl font-black text-sky-600 dark:text-blue-400 mt-1">Tier 2</div>
                <div className="text-[10px] text-slate-600 dark:text-slate-400 mt-1">
                  {language === 'am' ? 'ባች ሲሞላ ወደ ተመሳሳይ ዲፓርትመንት ይሸጋገራል' : 'Steps to same department across batches when Step 1 is full'}
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-gradient-to-br from-sky-50 to-blue-100/70 dark:from-sky-950/60 dark:to-slate-950 border-2 border-sky-200 dark:border-sky-500/30 shadow-sm">
                <div className="text-[10px] font-black uppercase tracking-wider text-sky-600 dark:text-sky-400">
                  {language === 'am' ? 'ደረጃ 3' : 'Step 3'}
                </div>
                <div className="text-xs font-bold text-slate-900 dark:text-white mt-0.5">
                  {language === 'am' ? 'ተመሳሳይ ኮሌጅ' : 'Same College'}
                </div>
                <div className="text-2xl font-black text-sky-700 dark:text-sky-400 mt-1">Tier 3</div>
                <div className="text-[10px] text-slate-600 dark:text-slate-400 mt-1">
                  {language === 'am' ? 'ዲፓርትመንት ሲሞላ ወደ ተመሳሳይ ኮሌጅ ይመደባል' : 'Steps to sibling departments in the same college before opening empty rooms'}
                </div>
              </div>
            </div>

            {/* Run Auto-Allocation Trigger */}
            <div className="p-5 rounded-xl bg-gradient-to-r from-sky-500/10 via-sky-400/10 to-transparent border border-sky-300 dark:border-sky-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4 mt-4">
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  {language === 'am' ? 'አይ-አልጎሪዝምን አሁን አስጀምር' : 'Trigger Step-by-Step AI Placement'}
                </h4>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  {language === 'am'
                    ? 'ሁሉንም ያልተመደቡ ተማሪዎች በልዩ ሁኔታ → ዲፓርትመንት+ባች → ዲፓርትመንት → ኮሌጅ ቅደም ተከተል ይመድባል::'
                    : 'Processes pending applications in order: Special Case → Same Dept & Batch → Same Dept → Same College.'}
                </p>
              </div>

              <button
                onClick={handleBatchAI}
                className="px-5 py-3 bg-sky-600 hover:bg-sky-500 text-white font-extrabold rounded-xl text-xs sm:text-sm flex items-center space-x-2 transition shadow-lg shadow-sky-500/25 cursor-pointer shrink-0"
              >
                <Sparkles className="w-4 h-4" />
                <span>{language === 'am' ? 'በአይ በጅምላ መድብ' : 'Execute Full AI Placement'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: AI Predictive Maintenance Hub */}
      {activeTab === 'ai_maintenance_prediction' && (
        <div className="space-y-6 animate-in fade-in max-w-5xl mx-auto">
          {/* Header */}
          <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-slate-900/90 border-2 border-sky-200/90 dark:border-sky-500/40 shadow-lg space-y-4 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-sky-400 via-sky-500 to-blue-500" />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-md">
                  <Activity className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-black text-slate-900 dark:text-white">
                      {language === 'am' ? 'አይ-ትንበያዊ ጥገና ማዕከል (Predictive Maintenance Hub)' : 'AI Predictive Maintenance Analytics Hub'}
                    </h3>
                    {mlModelName && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-600">
                        Python {mlModelName}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {language === 'am' 
                      ? 'የተማሪዎች ቅሬታ ጥለት (pattern)፣ የህንጻ ዕድሜ ትንተና እና የመሰረተ ልማት የመበላሸት ድግግሞሽን በPython ML ተንትኖ ቅድመ-ጥገና ምክር ይሰጣል::' 
                      : 'Analyzes live complaint patterns, occupancy, and infrastructure age via Python scikit-learn RandomForestClassifier.'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={runLiveMlMaintenanceScan}
                disabled={mlLoading}
                className="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:opacity-60 text-white text-xs font-bold flex items-center space-x-1.5 shadow-sm transition cursor-pointer shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${mlLoading ? 'animate-spin' : ''}`} />
                <span>{mlLoading ? (language === 'am' ? 'በመተንተን ላይ...' : 'Retraining & Scanning PostgreSQL...') : (language === 'am' ? 'ከPostgreSQL አሰልጥንና ተንብይ' : 'Retrain & Run PostgreSQL ML')}</span>
              </button>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800/40 text-center">
                <div className="text-2xl font-black text-red-600 dark:text-red-400">{highRiskCount}</div>
                <div className="text-[10px] font-bold text-red-800 dark:text-red-300 mt-0.5">{language === 'am' ? 'ከፍተኛ ስጋት' : 'HIGH RISK'}</div>
              </div>
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/40 text-center">
                <div className="text-2xl font-black text-amber-600 dark:text-amber-400">{medRiskCount}</div>
                <div className="text-[10px] font-bold text-amber-800 dark:text-amber-300 mt-0.5">{language === 'am' ? 'መካከለኛ ስጋት' : 'MEDIUM RISK'}</div>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/40 text-center">
                <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">{lowRiskCount}</div>
                <div className="text-[10px] font-bold text-emerald-800 dark:text-emerald-300 mt-0.5">{language === 'am' ? 'ዝቅተኛ ስጋት' : 'LOW RISK'}</div>
              </div>
              <div className="p-3 rounded-xl bg-sky-50 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/40 text-center">
                <div className="text-2xl font-black text-sky-600 dark:text-sky-400">{activePredictions.length}</div>
                <div className="text-[10px] font-bold text-sky-800 dark:text-sky-300 mt-0.5">{language === 'am' ? 'ጠቅላላ ትንበያዎች' : 'TOTAL PREDICTIONS'}</div>
              </div>
            </div>
          </div>

          {/* Success Message */}
          {predictionMsg && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-500 rounded-xl text-emerald-800 dark:text-emerald-300 text-xs flex items-center space-x-2 animate-in fade-in">
              <CheckCircle2 className="w-4 h-4" />
              <span>{predictionMsg}</span>
            </div>
          )}

          {/* Prediction Cards */}
          <div className="space-y-4">
            {activePredictions.map((pred) => {
              const PredIcon = pred.icon;
              return (
                <div 
                  key={pred.id}
                  className={`p-5 rounded-2xl bg-white dark:bg-slate-900/90 border ${pred.borderColor} shadow-sm space-y-4`}
                >
                  {/* Card Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center space-x-3">
                      <div className={`p-2.5 rounded-xl ${pred.bgColor} ${pred.iconColor}`}>
                        <PredIcon className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-white">{pred.system}</h4>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">{pred.block}</p>
                      </div>
                    </div>

                    {/* Risk Score */}
                    <div className="flex items-center space-x-3">
                      <div className="text-right">
                        <div className="text-[10px] text-slate-500 uppercase font-mono font-bold">{language === 'am' ? 'ስጋት ደረጃ' : 'Risk Score'}</div>
                        <div className={`text-xl font-black ${
                          pred.risk >= 80 ? 'text-red-600 dark:text-red-400' : 
                          pred.risk >= 60 ? 'text-amber-600 dark:text-amber-400' : 
                          'text-emerald-600 dark:text-emerald-400'
                        }`}>
                          {pred.risk}%
                        </div>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold font-mono ${
                        pred.riskLevel === 'HIGH' 
                          ? 'bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-400 border border-red-300 dark:border-red-700'
                          : pred.riskLevel === 'MEDIUM'
                          ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-400 border border-amber-300 dark:border-amber-700'
                          : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-700'
                      }`}>
                        {pred.riskLevel}
                      </span>
                    </div>
                  </div>

                  {/* Risk Bar */}
                  <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all duration-500 ${
                        pred.risk >= 80 ? 'bg-gradient-to-r from-red-500 to-red-400' :
                        pred.risk >= 60 ? 'bg-gradient-to-r from-amber-500 to-amber-400' :
                        'bg-gradient-to-r from-emerald-500 to-emerald-400'
                      }`}
                      style={{ width: `${pred.risk}%` }}
                    />
                  </div>

                  {/* Analysis */}
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/80 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                    <span className="font-bold text-slate-900 dark:text-white">{language === 'am' ? 'ትንተና፡ ' : 'Analysis: '}</span>
                    {pred.analysis}
                  </div>

                  {/* Recommendation & Action */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
                    <div className="flex items-center space-x-2 text-xs">
                      <Sparkles className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400 shrink-0" />
                      <span className="font-bold text-slate-900 dark:text-white">{language === 'am' ? 'ምክር፡' : 'Recommendation:'}</span>
                      <span className="text-slate-600 dark:text-slate-300">{pred.recommendation}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleDispatchMaintenance(pred.category, pred.block, pred.recommendation)}
                      className="px-4 py-2 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-bold rounded-xl text-xs flex items-center space-x-2 transition shadow-sm cursor-pointer shrink-0"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{language === 'am' ? 'ቅድመ-ጥገና ትዕዛዝ ላክ' : 'Dispatch Preventive Work Order'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      </div>
    </DashboardLayout>
  );
};
