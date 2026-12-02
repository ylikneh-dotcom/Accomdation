import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { MaintenanceComplaint } from '../../types';
import { DashboardLayout, TaskListItem } from '../../components/layout/DashboardLayout';
import {
  getBilingual,
  getStudentName,
  getDormName,
  formatCategory,
  formatPriority,
  formatStatus
} from '../../utils/translationUtils';
import { 
  Wrench, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  Flame, 
  Droplet, 
  Zap, 
  DoorOpen, 
  Image as ImageIcon, 
  FileCheck, 
  Search,
  Check,
  Eye,
  X,
  Maximize2
} from 'lucide-react';

export const MaintenanceDashboard: React.FC = () => {
  const { complaints, officialStudents, dormitories, updateComplaintStatus } = useAuth();
  const { language, t } = useLanguage();

  const [activeFilter, setActiveFilter] = useState<'ALL' | 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED'>('ALL');
  const [selectedTicket, setSelectedTicket] = useState<MaintenanceComplaint | null>(null);
  const [completionNotes, setCompletionNotes] = useState('');
  const [actionMsg, setActionMsg] = useState('');
  const [previewModalImg, setPreviewModalImg] = useState<string | null>(null);

  const filteredTickets = complaints.filter(c => {
    if (activeFilter === 'ALL') return true;
    return c.status === activeFilter;
  });

  const urgentCount = complaints.filter(c => c.priority === 'URGENT' && c.status !== 'COMPLETED').length;
  const inProgressCount = complaints.filter(c => c.status === 'IN_PROGRESS').length;
  const completedCount = complaints.filter(c => c.status === 'COMPLETED').length;

  const handleStartRepair = (id: string) => {
    updateComplaintStatus(
      id, 
      'IN_PROGRESS', 
      language === 'am' ? 'ቴክኒሻኑ በቦታው ደርሷል:: ምርመራና የጥገና ስራ ተጀምሯል::' : 'Technician arrived on-site. Diagnostic and repair begun.'
    );
    setActionMsg(language === 'am' ? 'የጥገና ስራው ተጀምሯል (በሂደት ላይ)' : 'Ticket moved to IN PROGRESS');
    setTimeout(() => setActionMsg(''), 3000);
  };

  const handleCompleteRepair = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket || !completionNotes.trim()) return;

    updateComplaintStatus(selectedTicket.id, 'COMPLETED', completionNotes);
    setActionMsg(
      language === 'am' 
        ? `ጥገና ቁጥር ${selectedTicket.ticketNumber} በተሳካ ሁኔታ ተጠናቋል!` 
        : `Ticket ${selectedTicket.ticketNumber} marked as COMPLETED!`
    );
    setSelectedTicket(null);
    setCompletionNotes('');
    setTimeout(() => setActionMsg(''), 3000);
  };

  const getCategoryIcon = (cat: MaintenanceComplaint['category']) => {
    switch (cat) {
      case 'WATER_PLUMBING': return <Droplet className="w-4 h-4 text-cyan-500" />;
      case 'ELECTRICITY': return <Zap className="w-4 h-4 text-amber-500" />;
      case 'DOORS_WINDOWS': return <DoorOpen className="w-4 h-4 text-purple-500" />;
      default: return <Wrench className="w-4 h-4 text-orange-500" />;
    }
  };

  const maintenanceTaskLists: TaskListItem[] = [
    {
      id: 'ALL',
      label: 'All Work Orders',
      amharicLabel: 'ሁሉንም የስራ ትዕዛዞች',
      icon: Wrench,
      badge: `${complaints.length}`,
      hasChevron: true
    },
    {
      id: 'ASSIGNED',
      label: 'Assigned Tickets',
      amharicLabel: 'የተመደቡ ጥገናዎች',
      icon: Clock,
      badge: `${complaints.filter(c => c.status === 'ASSIGNED').length}`,
      badgeColor: 'bg-blue-500/20 text-blue-300 border border-blue-500/40',
      hasChevron: true
    },
    {
      id: 'IN_PROGRESS',
      label: 'In Progress Repairs',
      amharicLabel: 'በሂደት ላይ ያሉ',
      icon: AlertCircle,
      badge: `${inProgressCount}`,
      badgeColor: 'bg-amber-500/20 text-amber-300 border border-amber-500/40',
      hasChevron: true
    },
    {
      id: 'COMPLETED',
      label: 'Completed Logs',
      amharicLabel: 'የተጠናቀቁ ጥገናዎች',
      icon: CheckCircle2,
      badge: `${completedCount}`,
      badgeColor: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
    }
  ];

  return (
    <DashboardLayout
      activeTab={activeFilter}
      onTabChange={(tab) => setActiveFilter(tab as any)}
      taskLists={maintenanceTaskLists}
      bannerImage="/assets/images/campus_library.jpg"
    >
      <div className="space-y-6 animate-in fade-in">
      {/* Top Banner */}
      <div className="rounded-3xl border-2 border-sky-300/90 dark:border-sky-500/40 bg-gradient-to-r from-sky-50 via-white to-sky-100/80 dark:from-[#071129] dark:via-[#0D1E42] dark:to-[#071636] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md relative overflow-hidden">
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-sky-400 via-sky-500 to-blue-500" />
        <div className="flex items-center space-x-4">
          <div className="p-3.5 bg-gradient-to-br from-sky-500 to-blue-600 rounded-2xl text-white shadow-lg shadow-sky-500/25">
            <Wrench className="w-8 h-8" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                {language === 'am' ? 'የጥገናና ፋሲሊቲ ኢንጂነሪንግ ክፍል' : 'Dormitory Maintenance & Work Orders Desk'}
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-500/40">
                ⚡ {language === 'am' ? 'የሜዳ ኦፕሬሽን' : 'FIELD OPERATIONS'}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 font-medium">
              {language === 'am'
                ? 'ገቢር የጥገና ትዕዛዞች፣ በአይ የተደረጉ የደረጃ ምደባዎች እና የማጠናቀቂያ ሪፖርቶች በሁሉም ዶርሞች ውስጥ::'
                : 'Active repair tickets, AI severity categorization, and completion logs across student residential blocks.'}
            </p>
          </div>
        </div>

        {/* Counters */}
        <div className="flex items-center space-x-3">
          <div className="px-4 py-2.5 rounded-2xl bg-gradient-to-br from-sky-50 to-sky-100/80 dark:from-sky-950/80 dark:to-slate-900 border-2 border-sky-200 dark:border-sky-500/40 text-center shadow-sm">
            <div className="text-[10px] text-sky-700 dark:text-sky-300 uppercase font-mono font-bold">
              {language === 'am' ? 'አስቸኳይ አደጋ' : 'Urgent Hazard'}
            </div>
            <div className="text-xl font-black text-sky-700 dark:text-sky-300 flex items-center justify-center space-x-1">
              <Flame className="w-4 h-4 text-sky-500 animate-pulse" />
              <span>{urgentCount}</span>
            </div>
          </div>

          <div className="px-4 py-2.5 rounded-2xl bg-gradient-to-br from-sky-50 to-blue-100/70 dark:from-blue-950/80 dark:to-slate-900 border-2 border-sky-200 dark:border-sky-500/40 text-center shadow-sm">
            <div className="text-[10px] text-sky-700 dark:text-sky-300 uppercase font-mono font-bold">
              {language === 'am' ? 'በሂደት ላይ' : 'In Progress'}
            </div>
            <div className="text-xl font-black text-sky-600 dark:text-sky-400">{inProgressCount}</div>
          </div>
        </div>
      </div>

      {actionMsg && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-500 rounded-xl text-emerald-800 dark:text-emerald-300 text-xs flex items-center space-x-2 animate-in fade-in">
          <CheckCircle2 className="w-4 h-4" />
          <span>{actionMsg}</span>
        </div>
      )}

      {/* Tickets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTickets.map(ticket => (
          <div 
            key={ticket.id}
            className="p-5 rounded-2xl border-2 transition-all flex flex-col justify-between relative overflow-hidden bg-white dark:bg-slate-900/90 border-sky-200/90 dark:border-sky-500/30 hover:border-sky-400 dark:hover:border-sky-400 shadow-sm hover:shadow-md"
          >
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-400 via-sky-500 to-blue-500" />
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-1.5 font-mono text-xs font-bold text-orange-600 dark:text-orange-400">
                  {getCategoryIcon(ticket.category)}
                  <span>{ticket.ticketNumber}</span>
                </div>

                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  ticket.priority === 'URGENT' 
                    ? 'bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-400 border border-red-300 dark:border-red-800'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                }`}>
                  {formatPriority(language, ticket.priority)}
                </span>
              </div>

              <div>
                <div className="text-slate-900 dark:text-white font-bold text-sm">
                  {getDormName(language, ticket.dormitoryName, dormitories)}
                </div>
                <div className="text-xs text-cyan-600 dark:text-cyan-400 font-mono">
                  {language === 'am' ? 'ቦታ፡ ክፍል ' : 'Location: Room '} {ticket.roomNumber}
                </div>
              </div>

              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-950/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800">
                "{ticket.description}"
              </p>

              {ticket.imageUrl && (
                <div 
                  onClick={() => setPreviewModalImg(ticket.imageUrl!)}
                  className="group relative rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 h-28 cursor-pointer hover:border-orange-500 transition-all"
                  title={language === 'am' ? 'ፎቶውን በሙሉ መጠን ለማየት ይጫኑ' : 'Click to inspect full photo'}
                >
                  <img src={ticket.imageUrl} alt="Complaint Issue" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center space-x-1.5 text-white text-xs font-bold">
                    <Maximize2 className="w-4 h-4" />
                    <span>{language === 'am' ? 'አጉላ' : 'Enlarge'}</span>
                  </div>
                  <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/70 text-[9px] text-white font-mono">
                    {language === 'am' ? 'የብልሽቱ ፎቶ' : 'Defect Photo'}
                  </span>
                </div>
              )}

              <div className="text-[10px] text-slate-400 flex justify-between pt-1">
                <span>{language === 'am' ? 'አመልካች፡ ' : 'Reporter: '}{getStudentName(language, ticket.studentName, officialStudents)}</span>
                <span>{ticket.createdAt}</span>
              </div>

              {ticket.repairNotes && (
                <div className="p-2 rounded bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/40 text-[11px] text-emerald-800 dark:text-emerald-300">
                  {language === 'am' ? 'የጥገና ማስታወሻ፡ ' : 'Notes: '}{ticket.repairNotes}
                </div>
              )}
            </div>

            {/* Action buttons */}
            <div className="mt-4 pt-3 border-t border-slate-200 dark:border-slate-800/80 flex items-center justify-end space-x-2">
              {ticket.status !== 'IN_PROGRESS' && ticket.status !== 'COMPLETED' && (
                <button
                  onClick={() => handleStartRepair(ticket.id)}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg text-xs transition shadow-sm cursor-pointer"
                >
                  {language === 'am' ? 'ስራ ጀምር' : 'Start Work'}
                </button>
              )}

              {ticket.status === 'IN_PROGRESS' && (
                <button
                  onClick={() => {
                    setSelectedTicket(ticket);
                    setCompletionNotes('');
                  }}
                  className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs transition flex items-center space-x-1 shadow-sm cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>{language === 'am' ? 'እንደተጠናቀቀ መዝግብ' : 'Mark Completed'}</span>
                </button>
              )}

              {ticket.status === 'COMPLETED' && (
                <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold flex items-center space-x-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{language === 'am' ? 'ስራው ተረጋግጧል' : 'Work Verified'}</span>
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Completion Notes Modal */}
      {selectedTicket && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-emerald-500/40 rounded-2xl p-6 shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <FileCheck className="w-4 h-4 text-emerald-500" />
                <span>{language === 'am' ? `የተከናወነውን ጥገና አረጋግጥ፡ ${selectedTicket.ticketNumber}` : `Complete Repair Task: ${selectedTicket.ticketNumber}`}</span>
              </h3>
              <button onClick={() => setSelectedTicket(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer">✕</button>
            </div>

            <form onSubmit={handleCompleteRepair} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                  {language === 'am' ? 'የተከናወነው ጥገና ዝርዝር ማስታወሻ *' : 'Work Done / Repair Notes *'}
                </label>
                <textarea
                  rows={3}
                  value={completionNotes}
                  onChange={(e) => setCompletionNotes(e.target.value)}
                  placeholder={language === 'am' ? 'የተተካውን መለዋወጫና የተከናወነውን ስራ በዝርዝር ይግለጹ...' : 'Detail replaced parts, tests conducted, and resolved defect...'}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedTicket(null)}
                  className="px-3 py-1.5 bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded text-xs cursor-pointer"
                >
                  {language === 'am' ? 'ሰርዝ' : 'Cancel'}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded text-xs cursor-pointer"
                >
                  {language === 'am' ? 'ስራውን አጠናቅቅ' : 'Submit & Close Ticket'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </div>

      {/* Full Photo Inspection Modal for Maintenance Technician */}
      {previewModalImg && (
        <div 
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setPreviewModalImg(null)}
        >
          <div 
            className="relative max-w-2xl w-full bg-white dark:bg-slate-900 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shadow-2xl p-4 animate-in zoom-in-95" 
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800 mb-3">
              <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <Wrench className="w-4 h-4 text-orange-600 dark:text-orange-400" />
                <span>{language === 'am' ? 'የብልሽት ፎቶ ዝርዝር ምርመራ' : 'Work Order Defect Inspection'}</span>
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
              <img src={previewModalImg} alt="Damage Defect Full Inspection" className="w-full max-h-[75vh] object-contain" />
            </div>

            <div className="pt-3 flex items-center justify-between">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono">
                {language === 'am' ? 'የጥገና ኢንጂነሪንግ እይታ' : 'Field Technician Diagnostic View'}
              </span>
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
