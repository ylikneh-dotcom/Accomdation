import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import { useAuth, extractBatchYear, alignStudentIdWithBatch, isStudentIdMatchingBatch } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useTheme } from '../../context/ThemeContext';
import { OfficialStudentRecord, College, Department, User, UserRole, StudentCategory } from '../../types';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import {
  Users,
  Upload,
  Plus,
  Trash2,
  CheckCircle,
  AlertTriangle,
  Download,
  Building,
  BookOpen,
  Settings,
  Search,
  Database,
  Activity,
  UserPlus,
  ShieldCheck,
  BarChart3,
  Layers,
  Edit,
  X,
  Phone,
  Mail,
  Check,
  Building2,
  Wrench,
  Package,
  UserCheck,
  Menu,
  ChevronDown,
  LayoutDashboard,
  Bed,
  Landmark,
  ArrowRight,
  PieChart as PieChartIcon,
  Camera,
  Eye,
  EyeOff,
  Lock,
  CheckCircle2,
  Image as ImageIcon,
  FileCheck,
  FileSpreadsheet,
  Filter,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

export const SuperAdminDashboard: React.FC = () => {
  const {
    officialStudents,
    colleges,
    departments,
    batches,
    semesters,
    dormitories,
    properties,
    complaints,
    applications,
    auditLogs,
    allUsers,
    addOfficialStudentsBulk,
    addOfficialStudentSingle,
    updateOfficialStudentStatus,
    updateOfficialStudentRecord,
    alignAllStudentIdsToBatch,
    deleteOfficialStudent,
    addCollege,
    updateCollege,
    deleteCollege,
    addDepartment,
    updateDepartment,
    deleteDepartment,
    addDormitory,
    deleteDormitory,
    adminAuditComplaint,
    addStaffUser,
    updateStaffUser,
    emailChangeRequests,
    reviewEmailChangeRequest
  } = useAuth();
  const { language, t } = useLanguage();
  const { theme } = useTheme();

  // Active sub-tab (defaults to 'dashboard' matching the reference mockup)
  const [activeTab, setActiveTab] = useState<'dashboard' | 'analytics' | 'roster' | 'dormitories' | 'academics' | 'staff' | 'maintenance_audit' | 'audit' | 'settings'>('dashboard');
  const [showListsMenu, setShowListsMenu] = useState(false);
  const [distributionSemester, setDistributionSemester] = useState('This Semester');

  // Search, Multi-Classification & Pagination for Large Official Student Roster
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCollege, setFilterCollege] = useState('ALL');
  const [filterDept, setFilterDept] = useState('ALL');
  const [filterBatch, setFilterBatch] = useState('ALL');
  const [filterCategory, setFilterCategory] = useState<'ALL' | StudentCategory>('ALL');
  const [filterGender, setFilterGender] = useState<'ALL' | 'MALE' | 'FEMALE'>('ALL');
  const [filterSemester, setFilterSemester] = useState('ALL');
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [filterAccount, setFilterAccount] = useState<'ALL' | 'REGISTERED' | 'UNREGISTERED'>('ALL');
  const [rosterGroupBy, setRosterGroupBy] = useState<'NONE' | 'COLLEGE' | 'DEPARTMENT' | 'BATCH' | 'CATEGORY'>('NONE');
  const [rosterPage, setRosterPage] = useState(1);
  const [rosterPageSize, setRosterPageSize] = useState(25);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});

  // Manual Add Student Modal State
  const [showAddStudentModal, setShowAddStudentModal] = useState(false);
  const [newStudentCategory, setNewStudentCategory] = useState<StudentCategory>('SENIOR');
  const [newStudentId, setNewStudentId] = useState('');
  const [newStudentEntranceId, setNewStudentEntranceId] = useState('');
  const [newStudentNameEn, setNewStudentNameEn] = useState('');
  const [newStudentNameAm, setNewStudentNameAm] = useState('');
  const [newStudentCollege, setNewStudentCollege] = useState('');
  const [newStudentDept, setNewStudentDept] = useState('');
  const [newStudentBatch, setNewStudentBatch] = useState('Batch 2026');
  const [newStudentSemester, setNewStudentSemester] = useState('Semester 1');
  const [newStudentGender, setNewStudentGender] = useState<'MALE' | 'FEMALE'>('MALE');
  const [manualAddError, setManualAddError] = useState('');

  // Edit Student Modal State
  const [editingStudent, setEditingStudent] = useState<OfficialStudentRecord | null>(null);

  // Bulk Upload File State (Excel .xlsx/.xls & CSV)
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadText, setUploadText] = useState('');
  const [uploadFileName, setUploadFileName] = useState('');
  const [uploadParsedRows, setUploadParsedRows] = useState<(OfficialStudentRecord & { isDuplicate?: boolean })[]>([]);
  const [uploadParseError, setUploadParseError] = useState('');
  const [uploadSuccessMsg, setUploadSuccessMsg] = useState('');
  const excelInputRef = React.useRef<HTMLInputElement>(null);

  // Academic Structure State: Add College
  const [newCollegeName, setNewCollegeName] = useState('');
  const [newCollegeAmharic, setNewCollegeAmharic] = useState('');
  const [newCollegeCode, setNewCollegeCode] = useState('');
  const [newCollegeDesc, setNewCollegeDesc] = useState('');
  const [collegeMsg, setCollegeMsg] = useState<{ text: string; error: boolean } | null>(null);

  // Edit College Modal
  const [editingCollege, setEditingCollege] = useState<College | null>(null);

  // Academic Structure State: Add Dept
  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptAmharic, setNewDeptAmharic] = useState('');
  const [newDeptCode, setNewDeptCode] = useState('');
  const [newDeptCollegeId, setNewDeptCollegeId] = useState(colleges[0]?.id || '');
  const [deptMsg, setDeptMsg] = useState<{ text: string; error: boolean } | null>(null);

  // Edit Department Modal
  const [editingDept, setEditingDept] = useState<Department | null>(null);

  // Staff Management State (Mandatory Photo, Phone & Password)
  const [showAddStaffModal, setShowAddStaffModal] = useState(false);
  const [staffName, setStaffName] = useState('');
  const [staffNameAm, setStaffNameAm] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPhone, setStaffPhone] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [showStaffPassword, setShowStaffPassword] = useState(false);
  const [staffPhoto, setStaffPhoto] = useState('');
  const [staffPhotoError, setStaffPhotoError] = useState('');
  const staffPhotoInputRef = React.useRef<HTMLInputElement>(null);
  const [staffRole, setStaffRole] = useState<UserRole>('DORMITORY_MANAGER');
  const [staffAssignedDorm, setStaffAssignedDorm] = useState('');
  const [staffAssignedArea, setStaffAssignedArea] = useState('');
  const [staffSuccessMsg, setStaffSuccessMsg] = useState('');

  // Dormitory Management State (Add & Delete Block)
  const [showAddDormModal, setShowAddDormModal] = useState(false);
  const [newDormNameEn, setNewDormNameEn] = useState('');
  const [newDormNameAm, setNewDormNameAm] = useState('');
  const [newDormBlockNum, setNewDormBlockNum] = useState('');
  const [newDormGender, setNewDormGender] = useState<'MALE' | 'FEMALE'>('MALE');
  const [newDormFloors, setNewDormFloors] = useState(4);
  const [newDormRooms, setNewDormRooms] = useState(64);
  const [newDormBeds, setNewDormBeds] = useState(256);
  const [newDormProctor, setNewDormProctor] = useState('');
  const [newDormImage, setNewDormImage] = useState('/assets/images/dormitory_blocks.jpg');

  // Maintenance Bilateral Oversight Desk State
  const [auditFilter, setAuditFilter] = useState<'ALL' | 'PENDING' | 'VERIFIED' | 'DISCREPANCY'>('ALL');
  const [previewDefectPhoto, setPreviewDefectPhoto] = useState<string | null>(null);
  const [discrepancyTicketId, setDiscrepancyTicketId] = useState<string | null>(null);
  const [discrepancyNote, setDiscrepancyNote] = useState('');
  const [showDiscrepancyModal, setShowDiscrepancyModal] = useState(false);

  // Edit Staff Modal State
  const [editingStaff, setEditingStaff] = useState<User | null>(null);
  const [editStaffPassword, setEditStaffPassword] = useState('');

  // SMTP / Email Delivery Settings & Outbox State
  const [smtpConfigured, setSmtpConfigured] = useState(false);
  const [smtpHost, setSmtpHost] = useState('smtp.gmail.com');
  const [smtpPort, setSmtpPort] = useState('465');
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpPass, setSmtpPass] = useState('');
  const [smtpFrom, setSmtpFrom] = useState('');
  const [smtpTestEmail, setSmtpTestEmail] = useState('');
  const [smtpStatusMsg, setSmtpStatusMsg] = useState<{ type: 'success' | 'error'; text: string; previewUrl?: string } | null>(null);
  const [smtpBusy, setSmtpBusy] = useState(false);
  const [mailOutbox, setMailOutbox] = useState<Array<{
    id: string;
    to: string;
    purpose: string;
    mode: string;
    status: string;
    smtpError?: string;
    sentAt: string;
  }>>([]);

  React.useEffect(() => {
    if (activeTab !== 'settings') return;
    void fetch('/api/mail/config')
      .then(r => (r.ok ? r.json() : null))
      .then(cfg => {
        if (!cfg) return;
        setSmtpConfigured(Boolean(cfg.configured));
        if (cfg.host) setSmtpHost(cfg.host);
        if (cfg.port) setSmtpPort(String(cfg.port));
        if (cfg.user) setSmtpUser(cfg.user);
        if (cfg.from) setSmtpFrom(cfg.from);
      })
      .catch(() => {});
    void fetch('/api/mail/outbox')
      .then(r => (r.ok ? r.json() : null))
      .then(d => {
        if (Array.isArray(d?.outbox)) setMailOutbox(d.outbox);
      })
      .catch(() => {});
  }, [activeTab]);

  // Quick Notification Toast
  const [toastMsg, setToastMsg] = useState('');
  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2500);
  };

  // Helper for bilingual display
  const getBilingualText = (enText?: string, amText?: string) => {
    if (language === 'am') {
      return amText || enText || '';
    }
    return enText || amText || '';
  };

  // Helper for student full name display
  const getStudentDisplayName = (s: OfficialStudentRecord) => {
    if (language === 'am') {
      return s.amharicName || s.fullName;
    }
    return s.fullName;
  };

  // Helper for college name display
  const getCollegeDisplayName = (colName: string) => {
    const col = colleges.find(c => c.name === colName);
    if (!col) return colName;
    return language === 'am' ? col.amharicName : col.name;
  };

  // Helper for department name display
  const getDeptDisplayName = (deptName: string) => {
    const dept = departments.find(d => d.name === deptName);
    if (!dept) return deptName;
    return language === 'am' ? dept.amharicName : dept.name;
  };

  // Dynamic Classification Options for Large Student Rosters
  const rosterCollegeOptions = Array.from(
    new Set([
      ...colleges.map(c => c.name),
      ...officialStudents.map(s => s.collegeName).filter(Boolean)
    ])
  ).sort();

  const rosterDepartmentOptions = Array.from(
    new Set([
      ...departments
        .filter(d => filterCollege === 'ALL' || d.collegeName === filterCollege)
        .map(d => d.name),
      ...officialStudents
        .filter(s => filterCollege === 'ALL' || s.collegeName === filterCollege)
        .map(s => s.departmentName)
        .filter(Boolean)
    ])
  ).sort();

  const rosterBatchOptions = Array.from(
    new Set(officialStudents.map(s => s.batch).filter(Boolean))
  ).sort();

  const rosterSemesterOptions = Array.from(
    new Set(officialStudents.map(s => s.semester).filter(Boolean))
  ).sort();

  // Filtered Students across all classifications
  const filteredStudents = officialStudents.filter(s => {
    const query = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !query ||
      s.fullName.toLowerCase().includes(query) ||
      (s.amharicName && s.amharicName.toLowerCase().includes(query)) ||
      s.studentId.toLowerCase().includes(query) ||
      (s.entranceId && s.entranceId.toLowerCase().includes(query)) ||
      (s.nationalIdFan && s.nationalIdFan.toLowerCase().includes(query)) ||
      (s.phone && s.phone.toLowerCase().includes(query)) ||
      s.departmentName.toLowerCase().includes(query) ||
      s.collegeName.toLowerCase().includes(query);
    const matchesCollege = filterCollege === 'ALL' || s.collegeName === filterCollege;
    const matchesDept = filterDept === 'ALL' || s.departmentName === filterDept;
    const matchesBatch = filterBatch === 'ALL' || s.batch === filterBatch;
    const matchesCategory = filterCategory === 'ALL' || (s.studentCategory || 'SENIOR') === filterCategory;
    const matchesGender = filterGender === 'ALL' || s.gender === filterGender;
    const matchesSemester = filterSemester === 'ALL' || s.semester === filterSemester;
    const matchesStatus = filterStatus === 'ALL' || s.status === filterStatus;
    const matchesAccount =
      filterAccount === 'ALL' ||
      (filterAccount === 'REGISTERED' ? s.isRegistered : !s.isRegistered);

    return (
      matchesSearch &&
      matchesCollege &&
      matchesDept &&
      matchesBatch &&
      matchesCategory &&
      matchesGender &&
      matchesSemester &&
      matchesStatus &&
      matchesAccount
    );
  });

  const resetRosterFilters = () => {
    setSearchQuery('');
    setFilterCollege('ALL');
    setFilterDept('ALL');
    setFilterBatch('ALL');
    setFilterCategory('ALL');
    setFilterGender('ALL');
    setFilterSemester('ALL');
    setFilterStatus('ALL');
    setFilterAccount('ALL');
    setRosterPage(1);
  };

  const totalRosterPages = Math.max(1, Math.ceil(filteredStudents.length / rosterPageSize));
  const safeRosterPage = Math.min(rosterPage, totalRosterPages);
  const paginatedStudents = filteredStudents.slice(
    (safeRosterPage - 1) * rosterPageSize,
    safeRosterPage * rosterPageSize
  );

  // Grouped students map when browsing by classification
  const groupedStudentsEntries = React.useMemo(() => {
    if (rosterGroupBy === 'NONE') return [];
    const groups = new Map<string, OfficialStudentRecord[]>();
    filteredStudents.forEach(s => {
      const key =
        rosterGroupBy === 'COLLEGE'
          ? (s.collegeName || 'Unassigned College')
          : rosterGroupBy === 'DEPARTMENT'
            ? (s.departmentName || 'Unassigned Department')
            : rosterGroupBy === 'BATCH'
              ? (s.batch || 'Unassigned Batch')
              : (s.studentCategory || 'SENIOR');
      const existing = groups.get(key) || [];
      existing.push(s);
      groups.set(key, existing);
    });
    return Array.from(groups.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [filteredStudents, rosterGroupBy]);

  // Calculate high-level stats
  const totalOfficial = officialStudents.length;
  const verifiedCount = officialStudents.filter(s => s.status === 'VERIFIED').length;
  const flaggedCount = officialStudents.filter(s => s.status === 'FLAGGED').length;
  const registeredCount = officialStudents.filter(s => s.isRegistered).length;

  const totalBeds = dormitories.reduce((acc, d) => acc + d.totalBeds, 0);
  const occupiedBeds = dormitories.reduce((acc, d) => acc + d.occupiedBeds, 0);
  const availableBeds = totalBeds - occupiedBeds;

  // Chart data: Students by College
  const studentsByCollegeData = colleges.map(col => {
    const count = officialStudents.filter(s => s.collegeName === col.name).length;
    return {
      name: col.code,
      fullName: language === 'am' ? col.amharicName : col.name,
      count
    };
  });

  // Chart data: Bed Occupancy
  const bedData = [
    { name: language === 'am' ? 'የተያዘ' : 'Occupied', value: occupiedBeds, color: '#0284c7' },
    { name: language === 'am' ? 'ክፍት' : 'Available', value: availableBeds, color: '#10b981' }
  ];

  // Handle Manual Student Add (Supports SENIOR, FRESHMAN & REMEDIAL)
  const handleAddStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setManualAddError('');

    if (newStudentCategory === 'FRESHMAN' || newStudentCategory === 'REMEDIAL') {
      const cleanEntrance = newStudentEntranceId.trim().toUpperCase();
      if (!cleanEntrance || !newStudentNameEn.trim()) {
        setManualAddError(
          language === 'am'
            ? 'ለአዲስ (Freshman) ወይም ለሪሜዲያል ተማሪዎች የመግቢያ መታወቂያ (Entrance ID) እና ሙሉ ስም ያስፈልጋል::'
            : 'Entrance ID and Official Full Name are required for Freshman & Remedial intake.'
        );
        return;
      }

      if (officialStudents.some(s => s.entranceId?.toUpperCase() === cleanEntrance)) {
        setManualAddError(
          language === 'am'
            ? `የመግቢያ መታወቂያ ${cleanEntrance} ቀደም ሲል በመዝገቡ ውስጥ ይገኛል::`
            : `Duplicate Error: Entrance ID ${cleanEntrance} already exists in the official roster.`
        );
        return;
      }

      const regYearBatch = `Batch ${new Date().getFullYear()}`;
      addOfficialStudentSingle({
        studentId: 'PENDING-ID',
        entranceId: cleanEntrance,
        studentCategory: newStudentCategory,
        fullName: newStudentNameEn.trim(),
        amharicName: newStudentNameAm.trim() || newStudentNameEn.trim(),
        collegeName: newStudentCategory === 'REMEDIAL' ? 'Remedial Studies Directorate' : 'Freshman Studies Directorate',
        departmentName: newStudentCategory === 'REMEDIAL' ? 'Remedial Program' : 'Freshman Program',
        batch: regYearBatch,
        semester: 'Semester 1',
        gender: newStudentGender,
        status: 'VERIFIED',
        notes: `${newStudentCategory} intake entered by Admin • Batch & WCU/batch/**** auto-generated on registration date`
      });

      setShowAddStudentModal(false);
      setNewStudentId('');
      setNewStudentEntranceId('');
      setNewStudentNameEn('');
      setNewStudentNameAm('');
      showToast(
        language === 'am'
          ? `${newStudentCategory === 'FRESHMAN' ? 'ፍሬሽማን' : 'ሪሜዲያል'} ተማሪ (${cleanEntrance}) ተመዝግቧል!`
          : `${newStudentCategory} student (${cleanEntrance}) added to official roster!`
      );
      return;
    }

    if (!newStudentId || !newStudentNameEn || !newStudentCollege || !newStudentDept) {
      setManualAddError(language === 'am' ? 'እባክዎ ሁሉንም አስፈላጊ መስኮች ይሙሉ::' : 'All required fields must be filled.');
      return;
    }

    const cleanManualId = newStudentId.trim().toUpperCase();
    const manualIdMatch = cleanManualId.match(/^WCU\/(\d{4})\/([A-Z0-9]{4})$/i);
    if (!manualIdMatch) {
      setManualAddError(
        language === 'am'
          ? 'የተማሪ መታወቂያ በ WCU/batch/**** ቅርጽ መሆን አለበት (ለምሳሌ፡ WCU/2024/0099)::'
          : 'Student ID must strictly follow WCU/batch/**** format (e.g. WCU/2024/0099).'
      );
      return;
    }

    const selectedBatchYear = extractBatchYear(newStudentBatch);
    if (selectedBatchYear && manualIdMatch[1] !== selectedBatchYear) {
      setManualAddError(
        language === 'am'
          ? `የተማሪ መታወቂያ ባች (${manualIdMatch[1]}) ከመደበኛ ባች (${newStudentBatch}) ጋር እኩል መሆን አለበት (WCU/${selectedBatchYear}/${manualIdMatch[2]})::`
          : `Student ID batch (${manualIdMatch[1]}) must equal selected Batch (${newStudentBatch}). Use WCU/${selectedBatchYear}/${manualIdMatch[2]}.`
      );
      return;
    }

    if (officialStudents.some(s => s.studentId.toUpperCase() === cleanManualId)) {
      setManualAddError(
        language === 'am'
          ? `የተማሪ መታወቂያ ${cleanManualId} ቀደም ሲል በመዝገቡ ውስጥ ይገኛል::`
          : `Duplicate Error: Student ID ${cleanManualId} already exists in the official roster.`
      );
      return;
    }

    addOfficialStudentSingle({
      studentId: cleanManualId,
      studentCategory: 'SENIOR',
      fullName: newStudentNameEn.trim(),
      amharicName: newStudentNameAm.trim() || newStudentNameEn.trim(),
      collegeName: newStudentCollege,
      departmentName: newStudentDept,
      batch: newStudentBatch,
      semester: newStudentSemester,
      gender: newStudentGender,
      status: 'VERIFIED',
      notes: language === 'am' ? 'በዋና አስተዳዳሪ በእጅ የተመዘገበ' : 'Manually entered by Super Admin'
    });

    setShowAddStudentModal(false);
    setNewStudentId('');
    setNewStudentEntranceId('');
    setNewStudentNameEn('');
    setNewStudentNameAm('');
    showToast(language === 'am' ? 'ተማሪው በተሳካ ሁኔታ ተመዝግቧል!' : 'Student added successfully to official roster!');
  };

  // Handle Student Edit Submit
  const handleEditStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;

    const alignedStudentId =
      editingStudent.studentId.trim().toUpperCase() === 'PENDING-ID'
        ? 'PENDING-ID'
        : alignStudentIdWithBatch(editingStudent.studentId, editingStudent.batch);

    updateOfficialStudentRecord(editingStudent.id, {
      fullName: editingStudent.fullName,
      amharicName: editingStudent.amharicName,
      studentId: alignedStudentId,
      collegeName: editingStudent.collegeName,
      departmentName: editingStudent.departmentName,
      batch: editingStudent.batch,
      semester: editingStudent.semester,
      gender: editingStudent.gender,
      status: editingStudent.status,
      notes: editingStudent.notes
    });

    setEditingStudent(null);
    showToast(
      language === 'am'
        ? `የተማሪው መረጃና መታወቂያ (${alignedStudentId}) ተሻሽሏል!`
        : `Student record updated (ID aligned to batch: ${alignedStudentId})!`
    );
  };

  // Helper: normalize Excel header lookups across flexible column names
  const getExcelCell = (row: Record<string, unknown>, aliases: string[]): string => {
    const normalizedEntries = Object.entries(row).map(([k, v]) => [
      k.trim().toLowerCase().replace(/[\s_/-]+/g, ''),
      String(v ?? '').trim()
    ] as const);
    for (const alias of aliases) {
      const hit = normalizedEntries.find(([k]) => k === alias);
      if (hit && hit[1]) return hit[1];
    }
    return '';
  };

  // Map raw Excel/CSV row objects to OfficialStudentRecord with duplicate checking
  const buildParsedStudentRecords = (
    recordsInput: Array<Record<string, unknown> | string[]>,
    sourceLabel: string
  ): (OfficialStudentRecord & { isDuplicate?: boolean })[] => {
    const fallbackYear = String(new Date().getFullYear());
    const existingSeniorIds = new Set(
      officialStudents
        .filter(s => s.studentId && s.studentId.toUpperCase() !== 'PENDING-ID')
        .map(s => s.studentId.toUpperCase())
    );
    const existingEntranceIds = new Set(
      officialStudents.filter(s => s.entranceId).map(s => s.entranceId!.toUpperCase())
    );
    const seenSenior = new Set<string>();
    const seenEntrance = new Set<string>();

    const out: (OfficialStudentRecord & { isDuplicate?: boolean })[] = [];

    recordsInput.forEach((rawRow, index) => {
      let rawCategory = '';
      let rawStudentId = '';
      let rawEntranceId = '';
      let rawFan = '';
      let fullName = '';
      let amharicName = '';
      let phone = '';
      let collegeName = '';
      let departmentName = '';
      let batch = '';
      let semester = '';
      let rawGender = '';

      if (Array.isArray(rawRow)) {
        const parts = rawRow.map(c => String(c ?? '').trim());
        if (parts.every(p => !p)) return;
        const firstCol = parts[0].toLowerCase();
        if (index === 0 && (firstCol.includes('student') || firstCol.includes('category') || firstCol === 'id')) return;

        // Positional CSV fallback: StudentID, FullName(EN), FullName(AM), College, Department, Batch, Semester, Gender, [EntranceID, FAN, Phone, Category]
        rawStudentId = parts[0] || '';
        fullName = parts[1] || '';
        amharicName = parts[2] || fullName;
        collegeName = parts[3] || '';
        departmentName = parts[4] || '';
        batch = parts[5] || '';
        semester = parts[6] || '';
        rawGender = (parts[7] || '').toUpperCase();
        rawEntranceId = parts[8] || '';
        rawFan = (parts[9] || '').replace(/\D/g, '');
        phone = parts[10] || '';
        rawCategory = parts[11] || '';
      } else {
        rawCategory = getExcelCell(rawRow, ['category', 'studentcategory', 'studenttype', 'type']);
        rawStudentId = getExcelCell(rawRow, ['studentid', 'wcuid', 'idnumber', 'universityid', 'id']);
        rawEntranceId = getExcelCell(rawRow, ['entranceid', 'entrance', 'entrancenumber', 'nationalexamid', 'examid']);
        rawFan = getExcelCell(rawRow, ['nationalidfan', 'nationalid', 'fan', 'fayda', 'faydaid', 'faydanumber']).replace(/\D/g, '');
        fullName = getExcelCell(rawRow, ['fullnameen', 'fullname', 'studentname', 'name', 'officialname']);
        amharicName = getExcelCell(rawRow, ['fullnameam', 'amharicname', 'nameam', 'amharic']) || fullName;
        phone = getExcelCell(rawRow, ['phone', 'phonenumber', 'mobile', 'tel', 'telephone']);
        collegeName = getExcelCell(rawRow, ['college', 'collegename', 'faculty', 'school']);
        departmentName = getExcelCell(rawRow, ['department', 'departmentname', 'dept', 'program']);
        batch = getExcelCell(rawRow, ['batch', 'batchyear', 'year', 'entryyear']);
        semester = getExcelCell(rawRow, ['semester', 'sem']);
        rawGender = getExcelCell(rawRow, ['gender', 'sex']).toUpperCase();
      }

      if (!fullName || (!rawStudentId && !rawEntranceId)) return;

      const catUpper = rawCategory.toUpperCase();
      let category: StudentCategory = 'SENIOR';
      if (catUpper.includes('REMED')) {
        category = 'REMEDIAL';
      } else if (catUpper.includes('FRESH')) {
        category = 'FRESHMAN';
      } else if (catUpper.includes('SEN')) {
        category = 'SENIOR';
      } else if (rawEntranceId && (!rawStudentId || rawStudentId.toUpperCase() === 'PENDING-ID')) {
        category = rawEntranceId.toUpperCase().startsWith('REM') ? 'REMEDIAL' : 'FRESHMAN';
      }

      const normalizedEntrance = rawEntranceId ? rawEntranceId.toUpperCase() : undefined;
      const idYearMatch = rawStudentId.trim().match(/^WCU\/(\d{4})\/([A-Za-z0-9]{4})$/i);
      const explicitBatchYear = extractBatchYear(batch);
      const finalBatchYear = explicitBatchYear || (idYearMatch ? idYearMatch[1] : fallbackYear);
      const resolvedBatch = batch || `Batch ${finalBatchYear}`;
      const normalizedStudentId =
        category === 'SENIOR'
          ? alignStudentIdWithBatch(
              rawStudentId || `WCU/${finalBatchYear}/${String(100 + index).padStart(4, '0')}`,
              resolvedBatch
            )
          : (rawStudentId && rawStudentId.toUpperCase() !== 'PENDING-ID'
              ? alignStudentIdWithBatch(rawStudentId, resolvedBatch)
              : 'PENDING-ID');

      const gender: 'MALE' | 'FEMALE' =
        rawGender.startsWith('F') || rawGender.includes('ሴት') ? 'FEMALE' : 'MALE';

      const isDup =
        (normalizedStudentId !== 'PENDING-ID' &&
          (existingSeniorIds.has(normalizedStudentId) || seenSenior.has(normalizedStudentId))) ||
        (Boolean(normalizedEntrance) &&
          (existingEntranceIds.has(normalizedEntrance!) || seenEntrance.has(normalizedEntrance!)));

      if (!isDup) {
        if (normalizedStudentId !== 'PENDING-ID') seenSenior.add(normalizedStudentId);
        if (normalizedEntrance) seenEntrance.add(normalizedEntrance);
      }

      out.push({
        id: `rec-imp-${Date.now()}-${index}`,
        studentId: normalizedStudentId,
        entranceId: normalizedEntrance,
        nationalIdFan: rawFan.length === 16 ? rawFan : undefined,
        studentCategory: category,
        fullName,
        amharicName: amharicName || fullName,
        phone: phone || undefined,
        collegeName:
          collegeName ||
          (category === 'REMEDIAL'
            ? 'Remedial Studies Directorate'
            : category === 'FRESHMAN'
              ? 'Freshman Studies Directorate'
              : 'College of Engineering and Technology'),
        departmentName:
          departmentName ||
          (category === 'REMEDIAL'
            ? 'Remedial Program'
            : category === 'FRESHMAN'
              ? 'Freshman Program'
              : 'Software Engineering'),
        batch: resolvedBatch,
        semester: semester || 'Semester 1',
        gender,
        status: 'VERIFIED',
        isRegistered: false,
        uploadedAt: new Date().toISOString().split('T')[0],
        notes: `Imported via ${sourceLabel}`,
        isDuplicate: isDup
      });
    });

    return out;
  };

  // Handle real Excel (.xlsx / .xls / .csv) file upload & preview
  const handleExcelFileUpload = async (file: File) => {
    setUploadParseError('');
    setUploadSuccessMsg('');
    setUploadFileName(file.name);

    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        setUploadParseError(language === 'am' ? 'በፋይሉ ውስጥ ባዶ ሉህ ተገኝቷል::' : 'No worksheet found inside the uploaded file.');
        setUploadParsedRows([]);
        return;
      }

      const sheet = workbook.Sheets[firstSheetName];
      const objectRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
      let parsed = buildParsedStudentRecords(objectRows, `Excel (${file.name})`);

      // Positional fallback if sheet used non-standard headers or no header row
      if (parsed.length === 0) {
        const arrayRows = XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1, defval: '' });
        parsed = buildParsedStudentRecords(arrayRows, `Excel (${file.name})`);
      }

      if (parsed.length === 0) {
        setUploadParseError(
          language === 'am'
            ? 'ተቀባይነት ያለው የተማሪ ረድፍ አልተገኘም:: እባክዎ ቢያንስ ሙሉ ስም (Full Name) እና የተማሪ/መግቢያ መታወቂያ (Student ID ወይም Entrance ID) ያካትቱ::'
            : 'No valid student rows detected. Include at least Full Name and Student ID (or Entrance ID for Freshman/Remedial).'
        );
      }
      setUploadParsedRows(parsed);
    } catch (err) {
      setUploadParsedRows([]);
      setUploadParseError(
        language === 'am'
          ? 'የExcel ፋይሉን ማንበብ አልተቻለም:: እባክዎ ትክክለኛ .xlsx፣ .xls ወይም .csv ፋይል ይምረጡ::'
          : 'Could not read spreadsheet file. Please upload a valid .xlsx, .xls, or .csv workbook.'
      );
    }
  };

  // Download working .xlsx Excel template for Admins
  const downloadExcelTemplate = () => {
    const templateRows = [
      {
        Category: 'SENIOR',
        'Student ID': 'WCU/2024/0501',
        'Entrance ID': '',
        'National ID / FAN': '1234567890123501',
        'Full Name (EN)': 'Ermias Alemu Desta',
        'Full Name (AM)': 'ኤርሚያስ አለሙ ደስታ',
        Phone: '+251 911 445566',
        College: 'College of Engineering and Technology',
        Department: 'Software Engineering',
        Batch: 'Batch 2024',
        Semester: 'Semester 1',
        Gender: 'MALE'
      },
      {
        Category: 'FRESHMAN',
        'Student ID': '',
        'Entrance ID': 'ENT/2026/1050',
        'National ID / FAN': '1234567890123502',
        'Full Name (EN)': 'Selamawit Bekele Tadesse',
        'Full Name (AM)': 'ሰላማዊት በቀለ ታደሰ',
        Phone: '+251 912 778899',
        College: '',
        Department: '',
        Batch: '',
        Semester: '',
        Gender: 'FEMALE'
      },
      {
        Category: 'REMEDIAL',
        'Student ID': '',
        'Entrance ID': 'REM/2026/2050',
        'National ID / FAN': '1234567890123503',
        'Full Name (EN)': 'Dawit Girma Kassa',
        'Full Name (AM)': 'ዳዊት ግርማ ካሳ',
        Phone: '+251 913 223344',
        College: '',
        Department: '',
        Batch: '',
        Semester: '',
        Gender: 'MALE'
      }
    ];

    const worksheet = XLSX.utils.json_to_sheet(templateRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Students');
    XLSX.writeFile(workbook, 'wachemo_student_upload_template.xlsx');
  };

  // Import parsed Excel rows or manual CSV text into officialStudents
  const handleBulkUpload = () => {
    setUploadParseError('');
    let parsedRecords: (OfficialStudentRecord & { isDuplicate?: boolean })[] = uploadParsedRows;

    // Fallback to pasted CSV text if no Excel file rows are loaded
    if (parsedRecords.length === 0 && uploadText.trim()) {
      const csvLines = uploadText
        .trim()
        .split('\n')
        .map(line => line.split(',').map(p => p.trim()));
      parsedRecords = buildParsedStudentRecords(csvLines, 'CSV batch upload');
    }

    const readyToImport = parsedRecords
      .filter(r => !r.isDuplicate)
      .map(({ isDuplicate: _dup, ...record }) => record);

    if (readyToImport.length === 0) {
      setUploadParseError(
        language === 'am'
          ? 'ለማስገባት ዝግጁ የሆነ አዲስ ተማሪ የለም (ሁሉም ቀድሞ ተመዝግበው ወይም ፋይል አልተመረጠም):: '
          : 'No new valid student records ready to import. Upload an Excel/CSV file or check for duplicates.'
      );
      return;
    }

    addOfficialStudentsBulk(readyToImport);
    setUploadSuccessMsg(
      language === 'am'
        ? `${readyToImport.length} ይፋዊ የተማሪዎች መዝገብ ከ${uploadFileName || 'CSV'} በተሳካ ሁኔታ ተጭኗል!`
        : `Successfully imported ${readyToImport.length} official student record(s)${uploadFileName ? ` from ${uploadFileName}` : ''}!`
    );
    showToast(
      language === 'am'
        ? `${readyToImport.length} ተማሪዎች ወደ ይፋዊ መዝገብ ገብተዋል!`
        : `Imported ${readyToImport.length} students into official roster!`
    );

    setTimeout(() => {
      setShowUploadModal(false);
      setUploadText('');
      setUploadFileName('');
      setUploadParsedRows([]);
      setUploadParseError('');
      setUploadSuccessMsg('');
    }, 1200);
  };

  // Export roster to CSV
  const exportToCSV = () => {
    const headers = 'Student ID,Full Name (EN),Full Name (AM),College,Department,Batch,Semester,Gender,Status,Is Registered\n';
    const rows = officialStudents.map(s =>
      `"${s.studentId}","${s.fullName}","${s.amharicName || s.fullName}","${s.collegeName}","${s.departmentName}","${s.batch}","${s.semester}","${s.gender}","${s.status}","${s.isRegistered}"`
    ).join('\n');

    const blob = new Blob([headers + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wachemo_university_official_students_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
  };

  // Add College (EN and AM)
  const handleAddCollege = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCollegeName || !newCollegeCode) return;
    addCollege({
      name: newCollegeName.trim(),
      amharicName: newCollegeAmharic.trim() || newCollegeName.trim(),
      code: newCollegeCode.trim().toUpperCase(),
      description: newCollegeDesc.trim(),
      isActive: true
    });
    setCollegeMsg({
      text: language === 'am' ? `${newCollegeName} ኮሌጅ በተሳካ ሁኔታ ተፈጥሯል!` : `College ${newCollegeName} created successfully!`,
      error: false
    });
    setNewCollegeName('');
    setNewCollegeCode('');
    setNewCollegeAmharic('');
    setNewCollegeDesc('');
  };

  // Edit College Submit
  const handleEditCollegeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCollege) return;

    const res = updateCollege(editingCollege.id, {
      name: editingCollege.name.trim(),
      amharicName: editingCollege.amharicName.trim() || editingCollege.name.trim(),
      code: editingCollege.code.trim().toUpperCase(),
      description: editingCollege.description,
      isActive: editingCollege.isActive
    });

    setEditingCollege(null);
    showToast(res.message);
  };

  // Delete College with Rule 11 check
  const handleDeleteCollege = (id: string) => {
    const res = deleteCollege(id);
    setCollegeMsg({ text: res.message, error: !res.success });
    if (res.success) {
      showToast(res.message);
    }
  };

  // Add Department (EN and AM)
  const handleAddDepartment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeptName || !newDeptCode || !newDeptCollegeId) return;
    const parentCol = colleges.find(c => c.id === newDeptCollegeId);
    if (!parentCol) return;

    addDepartment({
      collegeId: parentCol.id,
      collegeName: parentCol.name,
      name: newDeptName.trim(),
      amharicName: newDeptAmharic.trim() || newDeptName.trim(),
      code: newDeptCode.trim().toUpperCase(),
      isActive: true
    });
    setDeptMsg({
      text: language === 'am' ? `${newDeptName} ዲፓርትመንት በ${parentCol.amharicName} ስር ተፈጥሯል!` : `Department ${newDeptName} created under ${parentCol.name}!`,
      error: false
    });
    setNewDeptName('');
    setNewDeptCode('');
    setNewDeptAmharic('');
  };

  // Edit Department Submit
  const handleEditDepartmentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDept) return;

    const parentCol = colleges.find(c => c.id === editingDept.collegeId);
    const res = updateDepartment(editingDept.id, {
      name: editingDept.name.trim(),
      amharicName: editingDept.amharicName.trim() || editingDept.name.trim(),
      code: editingDept.code.trim().toUpperCase(),
      collegeId: editingDept.collegeId,
      collegeName: parentCol ? parentCol.name : editingDept.collegeName,
      isActive: editingDept.isActive
    });

    setEditingDept(null);
    showToast(res.message);
  };

  // Delete Department with Rule 11 check
  const handleDeleteDepartment = (id: string) => {
    const res = deleteDepartment(id);
    setDeptMsg({ text: res.message, error: !res.success });
    if (res.success) {
      showToast(res.message);
    }
  };

  // Add Staff User (Mandatory Photo, Phone & Password)
  const handleAddStaffSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStaffPhotoError('');
    if (!staffPhoto) {
      setStaffPhotoError(language === 'am' ? 'የሰራተኛው የፕሮፋይል ፎቶ መጫን ግዴታ ነው!' : 'Staff profile photo is strictly mandatory!');
      return;
    }
    if (!staffPhone || !staffPhone.trim()) {
      setStaffPhotoError(language === 'am' ? 'እባክዎ ትክክለኛ የስልክ ቁጥር ያስገቡ' : 'Staff phone number is strictly mandatory!');
      return;
    }
    if (!staffPassword || staffPassword.trim().length < 6) {
      setStaffPhotoError(language === 'am' ? 'ቢያንስ 6 ፊደላት ያለው የይለፍ ቃል (Password) ያስገቡ::' : 'Staff password is required (minimum 6 characters).');
      return;
    }
    if (!staffName || !staffEmail) return;

    const created = addStaffUser({
      name: staffName.trim(),
      amharicName: staffNameAm.trim() || staffName.trim(),
      email: staffEmail.trim(),
      password: staffPassword.trim(),
      phone: staffPhone.trim(),
      role: staffRole,
      assignedDormName: staffRole === 'DORMITORY_MANAGER' ? (staffAssignedDorm || 'Block 45 - Tewodros Hall (Men)') : undefined,
      assignedArea: staffAssignedArea || (staffRole === 'MAINTENANCE_STAFF' ? 'Electrical & Plumbing Section' : 'Central Office'),
      avatar: staffPhoto
    });

    setStaffSuccessMsg(
      language === 'am'
        ? `ሰራተኛ ${staffName} ተመዝግቧል! ጊዜያዊ መታወቂያ ወደ ${staffEmail.trim()} Gmail አድራሻ በመላክ ላይ...`
        : `Staff member ${staffName} created! Sending Temporary ID to ${staffEmail.trim()} Gmail inbox...`
    );

    const dispatchRes = await created.dispatchPromise;
    if (dispatchRes.success) {
      setStaffSuccessMsg(
        language === 'am'
          ? `ሰራተኛ ${staffName} ተመዝግቧል! ጊዜያዊ መታወቂያ ወደ ${staffEmail.trim()} Gmail ኢንቦክስ ተልኳል።`
          : `Staff ${staffName} added! Temporary ID sent strictly to ${staffEmail.trim()} Gmail inbox.`
      );
      setTimeout(() => {
        setShowAddStaffModal(false);
        setStaffName('');
        setStaffNameAm('');
        setStaffEmail('');
        setStaffPhone('');
        setStaffPassword('');
        setShowStaffPassword(false);
        setStaffPhoto('');
        setStaffPhotoError('');
        setStaffSuccessMsg('');
      }, 4000);
    } else {
      setStaffSuccessMsg('');
      setStaffPhotoError(dispatchRes.message);
    }
  };

  // Add Dormitory Block Submit
  const handleAddDormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDormNameEn.trim() || !newDormBlockNum.trim()) return;

    addDormitory({
      name: newDormNameEn.trim(),
      amharicName: newDormNameAm.trim() || newDormNameEn.trim(),
      blockNumber: newDormBlockNum.trim(),
      genderType: newDormGender,
      totalFloors: Number(newDormFloors) || 4,
      totalRooms: Number(newDormRooms) || 64,
      totalBeds: Number(newDormBeds) || 256,
      occupiedBeds: 0,
      managerId: 'manager-new',
      managerName: newDormProctor.trim() || (language === 'am' ? 'ኃላፊ ፕሮክተር' : 'Assigned Proctor'),
      image: newDormImage || '/assets/images/dormitory_blocks.jpg',
      isActive: true
    });

    showToast(language === 'am' ? `ዶርም ብሎክ ${newDormNameEn} ተመዝግቧል!` : `Dormitory Block ${newDormNameEn} registered successfully!`);
    setShowAddDormModal(false);
    setNewDormNameEn('');
    setNewDormNameAm('');
    setNewDormBlockNum('');
    setNewDormProctor('');
  };

  // Edit Staff Member Submit
  const handleEditStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;

    updateStaffUser(editingStaff.id, {
      name: editingStaff.name,
      amharicName: editingStaff.amharicName,
      email: editingStaff.email,
      phone: editingStaff.phone,
      ...(editStaffPassword.trim().length >= 6 ? { password: editStaffPassword.trim() } : {}),
      role: editingStaff.role,
      assignedDormName: editingStaff.assignedDormName,
      assignedArea: editingStaff.assignedArea,
      status: editingStaff.status
    });

    setEditingStaff(null);
    setEditStaffPassword('');
    showToast(language === 'am' ? 'የሰራተኛው መረጃ ተሻሽሏል!' : 'Staff details updated successfully!');
  };

  // Chart data: 4 colleges matching the reference mockup
  const collegeBarChartData = [
    { name: language === 'am' ? 'ኢንጂነሪንግ' : 'Engineering', count: 3, color: '#0284c7' },
    { name: language === 'am' ? 'ቢዝነስ' : 'Business', count: 2, color: '#06b6d4' },
    { name: language === 'am' ? 'ጤና ሳይንስ' : 'Health Sciences', count: 1, color: '#d946ef' },
    { name: language === 'am' ? 'ማህበራዊ ሳይንስ' : 'Social Sciences', count: 1, color: '#f59e0b' }
  ];

  // Navigation Lists definition for the Left Sidebar & Three Dashed Line (☰) Task List
  const adminTaskLists = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      amharicLabel: 'ዳሽቦርድ',
      icon: LayoutDashboard,
      hasChevron: true
    },
    {
      id: 'analytics',
      label: 'Analytics',
      amharicLabel: 'ስታቲስቲክስ',
      icon: BarChart3,
      hasChevron: true
    },
    {
      id: 'roster',
      label: 'Students',
      amharicLabel: 'ተማሪዎች',
      icon: Users,
      badge: `${totalOfficial}`,
      badgeColor: 'bg-blue-500/20 text-cyan-300 border border-blue-500/40',
      hasChevron: true
    },
    {
      id: 'dormitories',
      label: 'Dormitories',
      amharicLabel: 'ዶርሞች',
      icon: Bed,
      badge: `${dormitories.length} Blocks`,
      badgeColor: 'bg-amber-500/20 text-amber-300 border border-amber-500/40',
      hasChevron: true
    },
    {
      id: 'staff',
      label: 'Staff',
      amharicLabel: 'ሰራተኞች',
      icon: Building2,
      badge: `${allUsers.filter(u => u.role !== 'STUDENT').length}`,
      badgeColor: 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
    },
    {
      id: 'maintenance_audit',
      label: 'Maintenance Oversight',
      amharicLabel: 'የጥገና ኦዲትና ቁጥጥር',
      icon: Wrench,
      badge: `${complaints.length}`,
      badgeColor: 'bg-orange-500/20 text-orange-400 border border-orange-500/40',
      hasChevron: true
    },
    {
      id: 'academics',
      label: 'Colleges & Departments',
      amharicLabel: 'ኮሌጆችና ክፍሎች',
      icon: Landmark,
      badge: `${colleges.length}/${departments.length}`,
      badgeColor: 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
    },
    {
      id: 'audit',
      label: 'Audit Trail',
      amharicLabel: 'የእንቅስቃሴ መዝገብ',
      icon: Activity,
      badge: `${auditLogs.length}`,
      badgeColor: 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
    },
    {
      id: 'settings',
      label: 'System Settings',
      amharicLabel: 'የሲስተም ቅንብሮች',
      icon: Settings
    }
  ];

  return (
    <DashboardLayout
      activeTab={activeTab}
      onTabChange={(tab) => setActiveTab(tab as any)}
      taskLists={adminTaskLists}
      bannerImage="/assets/images/campus_administration.jpg?v=2"
    >
      <div className="space-y-6">

        {/* Toast Notification */}
        {toastMsg && (
          <div className="fixed top-20 right-6 z-50 px-4 py-3 bg-emerald-600 text-white text-xs sm:text-sm font-bold rounded-xl shadow-2xl flex items-center space-x-2 animate-in fade-in slide-in-from-top-4">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* ==================================================== */}
        {/* TAB 0: DASHBOARD OVERVIEW (PIXEL-PERFECT USER MOCKUP) */}
        {/* ==================================================== */}
        {activeTab === 'dashboard' && (
          <div className="space-y-5 animate-in fade-in">
            {/* 1. Super Admin Command Console Header Bar */}
            <div className="relative rounded-3xl overflow-hidden border-2 border-sky-300/90 dark:border-sky-500/40 p-5 sm:p-6 bg-gradient-to-r from-sky-50 via-white to-sky-100/80 dark:from-[#071129] dark:via-[#0D1E42] dark:to-[#071636] shadow-md dark:shadow-xl text-slate-900 dark:text-white transition-colors">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-sky-400 via-sky-500 to-blue-500" />
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center space-x-3.5">
                  <div className="p-3 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-lg shadow-sky-500/25">
                    <ShieldCheck className="w-8 h-8" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                        {language === 'am' ? 'የዋና አስተዳዳሪ ኮማንድ ኮንሶል' : 'Super Admin Command Console'}
                      </h2>
                      <span className="px-2 py-0.5 text-[10px] font-mono font-bold rounded bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300 border border-sky-300 dark:border-sky-500/40">
                        {language === 'am' ? 'ሙሉ ስልጣን' : 'FULL PRIVILEGES'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1">
                      {language === 'am'
                        ? 'ይፋዊ የተማሪዎች መዝገብ፣ የአካዳሚክ መዋቅር፣ የሰራተኞች ቁጥጥር፣ ዶርሞችና የንብረት አስተዳደር'
                        : 'Official Roster Management, Academic Structure, Staff Provisioning, Dormitories & Asset Governance'}
                    </p>
                  </div>
                </div>

                {/* 3 Action Buttons on Right (Light Blue Theme) */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    onClick={() => setShowUploadModal(true)}
                    className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white text-xs font-bold shadow-md shadow-sky-500/25 flex items-center space-x-2 transition-all hover:scale-105 active:scale-95 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>{language === 'am' ? 'የተማሪዎች ዝርዝር ጫን (Excel/CSV)' : 'Upload Student Roster (Excel/CSV)'}</span>
                  </button>

                  <button
                    onClick={() => setShowAddStudentModal(true)}
                    className="px-3.5 py-2.5 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-500 hover:from-sky-500 hover:to-cyan-400 text-white text-xs font-bold shadow-md shadow-sky-500/25 flex items-center space-x-2 transition-all hover:scale-105 active:scale-95 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>{language === 'am' ? 'አዲስ ተማሪ በእጅ መዝግብ' : 'Add Student Manually'}</span>
                  </button>

                  <button
                    onClick={() => setShowAddStaffModal(true)}
                    className="px-3.5 py-2.5 rounded-xl bg-sky-100 hover:bg-sky-200 dark:bg-sky-900/70 dark:hover:bg-sky-800 text-sky-900 dark:text-sky-100 border border-sky-300 dark:border-sky-500/40 text-xs font-bold shadow-sm flex items-center space-x-2 transition-all hover:scale-105 active:scale-95 cursor-pointer"
                  >
                    <UserPlus className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                    <span>{language === 'am' ? 'አዲስ ሰራተኛ መድብ' : 'Add Staff User'}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* 3. 4 Key KPI Metric Cards (Pure Light Blue Theme) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Card 1: Total Official Students */}
              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-sky-50 via-white to-sky-100/70 dark:from-[#0F3577] dark:to-[#0A2252] border-2 border-sky-200/90 dark:border-sky-500/40 relative overflow-hidden shadow-sm hover:shadow-md transition-all group">
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-400 via-sky-500 to-blue-500" />
                <Users className="absolute -right-3 -bottom-3 w-24 h-24 text-sky-900/5 dark:text-white/5 pointer-events-none group-hover:scale-110 transition-transform" />
                <div className="flex items-center space-x-3 mb-2">
                  <div className="p-2.5 rounded-xl bg-sky-100 dark:bg-white/10 text-sky-600 dark:text-sky-300 shadow-sm">
                    <Users className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    {language === 'am' ? 'ጠቅላላ ይፋዊ ተማሪዎች' : 'Total Official Students'}
                  </span>
                </div>
                <div className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">{totalOfficial}</div>
                <div className="mt-2.5 inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-500/30 text-[10px] font-bold font-mono">
                  <span>↑ {registeredCount} {language === 'am' ? 'የተመዘገቡና ንቁ' : 'Registered & Active'}</span>
                </div>
              </div>

              {/* Card 2: Flagged Discrepancies */}
              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-sky-50 via-white to-cyan-50/70 dark:from-[#0D2E6B] dark:to-[#081D46] border-2 border-sky-200/90 dark:border-sky-500/40 relative overflow-hidden shadow-sm hover:shadow-md transition-all group">
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-cyan-400 via-sky-500 to-blue-500" />
                <AlertTriangle className="absolute -right-3 -bottom-3 w-24 h-24 text-sky-900/5 dark:text-white/5 pointer-events-none group-hover:scale-110 transition-transform" />
                <div className="flex items-center space-x-3 mb-2">
                  <div className="p-2.5 rounded-xl bg-sky-100 dark:bg-sky-500/20 text-sky-600 dark:text-sky-300 shadow-sm">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    {language === 'am' ? 'የተጠቆሙ ግድፈቶች' : 'Flagged Discrepancies'}
                  </span>
                </div>
                <div className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">{flaggedCount}</div>
                <div className="mt-2.5 inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-500/30 text-[10px] font-bold">
                  <span>{language === 'am' ? 'የአስተዳዳሪ ማረጋገጫ ይሻል' : 'Requires admin review'}</span>
                </div>
              </div>

              {/* Card 3: Campus Bed Occupancy */}
              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-cyan-50/90 via-white to-sky-100/60 dark:from-[#10245E] dark:to-[#08153A] border-2 border-sky-200/90 dark:border-sky-500/40 relative overflow-hidden shadow-sm hover:shadow-md transition-all group">
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-400 via-cyan-400 to-blue-500" />
                <Bed className="absolute -right-3 -bottom-3 w-24 h-24 text-sky-900/5 dark:text-white/5 pointer-events-none group-hover:scale-110 transition-transform" />
                <div className="flex items-center space-x-3 mb-2">
                  <div className="p-2.5 rounded-xl bg-sky-100 dark:bg-sky-500/20 text-sky-600 dark:text-sky-300 shadow-sm">
                    <Bed className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    {language === 'am' ? 'የዶርም አልጋዎች የመያዝ ምጣኔ' : 'Campus Bed Occupancy'}
                  </span>
                </div>
                <div className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">
                  {totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 75}%
                </div>
                {/* Progress Bar */}
                <div className="mt-2.5 w-full bg-sky-100 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                  <div
                    className="bg-gradient-to-r from-sky-400 to-blue-600 h-full rounded-full transition-all duration-500 shadow-[0_0_8px_rgba(56,189,248,0.6)]"
                    style={{ width: `${totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 75}%` }}
                  />
                </div>
                <div className="mt-1.5 text-[10px] text-slate-600 dark:text-slate-300 font-mono font-bold text-right">
                  {occupiedBeds || 378} / {totalBeds || 492} {language === 'am' ? 'አልጋዎች ተይዘዋል' : 'beds filled'}
                </div>
              </div>

              {/* Card 4: Registered Properties */}
              <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-sky-50 via-white to-blue-50/70 dark:from-[#0C2B63] dark:to-[#081A3E] border-2 border-sky-200/90 dark:border-sky-500/40 relative overflow-hidden shadow-sm hover:shadow-md transition-all group">
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-sky-500 to-cyan-400" />
                <Database className="absolute -right-3 -bottom-3 w-24 h-24 text-sky-900/5 dark:text-white/5 pointer-events-none group-hover:scale-110 transition-transform" />
                <div className="flex items-center space-x-3 mb-2">
                  <div className="p-2.5 rounded-xl bg-sky-100 dark:bg-sky-500/20 text-sky-600 dark:text-sky-300 shadow-sm">
                    <Database className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                    {language === 'am' ? 'የተመዘገቡ ንብረቶች' : 'Registered Properties'}
                  </span>
                </div>
                <div className="text-3xl font-black text-slate-900 dark:text-white tracking-tight">{properties.length}</div>
                <div className="mt-2.5 inline-flex items-center space-x-1 px-2.5 py-0.5 rounded-full bg-sky-100 dark:bg-sky-500/20 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-500/30 text-[10px] font-bold">
                  <span>✔ {properties.filter(p => p.condition === 'EXCELLENT' || p.condition === 'GOOD').length || 5} {language === 'am' ? 'በጥሩ ይዞታ ላይ' : 'in prime condition'}</span>
                </div>
              </div>
            </div>

            {/* 4. 2 Visual Analytics Cards (Matching mockup) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Chart 1: Official Student Distribution by College */}
              <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-blue-500/30 shadow-sm dark:shadow-xl transition-colors relative overflow-hidden">
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-400" />
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center space-x-2">
                    <BarChart3 className="w-4 h-4 text-blue-600 dark:text-cyan-400" />
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {language === 'am' ? 'የተማሪዎች ስርጭት በኮሌጆች' : 'Official Student Distribution by College'}
                    </h3>
                  </div>
                  <select
                    value={distributionSemester}
                    onChange={(e) => setDistributionSemester(e.target.value)}
                    className="px-2.5 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-blue-500/40 rounded-lg text-xs text-slate-800 dark:text-cyan-300 focus:outline-none"
                  >
                    <option value="This Semester">{language === 'am' ? 'ይህ ሴሚስተር' : 'This Semester'} ▾</option>
                    <option value="Semester 1">{language === 'am' ? 'ሴሚስተር 1' : 'Semester 1'}</option>
                    <option value="Semester 2">{language === 'am' ? 'ሴሚስተር 2' : 'Semester 2'}</option>
                  </select>
                </div>

                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={collegeBarChartData} margin={{ top: 20, right: 20, left: -20, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#1e293b' : '#f1f5f9'} />
                      <XAxis dataKey="name" stroke={theme === 'dark' ? '#64748b' : '#94a3b8'} fontSize={11} interval={0} />
                      <YAxis stroke={theme === 'dark' ? '#64748b' : '#94a3b8'} fontSize={11} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{ backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff', borderColor: theme === 'dark' ? '#0284c7' : '#e2e8f0', borderRadius: '12px', color: theme === 'dark' ? '#fff' : '#0f172a', fontSize: '12px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}
                      />
                      <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                        {collegeBarChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Chart 2: Dormitory Bed Capacity & Availability */}
              <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900/90 border border-sky-200 dark:border-sky-500/30 shadow-sm dark:shadow-xl relative overflow-hidden transition-colors">
                <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-400 via-sky-500 to-blue-500" />
                <Building2 className="absolute -right-4 -bottom-4 w-40 h-40 text-slate-900/5 dark:text-white/5 pointer-events-none" />
                <div className="flex items-center space-x-2 mb-4">
                  <Layers className="w-4 h-4 text-blue-500 dark:text-blue-400" />
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {language === 'am' ? 'የዶርም አልጋዎች ምጣኔና ዝግጁነት' : 'Dormitory Bed Capacity & Availability'}
                  </h3>
                </div>

                <div className="h-64 flex flex-col sm:flex-row items-center justify-around">
                  {/* Donut Chart with Center Percentage */}
                  <div className="relative w-44 h-44 flex items-center justify-center shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={[
                            { name: 'Occupied', value: occupiedBeds || 378, color: '#0284c7' },
                            { name: 'Available', value: availableBeds || 114, color: '#10b981' }
                          ]}
                          cx="50%"
                          cy="50%"
                          innerRadius={55}
                          outerRadius={75}
                          startAngle={90}
                          endAngle={-270}
                          paddingAngle={3}
                          dataKey="value"
                        >
                          <Cell fill="#0284c7" />
                          <Cell fill="#10b981" />
                        </Pie>
                        <Tooltip
                          contentStyle={{ backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff', borderColor: theme === 'dark' ? '#0284c7' : '#e2e8f0', borderRadius: '8px', color: theme === 'dark' ? '#fff' : '#0f172a', fontSize: '12px' }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    {/* Center Text */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                      <span className="text-2xl font-black text-slate-900 dark:text-white">
                        {totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 75}%
                      </span>
                      <span className="text-[10px] font-semibold text-blue-600 dark:text-cyan-300">
                        {language === 'am' ? 'የተያዘ' : 'Occupied'}
                      </span>
                    </div>
                  </div>

                  {/* Legend on Right */}
                  <div className="space-y-3 shrink-0">
                    <div className="flex items-center space-x-3 text-xs">
                      <span className="w-3 h-3 rounded-full bg-[#0284c7]" />
                      <span className="text-slate-600 dark:text-slate-300 w-20">{language === 'am' ? 'የተያዘ' : 'Occupied'}</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">{occupiedBeds || 378}</span>
                    </div>

                    <div className="flex items-center space-x-3 text-xs">
                      <span className="w-3 h-3 rounded-full bg-[#10b981]" />
                      <span className="text-slate-600 dark:text-slate-300 w-20">{language === 'am' ? 'ዝግጁ' : 'Available'}</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">{availableBeds || 114}</span>
                    </div>

                    <div className="flex items-center space-x-3 text-xs pt-2 border-t border-slate-200 dark:border-slate-800">
                      <span className="w-3 h-3 rounded-full bg-[#64748b]" />
                      <span className="text-slate-600 dark:text-slate-300 w-20">{language === 'am' ? 'ጠቅላላ' : 'Total Beds'}</span>
                      <span className="font-mono font-bold text-slate-900 dark:text-white">{totalBeds || 492}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================================================== */}
        {/* TAB: DORMITORIES (BLOCKS & ACCOMMODATION OVERVIEW)   */}
        {/* ==================================================== */}
        {activeTab === 'dormitories' && (
          <div className="space-y-5 animate-in fade-in">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-blue-50/70 via-white to-sky-50/50 dark:from-slate-900 dark:to-slate-900/90 border-2 border-blue-200/80 dark:border-blue-500/30 shadow-sm gap-3 transition-colors relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-400" />
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400">
                  <Bed className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    {language === 'am' ? 'የዩኒቨርሲቲ የመኖሪያ ዶርሞች አስተዳደር' : 'University Dormitories & Residential Blocks'}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {language === 'am' ? 'የህንፃዎች መያዝ ምጣኔ፣ የወለሎችና የአልጋዎች ቁጥጥር' : 'Building occupancy rates, room allocations & proctor assignments'}
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <span className="px-3 py-1 rounded-xl bg-blue-100 dark:bg-blue-500/20 text-blue-700 dark:text-cyan-300 border border-blue-200 dark:border-blue-500/40 text-xs font-mono font-bold">
                  {dormitories.length} {language === 'am' ? 'ብሎኮች' : 'Residential Blocks'}
                </span>
                <button
                  type="button"
                  onClick={() => setShowAddDormModal(true)}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-orange-500 hover:from-amber-500 hover:to-orange-400 text-white text-xs font-bold shadow-md flex items-center space-x-1.5 transition cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{language === 'am' ? '+ አዲስ ብሎክ ጨምር' : '+ Add Dormitory Block'}</span>
                </button>
              </div>
            </div>

            {/* Dormitory Block Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {dormitories.map((dorm) => {
                const percent = Math.round((dorm.occupiedBeds / (dorm.totalBeds || 1)) * 100);
                return (
                  <div key={dorm.id} className="rounded-2xl bg-white dark:bg-slate-900/90 border-2 border-slate-200/90 dark:border-blue-500/40 hover:border-blue-400 dark:hover:border-cyan-400 overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col justify-between group">
                    <div className="relative h-40">
                      <img
                        src={dorm.image || '/assets/images/dormitory_blocks.jpg'}
                        alt={dorm.name}
                        className="w-full h-full object-cover brightness-105 contrast-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/20 via-30% to-transparent to-60%" />
                      <span className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-blue-900/90 text-cyan-300 text-[10px] font-mono font-bold border border-cyan-400/40">
                        {dorm.blockNumber}
                      </span>
                      <div className="absolute bottom-2 left-3 right-3">
                        <h4 className="text-sm font-black text-white truncate">
                          {language === 'am' ? dorm.amharicName : dorm.name}
                        </h4>
                        <span className="text-[10px] font-semibold text-cyan-300">
                          {dorm.genderType} • {dorm.totalFloors} {language === 'am' ? 'ወለሎች' : 'Floors'}
                        </span>
                      </div>
                    </div>

                    <div className="p-4 space-y-3">
                      <div>
                        <div className="flex justify-between text-xs text-slate-700 dark:text-slate-300 mb-1 font-medium">
                          <span>{language === 'am' ? 'የመያዝ ምጣኔ' : 'Occupancy Rate'}</span>
                          <span className="font-bold text-slate-900 dark:text-white">{percent}%</span>
                        </div>
                        <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-cyan-500 dark:bg-cyan-400 h-full rounded-full transition-all duration-500"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[10px] text-slate-500 dark:text-slate-400 mt-1 font-mono">
                          <span>{dorm.occupiedBeds} {language === 'am' ? 'የተያዘ' : 'occupied'}</span>
                          <span>{dorm.totalBeds - dorm.occupiedBeds} {language === 'am' ? 'ክፍት' : 'available'}</span>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs flex items-center justify-between text-slate-700 dark:text-slate-300">
                        <div>
                          <span className="text-[11px] text-slate-500 dark:text-slate-400">{language === 'am' ? 'ኃላፊ ፕሮክተር:' : 'Proctor:'} </span>
                          <span className="font-bold text-slate-900 dark:text-white truncate max-w-[130px] inline-block align-bottom">{dorm.managerName}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (window.confirm(language === 'am' ? `ብሎክ ${dorm.name} እንዲሰረዝ እርግጠኛ ነዎት?` : `Are you sure you want to delete ${dorm.name}?`)) {
                              deleteDormitory(dorm.id);
                              showToast(language === 'am' ? `${dorm.name} በተሳካ ሁኔታ ተሰርዟል` : `${dorm.name} deleted successfully`);
                            }
                          }}
                          className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 hover:text-red-700 transition cursor-pointer"
                          title={language === 'am' ? 'ብሎክ ሰርዝ' : 'Delete Block'}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

      {/* ==================================================== */}
      {/* TAB 1: ANALYTICS & HIGH LEVEL METRICS */}
      {/* ==================================================== */}
      {activeTab === 'analytics' && (
        <div className="space-y-6 animate-in fade-in">
          {/* Key Metric Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-sky-50 via-white to-sky-100/60 dark:from-[#0F3577] dark:to-[#0A2252] border-2 border-sky-200/90 dark:border-sky-500/40 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-400 to-blue-500" />
              <div className="text-xs text-slate-700 dark:text-slate-200 font-bold flex items-center justify-between">
                <span>{t('admin.totalOfficial')}</span>
                <Users className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              </div>
              <div className="text-3xl font-black text-slate-900 dark:text-white mt-2">{totalOfficial}</div>
              <div className="text-[11px] text-sky-700 dark:text-sky-300 mt-1 font-bold">
                {registeredCount} {t('admin.registeredActive')}
              </div>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-sky-50 via-white to-cyan-50/60 dark:from-[#0D2E6B] dark:to-[#081D46] border-2 border-sky-200/90 dark:border-sky-500/40 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-cyan-400 to-sky-500" />
              <div className="text-xs text-slate-700 dark:text-slate-200 font-bold flex items-center justify-between">
                <span>{t('admin.flaggedDiscrepancies')}</span>
                <AlertTriangle className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              </div>
              <div className="text-3xl font-black text-sky-700 dark:text-sky-300 mt-2">{flaggedCount}</div>
              <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 font-medium">
                {t('admin.reviewNeeded')}
              </div>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-cyan-50/90 via-white to-sky-100/60 dark:from-[#10245E] dark:to-[#08153A] border-2 border-sky-200/90 dark:border-sky-500/40 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-400 to-blue-600" />
              <div className="text-xs text-slate-700 dark:text-slate-200 font-bold flex items-center justify-between">
                <span>{t('admin.bedOccupancy')}</span>
                <Building className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              </div>
              <div className="text-3xl font-black text-slate-900 dark:text-white mt-2">
                {Math.round((occupiedBeds / (totalBeds || 1)) * 100)}%
              </div>
              <div className="text-[11px] text-slate-600 dark:text-slate-300 mt-1 font-mono font-bold">
                {occupiedBeds} / {totalBeds} {language === 'am' ? 'አልጋዎች' : 'beds'}
              </div>
            </div>

            <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-sky-50 via-white to-blue-50/60 dark:from-[#0C2B63] dark:to-[#081A3E] border-2 border-sky-200/90 dark:border-sky-500/40 shadow-sm relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 to-cyan-400" />
              <div className="text-xs text-slate-700 dark:text-slate-200 font-bold flex items-center justify-between">
                <span>{t('admin.registeredProperties')}</span>
                <Database className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              </div>
              <div className="text-3xl font-black text-slate-900 dark:text-white mt-2">{properties.length}</div>
              <div className="text-[11px] text-sky-700 dark:text-sky-300 mt-1 font-bold">
                {properties.filter(p => p.condition === 'EXCELLENT' || p.condition === 'GOOD').length} {t('admin.primeCondition')}
              </div>
            </div>
          </div>

          {/* Visual Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900/90 border-2 border-sky-200/90 dark:border-sky-500/30 shadow-md relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-400 via-sky-500 to-blue-500" />
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                  <BookOpen className="w-4 h-4 text-cyan-500" />
                  <span>{language === 'am' ? 'የተማሪዎች ስርጭት በኮሌጆች' : 'Official Student Distribution by College'}</span>
                </h3>
              </div>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={studentsByCollegeData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                    <YAxis stroke="#64748b" fontSize={11} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                    />
                    <Bar dataKey="count" fill="#06b6d4" radius={[4, 4, 0, 0]} name={language === 'am' ? 'የተማሪ ብዛት' : 'Students'} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900/90 border-2 border-sky-200/90 dark:border-sky-500/30 shadow-md relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-500 via-sky-500 to-cyan-400" />
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                  <Layers className="w-4 h-4 text-blue-500" />
                  <span>{language === 'am' ? 'የዶርም አልጋዎች ምጣኔ' : 'Dormitory Bed Capacity & Availability'}</span>
                </h3>
              </div>
              <div className="h-64 flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={bedData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={85}
                      paddingAngle={5}
                      dataKey="value"
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    >
                      {bedData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', color: '#fff' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* TAB 2: OFFICIAL STUDENT ROSTER WITH CLASSIFICATION   */}
      {/* ==================================================== */}
      {activeTab === 'roster' && (() => {
        const renderRosterTable = (studentsList: OfficialStudentRecord[]) => (
          <div className="overflow-x-auto rounded-2xl border-2 border-sky-200/80 dark:border-sky-500/30 bg-white dark:bg-slate-900/90 shadow-md relative">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-400 via-sky-500 to-blue-500" />
            <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
              <thead className="bg-gradient-to-r from-sky-50 via-sky-100/50 to-sky-50 dark:from-slate-950/90 dark:to-slate-900 text-sky-900 dark:text-sky-300 uppercase font-mono text-[10px] tracking-wider border-b border-sky-200 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">{t('table.studentId')}</th>
                  <th className="py-3 px-4">{t('table.fullName')}</th>
                  <th className="py-3 px-4">{t('table.collegeDept')}</th>
                  <th className="py-3 px-4">{t('table.batchSem')}</th>
                  <th className="py-3 px-4">{t('table.status')}</th>
                  <th className="py-3 px-4">{t('table.account')}</th>
                  <th className="py-3 px-4 text-right">{t('table.actions')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {studentsList.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      {language === 'am' ? 'ምንም የተማሪ መረጃ አልተገኘም::' : 'No student records matched the selected classifications.'}
                    </td>
                  </tr>
                ) : (
                  studentsList.map((stu) => (
                    <tr key={stu.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition">
                      <td className="py-3 px-4 font-mono font-bold text-sky-700 dark:text-sky-300">
                        <div>{stu.studentId}</div>
                        {stu.entranceId && (
                          <div className="text-[10px] text-slate-500 dark:text-slate-400">
                            ENT: {stu.entranceId}
                          </div>
                        )}
                        {stu.nationalIdFan && (
                          <div className="text-[10px] text-sky-600 dark:text-sky-400">
                            FAN: {stu.nationalIdFan}
                          </div>
                        )}
                        <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800 text-[9px] font-bold">
                          {stu.studentCategory || 'SENIOR'}
                        </span>
                        {stu.studentId !== 'PENDING-ID' && (
                          <span
                            className={`inline-block mt-0.5 ml-1 px-1.5 py-0.5 rounded text-[9px] font-bold border ${
                              isStudentIdMatchingBatch(stu.studentId, stu.batch)
                                ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800'
                                : 'bg-red-50 dark:bg-red-950/60 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800'
                            }`}
                          >
                            {isStudentIdMatchingBatch(stu.studentId, stu.batch) ? 'Batch ID OK' : 'Batch Mismatch'}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center space-x-2.5">
                          <img
                            src={stu.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                            alt={stu.fullName}
                            className="w-8 h-8 rounded-xl object-cover border border-sky-400 shadow-sm shrink-0"
                          />
                          <div>
                            <div className="font-bold text-slate-900 dark:text-white">
                              {getStudentDisplayName(stu)}
                            </div>
                            {language === 'am' && stu.fullName !== stu.amharicName && (
                              <div className="text-[10px] text-slate-400 font-sans">{stu.fullName}</div>
                            )}
                            {language === 'en' && stu.amharicName && (
                              <div className="text-[10px] text-slate-400 font-sans">{stu.amharicName}</div>
                            )}
                            <div className="text-[10px] text-slate-500">
                              {stu.gender}{stu.phone ? ` • ${stu.phone}` : ''}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800 dark:text-slate-200">
                          {getDeptDisplayName(stu.departmentName)}
                        </div>
                        <div className="text-[10px] text-slate-500">
                          {getCollegeDisplayName(stu.collegeName)}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div>{stu.batch}</div>
                        <div className="text-[10px] text-slate-500">{stu.semester}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${stu.status === 'VERIFIED'
                            ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-500/40'
                            : stu.status === 'FLAGGED'
                              ? 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-400 border border-amber-300 dark:border-amber-500/40'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                          }`}>
                          {t(`status.${stu.status}`)}
                        </span>
                        {stu.notes && stu.status === 'FLAGGED' && (
                          <div className="text-[9px] text-amber-600 dark:text-amber-400/80 mt-0.5">{stu.notes}</div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {stu.isRegistered ? (
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center space-x-1">
                            <CheckCircle className="w-3.5 h-3.5" />
                            <span>{t('table.activePortal')}</span>
                          </span>
                        ) : (
                          <span className="text-slate-400">{t('table.notRegistered')}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center space-x-1">
                          <button
                            onClick={() => setEditingStudent({ ...stu })}
                            className="p-1.5 text-slate-500 hover:text-sky-600 hover:bg-sky-50 dark:hover:bg-sky-950/30 rounded transition cursor-pointer"
                            title={t('btn.edit')}
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>

                          {stu.status === 'FLAGGED' && (
                            <button
                              onClick={() => {
                                updateOfficialStudentStatus(stu.id, 'VERIFIED');
                                showToast(language === 'am' ? 'የተማሪው መረጃ ጸድቋል!' : 'Student verified successfully!');
                              }}
                              className="px-2 py-1 bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/30 rounded text-[10px] hover:bg-emerald-200 transition cursor-pointer"
                              title="Approve Flagged Record"
                            >
                              {t('btn.approve')}
                            </button>
                          )}

                          <button
                            onClick={() => {
                              if (window.confirm(language === 'am' ? 'ይህ የተማሪ መዝገብ ይሰረዝ?' : `Delete official record for ${stu.fullName}?`)) {
                                deleteOfficialStudent(stu.id);
                                showToast(language === 'am' ? 'ተማሪው ተሰርዟል!' : 'Student record deleted!');
                              }
                            }}
                            className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded transition cursor-pointer"
                            title={t('btn.delete')}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        );

        const hasActiveFilter =
          searchQuery ||
          filterCollege !== 'ALL' ||
          filterDept !== 'ALL' ||
          filterBatch !== 'ALL' ||
          filterCategory !== 'ALL' ||
          filterGender !== 'ALL' ||
          filterSemester !== 'ALL' ||
          filterStatus !== 'ALL' ||
          filterAccount !== 'ALL';

        return (
        <div className="space-y-4 animate-in fade-in">
          {/* Top Multi-Classification Control Panel */}
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-sky-50 via-white to-sky-100/60 dark:from-slate-900 dark:to-slate-900/90 border-2 border-sky-200/80 dark:border-sky-500/30 space-y-3 shadow-sm">
            {/* Row 1: Search, Grouping Mode, & Actions */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="flex flex-1 flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setRosterPage(1);
                    }}
                    placeholder={language === 'am' ? 'በስም፣ ID፣ Entrance ID ወይም FAN ፈልግ...' : 'Search by Name, ID, Entrance ID, FAN, Phone...'}
                    className="w-full pl-9 pr-3 py-2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-sky-500"
                  />
                </div>

                {/* Organize / Group By View Mode */}
                <div className="flex items-center space-x-1.5 bg-white dark:bg-slate-800 border border-sky-200 dark:border-sky-500/30 rounded-lg px-2.5 py-1.5">
                  <Filter className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                  <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                    {language === 'am' ? 'አደራደር፡' : 'Classify / Group:'}
                  </span>
                  <select
                    value={rosterGroupBy}
                    onChange={(e) => setRosterGroupBy(e.target.value as any)}
                    className="bg-transparent text-xs font-bold text-sky-800 dark:text-sky-300 focus:outline-none cursor-pointer"
                  >
                    <option value="NONE">{language === 'am' ? 'ዝርዝር ሰንጠረዥ (Paginated)' : 'Flat Table (Paginated)'}</option>
                    <option value="COLLEGE">{language === 'am' ? 'በኮሌጅ (By College)' : 'Group by College'}</option>
                    <option value="DEPARTMENT">{language === 'am' ? 'በዲፓርትመንት (By Dept)' : 'Group by Department'}</option>
                    <option value="BATCH">{language === 'am' ? 'በባች (By Batch)' : 'Group by Batch'}</option>
                    <option value="CATEGORY">{language === 'am' ? 'በተማሪ አይነት (Category)' : 'Group by Category'}</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1.5 rounded-lg bg-sky-100 dark:bg-sky-950 text-sky-900 dark:text-sky-200 border border-sky-200 dark:border-sky-700 text-xs font-mono font-bold">
                  {language === 'am'
                    ? `${filteredStudents.length} / ${officialStudents.length} ተማሪዎች`
                    : `Showing ${filteredStudents.length} of ${officialStudents.length} Students`}
                </span>
                <button
                  onClick={() => {
                    const updated = alignAllStudentIdsToBatch();
                    showToast(
                      language === 'am'
                        ? `የሁሉም ተማሪዎች መታወቂያ (WCU/batch/****) ከባቻቸው ጋር ተስተካክሏል (${updated} ተስተካክሏል)!`
                        : `All student IDs verified & aligned to WCU/<batch>/**** (${updated} record(s) fixed).`
                    );
                  }}
                  className="px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg flex items-center space-x-1.5 transition shadow-sm cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>{language === 'am' ? 'መታወቂያዎችን ከባች ጋር አስተካክል' : 'Align IDs to Batch'}</span>
                </button>
                <button
                  onClick={() => setShowAddStudentModal(true)}
                  className="px-3 py-2 bg-sky-700 hover:bg-sky-600 text-white text-xs font-bold rounded-lg flex items-center space-x-1.5 transition shadow-sm cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{language === 'am' ? 'በእጅ ጨምር' : 'Add Manually'}</span>
                </button>
                <button
                  onClick={() => setShowUploadModal(true)}
                  className="px-3 py-2 bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold rounded-lg flex items-center space-x-1.5 transition shadow-sm cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>{language === 'am' ? 'በExcel ፋይል ጫን' : 'Upload Excel / CSV'}</span>
                </button>
                <button
                  onClick={exportToCSV}
                  className="px-3 py-2 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 text-xs font-semibold rounded-lg flex items-center space-x-1.5 transition shadow-sm cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  <span>{t('btn.export')}</span>
                </button>
              </div>
            </div>

            {/* Row 2: Multi-Dimensional Classification Filters */}
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 pt-1">
              <select
                value={filterCollege}
                onChange={(e) => {
                  setFilterCollege(e.target.value);
                  setFilterDept('ALL');
                  setRosterPage(1);
                }}
                className="px-2.5 py-2 bg-white dark:bg-slate-800 border border-sky-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
              >
                <option value="ALL">{t('table.allColleges')}</option>
                {rosterCollegeOptions.map(cName => (
                  <option key={cName} value={cName}>{getCollegeDisplayName(cName)}</option>
                ))}
              </select>

              <select
                value={filterDept}
                onChange={(e) => {
                  setFilterDept(e.target.value);
                  setRosterPage(1);
                }}
                className="px-2.5 py-2 bg-white dark:bg-slate-800 border border-sky-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
              >
                <option value="ALL">{language === 'am' ? 'ሁሉም ዲፓርትመንቶች' : 'All Departments'}</option>
                {rosterDepartmentOptions.map(dName => (
                  <option key={dName} value={dName}>{getDeptDisplayName(dName)}</option>
                ))}
              </select>

              <select
                value={filterBatch}
                onChange={(e) => {
                  setFilterBatch(e.target.value);
                  setRosterPage(1);
                }}
                className="px-2.5 py-2 bg-white dark:bg-slate-800 border border-sky-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
              >
                <option value="ALL">{language === 'am' ? 'ሁሉም ባቾች' : 'All Batches'}</option>
                {rosterBatchOptions.map(b => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>

              <select
                value={filterCategory}
                onChange={(e) => {
                  setFilterCategory(e.target.value as any);
                  setRosterPage(1);
                }}
                className="px-2.5 py-2 bg-white dark:bg-slate-800 border border-sky-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
              >
                <option value="ALL">{language === 'am' ? 'ሁሉም ምድቦች' : 'All Categories'}</option>
                <option value="SENIOR">Senior</option>
                <option value="FRESHMAN">Freshman</option>
                <option value="REMEDIAL">Remedial</option>
              </select>

              <select
                value={filterGender}
                onChange={(e) => {
                  setFilterGender(e.target.value as any);
                  setRosterPage(1);
                }}
                className="px-2.5 py-2 bg-white dark:bg-slate-800 border border-sky-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
              >
                <option value="ALL">{language === 'am' ? 'ሁሉም ፆታ' : 'All Genders'}</option>
                <option value="MALE">{language === 'am' ? 'ወንድ (Male)' : 'Male'}</option>
                <option value="FEMALE">{language === 'am' ? 'ሴት (Female)' : 'Female'}</option>
              </select>

              <select
                value={filterSemester}
                onChange={(e) => {
                  setFilterSemester(e.target.value);
                  setRosterPage(1);
                }}
                className="px-2.5 py-2 bg-white dark:bg-slate-800 border border-sky-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
              >
                <option value="ALL">{language === 'am' ? 'ሁሉም ሴሚስተር' : 'All Semesters'}</option>
                {rosterSemesterOptions.map(sem => (
                  <option key={sem} value={sem}>{sem}</option>
                ))}
              </select>

              <div className="flex items-center space-x-1">
                <select
                  value={filterAccount}
                  onChange={(e) => {
                    setFilterAccount(e.target.value as any);
                    setRosterPage(1);
                  }}
                  className="flex-1 px-2.5 py-2 bg-white dark:bg-slate-800 border border-sky-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-white focus:outline-none focus:border-sky-500"
                >
                  <option value="ALL">{t('table.allStatuses')} ({filterStatus === 'ALL' ? 'All' : filterStatus})</option>
                  <option value="REGISTERED">{language === 'am' ? 'የተመዘገበ አካውንት' : 'Portal Active'}</option>
                  <option value="UNREGISTERED">{language === 'am' ? 'ያልተመዘገበ' : 'Not Registered'}</option>
                </select>
              </div>
            </div>

            {/* Row 3: Quick Status & Classification Chips + Clear Button */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px]">
              <div className="flex flex-wrap items-center gap-1.5">
                {(['ALL', 'VERIFIED', 'FLAGGED', 'PENDING'] as const).map(st => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => {
                      setFilterStatus(st);
                      setRosterPage(1);
                    }}
                    className={`px-2.5 py-1 rounded-full font-bold border transition cursor-pointer ${
                      filterStatus === st
                        ? 'bg-sky-600 text-white border-sky-600'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-sky-200 dark:border-slate-700 hover:border-sky-400'
                    }`}
                  >
                    {st === 'ALL' ? (language === 'am' ? 'ሁሉም ሁኔታ' : 'All Statuses') : t(`status.${st}`)}
                  </button>
                ))}
              </div>

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={resetRosterFilters}
                  className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 dark:bg-red-950/50 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800 font-bold cursor-pointer"
                >
                  {language === 'am' ? 'ማጣሪያዎችን አጽዳ' : 'Clear All Filters'}
                </button>
              )}
            </div>
          </div>

          {/* Render Grouped Classification View OR Paginated Flat Table */}
          {rosterGroupBy !== 'NONE' ? (
            <div className="space-y-4">
              {groupedStudentsEntries.length === 0 ? (
                <div className="p-8 rounded-2xl border-2 border-sky-200 dark:border-sky-500/30 bg-white dark:bg-slate-900 text-center text-xs text-slate-400">
                  {language === 'am' ? 'ምንም የተማሪ መረጃ አልተገኘም::' : 'No student records matched the selected classifications.'}
                </div>
              ) : (
                groupedStudentsEntries.map(([groupName, groupStudents]) => {
                  const isCollapsed = Boolean(collapsedGroups[groupName]);
                  const maleCount = groupStudents.filter(g => g.gender === 'MALE').length;
                  const femaleCount = groupStudents.filter(g => g.gender === 'FEMALE').length;
                  const activeCount = groupStudents.filter(g => g.isRegistered).length;
                  return (
                    <div key={groupName} className="rounded-2xl border-2 border-sky-200/90 dark:border-sky-500/30 bg-white dark:bg-slate-900/90 overflow-hidden shadow-sm">
                      <button
                        type="button"
                        onClick={() => setCollapsedGroups(prev => ({ ...prev, [groupName]: !isCollapsed }))}
                        className="w-full px-4 py-3 bg-gradient-to-r from-sky-50 via-white to-sky-100/70 dark:from-slate-950 dark:to-slate-900 flex flex-wrap items-center justify-between gap-2 text-left cursor-pointer border-b border-sky-200/80 dark:border-slate-800"
                      >
                        <div className="flex items-center space-x-2.5">
                          <span className="px-2.5 py-0.5 rounded-lg bg-sky-600 text-white text-[10px] font-mono font-bold">
                            {rosterGroupBy}
                          </span>
                          <span className="text-sm font-black text-slate-900 dark:text-white">{groupName}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono font-bold">
                          <span className="px-2 py-0.5 rounded-full bg-sky-100 dark:bg-sky-900/60 text-sky-800 dark:text-sky-300">
                            {groupStudents.length} Students
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                            M: {maleCount} / F: {femaleCount}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                            Portal: {activeCount}/{groupStudents.length}
                          </span>
                          <span className="text-sky-600 dark:text-sky-400">
                            {isCollapsed ? '▼ Expand' : '▲ Collapse'}
                          </span>
                        </div>
                      </button>
                      {!isCollapsed && renderRosterTable(groupStudents)}
                    </div>
                  );
                })
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {renderRosterTable(paginatedStudents)}

              {/* Pagination Controls for Large Student Lists */}
              <div className="p-3 rounded-xl bg-white dark:bg-slate-900/90 border border-sky-200 dark:border-sky-500/30 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center space-x-2 text-slate-600 dark:text-slate-300">
                  <span>{language === 'am' ? 'በገጽ የሚታዩ፡' : 'Rows per page:'}</span>
                  <select
                    value={rosterPageSize}
                    onChange={(e) => {
                      setRosterPageSize(Number(e.target.value));
                      setRosterPage(1);
                    }}
                    className="px-2 py-1 bg-sky-50 dark:bg-slate-800 border border-sky-200 dark:border-slate-700 rounded font-bold text-slate-900 dark:text-white"
                  >
                    {[10, 25, 50, 100].map(sz => (
                      <option key={sz} value={sz}>{sz}</option>
                    ))}
                  </select>
                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                    Page {safeRosterPage} of {totalRosterPages}
                  </span>
                </div>

                <div className="flex items-center space-x-1.5">
                  <button
                    type="button"
                    disabled={safeRosterPage <= 1}
                    onClick={() => setRosterPage(p => Math.max(1, p - 1))}
                    className="px-2.5 py-1.5 rounded-lg border border-sky-200 dark:border-slate-700 bg-sky-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-40 flex items-center space-x-1 font-semibold cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>{language === 'am' ? 'ቀዳሚ' : 'Prev'}</span>
                  </button>
                  <button
                    type="button"
                    disabled={safeRosterPage >= totalRosterPages}
                    onClick={() => setRosterPage(p => Math.min(totalRosterPages, p + 1))}
                    className="px-2.5 py-1.5 rounded-lg border border-sky-200 dark:border-slate-700 bg-sky-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-40 flex items-center space-x-1 font-semibold cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span>{language === 'am' ? 'ቀጣይ' : 'Next'}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
        );
      })()}

      {/* ==================================================== */}
      {/* TAB 3: ACADEMIC STRUCTURE — EDITABLE COLLEGES & DEPTS */}
      {/* ==================================================== */}
      {activeTab === 'academics' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-in fade-in">

          {/* Colleges Panel */}
          <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-blue-500/30 space-y-4 shadow-sm dark:shadow-xl relative overflow-hidden transition-all">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 to-cyan-400" />
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <div className="p-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-cyan-400 border border-blue-200 dark:border-blue-800">
                  <BookOpen className="w-4 h-4" />
                </div>
                <span>{t('acad.collegesTitle')}</span>
              </h3>
              <span className="text-xs px-2.5 py-1 rounded-full bg-blue-50 dark:bg-cyan-950 text-blue-700 dark:text-cyan-300 font-mono font-bold border border-blue-200 dark:border-cyan-800">
                {colleges.length} {language === 'am' ? 'ኮሌጆች' : 'Colleges'}
              </span>
            </div>

            {collegeMsg && (
              <div className={`p-2.5 rounded-lg text-xs ${collegeMsg.error ? 'bg-red-50 dark:bg-red-950/80 border border-red-300 text-red-700 dark:text-red-300' : 'bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 text-emerald-700 dark:text-emerald-300'}`}>
                {collegeMsg.text}
              </div>
            )}

            {/* Add College Form */}
            <form onSubmit={handleAddCollege} className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <div className="font-bold text-cyan-700 dark:text-cyan-300 flex items-center space-x-1.5">
                <Plus className="w-3.5 h-3.5" />
                <span>{t('acad.addCollege')}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder={t('acad.collegeNameEn')}
                  value={newCollegeName}
                  onChange={(e) => setNewCollegeName(e.target.value)}
                  className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-white"
                  required
                />
                <input
                  type="text"
                  placeholder={t('acad.collegeCode')}
                  value={newCollegeCode}
                  onChange={(e) => setNewCollegeCode(e.target.value)}
                  className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-white uppercase font-mono"
                  required
                />
              </div>
              <input
                type="text"
                placeholder={t('acad.collegeNameAm')}
                value={newCollegeAmharic}
                onChange={(e) => setNewCollegeAmharic(e.target.value)}
                className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                className="w-full py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-lg transition shadow-sm cursor-pointer"
              >
                {t('acad.createCollegeBtn')}
              </button>
            </form>

            {/* Colleges List */}
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {colleges.map((col) => {
                const deptsUnder = departments.filter(d => d.collegeId === col.id);
                const studentsUnder = officialStudents.filter(s => s.collegeName === col.name);
                return (
                  <div key={col.id} className="p-3.5 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 rounded-xl flex items-center justify-between hover:border-cyan-400 transition">
                    <div className="flex-1 min-w-0 pr-2">
                      <div className="font-bold text-slate-900 dark:text-white text-xs flex items-center space-x-2">
                        <span className="truncate">{language === 'am' ? col.amharicName : col.name}</span>
                        <span className="font-mono text-[10px] text-cyan-700 dark:text-cyan-400 bg-cyan-50 dark:bg-cyan-950 px-1.5 rounded border border-cyan-200 dark:border-cyan-800 shrink-0">
                          {col.code}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                        {language === 'am' ? col.name : col.amharicName}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono mt-1">
                        {deptsUnder.length} {t('acad.departments')} • {studentsUnder.length} {t('acad.activeStudents')}
                      </div>
                    </div>

                    <div className="flex items-center space-x-1 shrink-0">
                      {/* Edit College Button */}
                      <button
                        onClick={() => setEditingCollege({ ...col })}
                        className="p-1.5 text-slate-500 hover:text-cyan-600 hover:bg-cyan-50 dark:hover:bg-cyan-950/40 rounded transition cursor-pointer"
                        title={t('btn.edit')}
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>

                      {/* Delete College Button */}
                      <button
                        onClick={() => handleDeleteCollege(col.id)}
                        className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded transition cursor-pointer"
                        title={t('btn.delete')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Departments Panel */}
          <div className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900/90 border-2 border-sky-200/90 dark:border-sky-500/30 space-y-4 shadow-sm dark:shadow-xl relative overflow-hidden transition-all">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-sky-400 to-blue-500" />
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <div className="p-1.5 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 border border-sky-200 dark:border-sky-800">
                  <Layers className="w-4 h-4" />
                </div>
                <span>{t('acad.departmentsTitle')}</span>
              </h3>
              <span className="text-xs px-2.5 py-1 rounded-full bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-300 font-mono font-bold border border-sky-200 dark:border-sky-800">
                {departments.length} {language === 'am' ? 'ዲፓርትመንቶች' : 'Departments'}
              </span>
            </div>

            {deptMsg && (
              <div className={`p-2.5 rounded-lg text-xs ${deptMsg.error ? 'bg-red-50 dark:bg-red-950/80 border border-red-300 text-red-700 dark:text-red-300' : 'bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 text-emerald-700 dark:text-emerald-300'}`}>
                {deptMsg.text}
              </div>
            )}

            {/* Add Department Form */}
            <form onSubmit={handleAddDepartment} className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <div className="font-bold text-emerald-700 dark:text-emerald-300 flex items-center space-x-1.5">
                <Plus className="w-3.5 h-3.5" />
                <span>{t('acad.addDept')}</span>
              </div>
              <select
                value={newDeptCollegeId}
                onChange={(e) => setNewDeptCollegeId(e.target.value)}
                className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-white"
                required
              >
                {colleges.map(c => (
                  <option key={c.id} value={c.id}>
                    {language === 'am' ? c.amharicName : c.name} ({c.code})
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder={t('acad.deptNameEn')}
                  value={newDeptName}
                  onChange={(e) => setNewDeptName(e.target.value)}
                  className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-white"
                  required
                />
                <input
                  type="text"
                  placeholder={t('acad.deptCode')}
                  value={newDeptCode}
                  onChange={(e) => setNewDeptCode(e.target.value)}
                  className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-white uppercase font-mono"
                  required
                />
              </div>
              <input
                type="text"
                placeholder={t('acad.deptNameAm')}
                value={newDeptAmharic}
                onChange={(e) => setNewDeptAmharic(e.target.value)}
                className="w-full px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-white"
              />
              <button
                type="submit"
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg transition shadow-sm cursor-pointer"
              >
                {t('acad.createDeptBtn')}
              </button>
            </form>

            {/* Departments List */}
            <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
              {departments.map((dept) => {
                const studentsIn = officialStudents.filter(s => s.departmentName === dept.name);
                return (
                  <div key={dept.id} className="p-3.5 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/60 rounded-xl flex items-center justify-between hover:border-emerald-400 transition">
                    <div className="flex-1 min-w-0 pr-2">
                      <div className="font-bold text-slate-900 dark:text-white text-xs flex items-center space-x-2">
                        <span className="truncate">{language === 'am' ? dept.amharicName : dept.name}</span>
                        <span className="font-mono text-[10px] text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950 px-1.5 rounded border border-emerald-200 dark:border-emerald-800 shrink-0">
                          {dept.code}
                        </span>
                      </div>
                      <div className="text-[11px] text-cyan-600 dark:text-cyan-400/80 truncate">
                        {getCollegeDisplayName(dept.collegeName)}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono mt-0.5">
                        {studentsIn.length} {t('acad.activeStudents')}
                      </div>
                    </div>

                    <div className="flex items-center space-x-1 shrink-0">
                      {/* Edit Department Button */}
                      <button
                        onClick={() => setEditingDept({ ...dept })}
                        className="p-1.5 text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 rounded transition cursor-pointer"
                        title={t('btn.edit')}
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>

                      {/* Delete Department Button */}
                      <button
                        onClick={() => handleDeleteDepartment(dept.id)}
                        className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/40 rounded transition cursor-pointer"
                        title={t('btn.delete')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* TAB 4: STAFF MANAGEMENT — SUPER ADMIN CONTROL & VISIBILITY */}
      {/* ==================================================== */}
      {activeTab === 'staff' && (
        <div className="space-y-6 animate-in fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                {t('staff.title')}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {t('staff.subtitle')}
              </p>
            </div>
            <button
              onClick={() => setShowAddStaffModal(true)}
              className="px-3.5 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-lg text-xs flex items-center space-x-1.5 transition shadow-sm cursor-pointer w-fit"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{t('admin.addStaff')}</span>
            </button>
          </div>

          {/* Pending Staff Email Change Approval Queue (Admin Verification Required) */}
          {emailChangeRequests && emailChangeRequests.filter(r => r.status === 'PENDING').length > 0 && (
            <div className="rounded-2xl border-2 border-amber-300 dark:border-amber-600/60 bg-amber-50/70 dark:bg-amber-950/30 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-black text-amber-900 dark:text-amber-200 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600" />
                  <span>
                    {language === 'am'
                      ? 'የሰራተኞች የኢሜይል ለውጥ ማረጋገጫ ጥያቄዎች'
                      : 'Pending Staff Email Change Approvals'}
                  </span>
                </h4>
                <span className="px-2 py-0.5 rounded-full bg-amber-600 text-white text-[10px] font-bold">
                  {emailChangeRequests.filter(r => r.status === 'PENDING').length} PENDING
                </span>
              </div>
              <div className="space-y-2">
                {emailChangeRequests.filter(r => r.status === 'PENDING').map(reqItem => (
                  <div key={reqItem.id} className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-bold text-slate-900 dark:text-white">
                        {reqItem.userName} <span className="text-[10px] font-mono text-sky-600 dark:text-sky-400">({reqItem.userRole})</span>
                      </p>
                      <p className="text-slate-600 dark:text-slate-300 mt-0.5">
                        <span className="line-through text-slate-400">{reqItem.currentEmail}</span>
                        {' → '}
                        <span className="font-bold text-emerald-700 dark:text-emerald-400">{reqItem.requestedEmail}</span>
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5">{new Date(reqItem.requestedAt).toLocaleString()}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await reviewEmailChangeRequest(reqItem.id, 'APPROVE', 'Verified and approved by Super Admin');
                          showToast(res.message);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                      >
                        {language === 'am' ? '✓ አጽድቅና አረጋግጥ' : '✓ Approve & Verify'}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await reviewEmailChangeRequest(reqItem.id, 'REJECT', 'Rejected by Super Admin');
                          showToast(res.message);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold cursor-pointer"
                      >
                        {language === 'am' ? '✕ ውድቅ አድርግ' : '✕ Reject'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ROLE CATEGORY SECTIONS WITH VISIBILITY OF RESPONSIBILITIES */}
          {([
            {
              role: 'DORMITORY_MANAGER' as UserRole,
              title: t('staff.dormManagers'),
              description: t('staff.dormManagersDesc'),
              icon: Building2,
              workloadTitle: language === 'am' ? 'የሚተዳደሩ ህንጻዎችና ዶርሞች' : 'Assigned Dormitory & Occupancy Overview',
              color: 'indigo',
              borderColor: 'border-indigo-200 dark:border-indigo-500/30',
              headerBg: 'bg-indigo-50 dark:bg-indigo-950/40',
              iconColor: 'text-indigo-600 dark:text-indigo-400',
              badgeBg: 'bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-400 border-indigo-300 dark:border-indigo-500/40'
            },
            {
              role: 'ACCOMMODATION_OFFICER' as UserRole,
              title: t('staff.accomOfficers'),
              description: t('staff.accomOfficersDesc'),
              icon: UserCheck,
              workloadTitle: language === 'am' ? 'የተማሪዎች ማመልከቻና የአልጋ ምደባ ቁጥጥር' : 'Application Reviews & AI Placement Governance',
              color: 'emerald',
              borderColor: 'border-emerald-200 dark:border-emerald-500/30',
              headerBg: 'bg-emerald-50 dark:bg-emerald-950/40',
              iconColor: 'text-emerald-600 dark:text-emerald-400',
              badgeBg: 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-400 border-emerald-300 dark:border-emerald-500/40'
            },
            {
              role: 'PROPERTY_MANAGER' as UserRole,
              title: t('staff.propManagers'),
              description: t('staff.propManagersDesc'),
              icon: Package,
              workloadTitle: language === 'am' ? 'የካምፓስ ቋሚ ንብረቶችና የኢንቬንቶሪ ኦዲት' : 'Campus Asset Portfolio & Audit Telemetry',
              color: 'purple',
              borderColor: 'border-purple-200 dark:border-purple-500/30',
              headerBg: 'bg-purple-50 dark:bg-purple-950/40',
              iconColor: 'text-purple-600 dark:text-purple-400',
              badgeBg: 'bg-purple-100 dark:bg-purple-950 text-purple-800 dark:text-purple-400 border-purple-300 dark:border-purple-500/40'
            },
            {
              role: 'MAINTENANCE_STAFF' as UserRole,
              title: t('staff.maintEngineers'),
              description: t('staff.maintEngineersDesc'),
              icon: Wrench,
              workloadTitle: language === 'am' ? 'የጥገና ጥያቄዎችና የስራ አፈጻጸም' : 'Assigned Repair Tickets & Active Work Orders',
              color: 'orange',
              borderColor: 'border-orange-200 dark:border-orange-500/30',
              headerBg: 'bg-orange-50 dark:bg-orange-950/40',
              iconColor: 'text-orange-600 dark:text-orange-400',
              badgeBg: 'bg-orange-100 dark:bg-orange-950 text-orange-800 dark:text-orange-400 border-orange-300 dark:border-orange-500/40'
            }
          ] as const).map((category) => {
            const staffInRole = allUsers.filter(u => u.role === category.role);
            const IconComponent = category.icon;

            return (
              <div key={category.role} className={`rounded-2xl border ${category.borderColor} bg-white dark:bg-slate-900/80 shadow-sm overflow-hidden`}>

                {/* Header */}
                <div className={`${category.headerBg} px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b ${category.borderColor}`}>
                  <div className="flex items-center space-x-3">
                    <div className={`p-2 rounded-lg bg-white dark:bg-slate-900 ${category.iconColor} border ${category.borderColor} shadow-sm shrink-0`}>
                      <IconComponent className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-900 dark:text-white">{category.title}</h4>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{category.description}</p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${category.badgeBg}`}>
                      {staffInRole.length} {language === 'am' ? 'ሰራተኞች' : 'Staff'}
                    </span>
                    <button
                      onClick={() => {
                        setStaffRole(category.role);
                        setShowAddStaffModal(true);
                      }}
                      className={`p-1.5 rounded-lg ${category.iconColor} hover:bg-white dark:hover:bg-slate-800 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition cursor-pointer`}
                      title="Add new staff member"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Staff List & Manager Responsibility Controls */}
                {staffInRole.length === 0 ? (
                  <div className="px-5 py-6 text-center text-xs text-slate-400 dark:text-slate-500">
                    {language === 'am'
                      ? 'ለዚህ ሚና ምንም ሰራተኛ አልተመደበም::'
                      : 'No staff members assigned to this category yet.'}
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800/60">
                    {staffInRole.map((staff) => (
                      <div key={staff.id} className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition">

                        {/* Profile Info */}
                        <div className="flex items-start space-x-3.5">
                          <img
                            src={staff.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'}
                            alt={staff.name}
                            className="w-11 h-11 rounded-full object-cover border-2 border-slate-200 dark:border-slate-700 shrink-0"
                          />
                          <div>
                            <div className="flex items-center space-x-2">
                              <span className="text-sm font-bold text-slate-900 dark:text-white">
                                {language === 'am' ? (staff.amharicName || staff.name) : staff.name}
                              </span>
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${staff.status === 'ACTIVE'
                                  ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-500/40'
                                  : 'bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-400 border border-red-300 dark:border-red-500/40'
                                }`}>
                                <span className={`w-1.5 h-1.5 rounded-full mr-1 ${staff.status === 'ACTIVE' ? 'bg-emerald-500' : 'bg-red-500'}`} />
                                {staff.status === 'ACTIVE' ? t('status.ACTIVE') : t('status.SUSPENDED')}
                              </span>
                              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold ${staff.emailVerified === false
                                  ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-600/40'
                                  : 'bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-600/40'
                                }`}>
                                {staff.emailVerified === false
                                  ? (language === 'am' ? 'ኢሜይል ማረጋገጫ በመጠባበቅ ላይ' : 'Email Pending Verification')
                                  : (language === 'am' ? 'ኢሜይል የተረጋገጠ' : 'Email Verified')}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-1">
                              <span className="flex items-center space-x-1 font-mono text-[11px] text-cyan-700 dark:text-cyan-400">
                                <Mail className="w-3 h-3" />
                                <span>{staff.email}</span>
                              </span>
                              <span className="flex items-center space-x-1">
                                <Phone className="w-3 h-3" />
                                <span>{staff.phone || '+251 911 000000'}</span>
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Operational Responsibilities Visibility */}
                        <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 text-xs flex-1 max-w-lg">
                          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-400 mb-1">
                            {category.workloadTitle}
                          </div>

                          {category.role === 'DORMITORY_MANAGER' && (
                            <div className="flex items-center justify-between">
                              <div>
                                <span className="font-bold text-indigo-700 dark:text-indigo-400">
                                  {staff.assignedDormName || 'Block 45 - Tewodros Hall (Men)'}
                                </span>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                  48 {language === 'am' ? 'ክፍሎች' : 'Rooms'} • 192 {language === 'am' ? 'አልጋዎች' : 'Beds'} (148 {language === 'am' ? 'የተያዙ' : 'Occupied'})
                                </div>
                              </div>
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                                77% {language === 'am' ? 'የተያዘ' : 'Occupied'}
                              </span>
                            </div>
                          )}

                          {category.role === 'ACCOMMODATION_OFFICER' && (
                            <div className="flex items-center justify-between">
                              <div>
                                <span className="font-bold text-emerald-700 dark:text-emerald-400">
                                  {staff.assignedArea || 'Central Placement Directorate'}
                                </span>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                  {applications.length} {language === 'am' ? 'የመኖሪያ ማመልከቻዎች' : 'Applications Processed'} • 98% AI Match
                                </div>
                              </div>
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                                Active Quota
                              </span>
                            </div>
                          )}

                          {category.role === 'PROPERTY_MANAGER' && (
                            <div className="flex items-center justify-between">
                              <div>
                                <span className="font-bold text-purple-700 dark:text-purple-400">
                                  {staff.assignedArea || 'Campus Central Inventory Store'}
                                </span>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                  {properties.length} {language === 'am' ? 'ቋሚ ንብረቶች' : 'Campus Assets Tracked'} • 1 Needs Audit
                                </div>
                              </div>
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-50 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                                Audited
                              </span>
                            </div>
                          )}

                          {category.role === 'MAINTENANCE_STAFF' && (
                            <div className="flex items-center justify-between">
                              <div>
                                <span className="font-bold text-orange-700 dark:text-orange-400">
                                  {staff.assignedArea || 'Electrical & Plumbing Section'}
                                </span>
                                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                  {complaints.length} {language === 'am' ? 'የጥገና ጥያቄዎች' : 'Active Work Orders'} ({complaints.filter(c => c.status === 'COMPLETED').length} {language === 'am' ? 'የተጠናቀቁ' : 'Completed'})
                                </div>
                              </div>
                              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-orange-50 dark:bg-orange-950 text-orange-700 dark:text-orange-300 border border-orange-200 dark:border-orange-800">
                                On Duty
                              </span>
                            </div>
                          )}
                        </div>

                        {/* Admin Action Controls */}
                        <div className="flex items-center space-x-2 shrink-0">
                          {/* Edit Details Button */}
                          <button
                            onClick={() => setEditingStaff({ ...staff })}
                            className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold rounded-lg text-xs flex items-center space-x-1 transition cursor-pointer"
                            title={t('staff.editStaff')}
                          >
                            <Edit className="w-3.5 h-3.5" />
                            <span>{t('btn.edit')}</span>
                          </button>

                          {/* Toggle Active / Suspended Button */}
                          <button
                            onClick={() => {
                              const newStatus = staff.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
                              updateStaffUser(staff.id, { status: newStatus as any });
                              showToast(
                                language === 'am'
                                  ? `${staff.name} አሁን ${newStatus === 'ACTIVE' ? 'ገቢር' : 'የታገደ'} ሆኗል!`
                                  : `${staff.name} is now ${newStatus}!`
                              );
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer border ${staff.status === 'ACTIVE'
                                ? 'bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-500/40'
                                : 'bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-300 dark:border-emerald-500/40'
                              }`}
                          >
                            {staff.status === 'ACTIVE' ? t('staff.suspend') : t('staff.activate')}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ==================================================== */}
      {/* TAB: MAINTENANCE OVERSIGHT & BILATERAL AUDIT DESK   */}
      {/* ==================================================== */}
      {activeTab === 'maintenance_audit' && (
        <div className="space-y-6 animate-in fade-in">
          {/* Header */}
          <div className="p-6 rounded-3xl bg-gradient-to-r from-sky-50 via-white to-sky-100/70 dark:from-[#071129] dark:via-[#0D1E42] dark:to-[#071636] border-2 border-sky-200/90 dark:border-sky-500/40 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-sky-400 via-sky-500 to-blue-500" />
            <div className="flex items-center space-x-3.5">
              <div className="p-3 rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-lg shadow-sky-500/25">
                <Wrench className="w-7 h-7" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                  {language === 'am' ? 'የጥገና ቁጥጥርና የሁለትዮሽ ኦዲት ዴስክ' : 'Maintenance Oversight & Bilateral Audit Desk'}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  {language === 'am'
                    ? 'የተማሪዎች ቅሬታና ሪፖርት ከተመደቡ የጥገና ባለሙያዎች ስራ ጋር ፊት ለፊት የሚመሳከርበት ይፋዊ ኦዲት'
                    : 'Bilateral cross-examination: Student ticket report vs Maintenance technician repair actions'}
                </p>
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="flex items-center space-x-2">
              <span className="px-3 py-1.5 rounded-xl text-xs font-mono font-bold bg-amber-100 dark:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-500/40">
                {complaints.filter(c => (c.adminVerificationStatus || 'PENDING_AUDIT') === 'PENDING_AUDIT').length} {language === 'am' ? 'ኦዲት የሚጠብቁ' : 'Pending Audit'}
              </span>
              <span className="px-3 py-1.5 rounded-xl text-xs font-mono font-bold bg-emerald-100 dark:bg-emerald-500/20 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/40">
                {complaints.filter(c => c.adminVerificationStatus === 'VERIFIED_OK').length} {language === 'am' ? 'የተረጋገጡ' : 'Verified OK'}
              </span>
              <span className="px-3 py-1.5 rounded-xl text-xs font-mono font-bold bg-red-100 dark:bg-red-500/20 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-500/40">
                {complaints.filter(c => c.adminVerificationStatus === 'DISCREPANCY_FLAGGED').length} {language === 'am' ? 'ግድፈቶች' : 'Flagged'}
              </span>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex items-center space-x-2">
            {(['ALL', 'PENDING', 'VERIFIED', 'DISCREPANCY'] as const).map(f => (
              <button
                key={f}
                onClick={() => setAuditFilter(f)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  auditFilter === f
                    ? 'bg-orange-600 text-white shadow-md'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 hover:bg-slate-50'
                }`}
              >
                {f === 'ALL' && (language === 'am' ? 'ሁሉም ቲኬቶች' : 'All Tickets')}
                {f === 'PENDING' && (language === 'am' ? 'ኦዲት በመጠባበቅ ላይ' : 'Pending Audit')}
                {f === 'VERIFIED' && (language === 'am' ? 'የጸደቁ / የተረጋገጡ' : 'Verified Resolution')}
                {f === 'DISCREPANCY' && (language === 'am' ? 'ግድፈት የተጠቆመባቸው' : 'Flagged Discrepancies')}
              </button>
            ))}
          </div>

          {/* Bilateral Comparison List */}
          <div className="space-y-4">
            {complaints
              .filter(c => {
                const status = c.adminVerificationStatus || 'PENDING_AUDIT';
                if (auditFilter === 'PENDING') return status === 'PENDING_AUDIT';
                if (auditFilter === 'VERIFIED') return status === 'VERIFIED_OK';
                if (auditFilter === 'DISCREPANCY') return status === 'DISCREPANCY_FLAGGED';
                return true;
              })
              .map(ticket => {
                const auditStatus = ticket.adminVerificationStatus || 'PENDING_AUDIT';
                return (
                  <div
                    key={ticket.id}
                    className="p-5 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4 transition-colors"
                  >
                    {/* Header bar of ticket */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex items-center space-x-2">
                        <span className="px-2.5 py-1 rounded-lg bg-orange-100 dark:bg-orange-950 text-orange-800 dark:text-orange-400 font-mono font-bold text-xs">
                          {ticket.ticketNumber}
                        </span>
                        <span className="text-xs font-semibold text-slate-500 font-mono">
                          {ticket.createdAt}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          ticket.priority === 'URGENT' ? 'bg-red-100 dark:bg-red-950 text-red-700 dark:text-red-400 border border-red-300' : 'bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-cyan-400'
                        }`}>
                          {ticket.priority}
                        </span>
                      </div>

                      {/* Admin Audit Badge */}
                      <span className={`px-3 py-1 rounded-full text-xs font-bold font-mono ${
                        auditStatus === 'VERIFIED_OK'
                          ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-600'
                          : auditStatus === 'DISCREPANCY_FLAGGED'
                          ? 'bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-300 border border-red-300 dark:border-red-600 animate-pulse'
                          : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-600'
                      }`}>
                        {auditStatus === 'VERIFIED_OK' && (language === 'am' ? '✔ በአስተዳዳሪ የተረጋገጠ' : '✔ VERIFIED BY ADMIN')}
                        {auditStatus === 'DISCREPANCY_FLAGGED' && (language === 'am' ? '⚠ ግድፈት ተገኝቷል (ድጋሚ እንዲታይ)' : '⚠ DISCREPANCY FLAGGED')}
                        {auditStatus === 'PENDING_AUDIT' && (language === 'am' ? '⏳ አስተዳዳሪ ኦዲት በመጠባበቅ ላይ' : '⏳ PENDING ADMIN AUDIT')}
                      </span>
                    </div>

                    {/* Bilateral Two-Column Comparison */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {/* Left: Student Side */}
                      <div className="p-4 rounded-xl bg-blue-50/50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900/40 space-y-2.5">
                        <div className="flex items-center justify-between pb-2 border-b border-blue-200/60 dark:border-blue-900/40">
                          <span className="text-xs font-black text-blue-900 dark:text-blue-300 uppercase tracking-wider flex items-center space-x-1.5">
                            <Users className="w-3.5 h-3.5" />
                            <span>{language === 'am' ? 'የተማሪው ቅሬታና ሪፖርት' : 'Student Complaint Side'}</span>
                          </span>
                          <span className="text-[10px] font-mono text-blue-700 dark:text-cyan-300 font-bold">
                            {ticket.studentId}
                          </span>
                        </div>

                        <div className="text-xs space-y-1">
                          <p className="text-slate-800 dark:text-slate-200 font-bold">{ticket.studentName}</p>
                          <p className="text-slate-600 dark:text-slate-400">
                            {ticket.dormitoryName} • {ticket.roomNumber}
                          </p>
                          <p className="text-slate-700 dark:text-slate-300 italic pt-1">
                            "{ticket.description}"
                          </p>
                        </div>

                        {/* Defect Photo Thumbnail if uploaded */}
                        {ticket.imageUrl && (
                          <div className="pt-2">
                            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                              {language === 'am' ? 'የተያያዘ የብልሽት ፎቶ' : 'Attached Defect Photo'}
                            </span>
                            <div className="relative group w-24 h-24 rounded-lg overflow-hidden border border-blue-300 dark:border-blue-700 cursor-pointer shadow-sm">
                              <img
                                src={ticket.imageUrl}
                                alt="Defect"
                                className="w-full h-full object-cover group-hover:scale-110 transition duration-300"
                                onClick={() => setPreviewDefectPhoto(ticket.imageUrl || null)}
                              />
                              <div
                                onClick={() => setPreviewDefectPhoto(ticket.imageUrl || null)}
                                className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity"
                              >
                                <Eye className="w-4 h-4" />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Right: Maintenance Staff Side */}
                      <div className="p-4 rounded-xl bg-amber-50/50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 space-y-2.5">
                        <div className="flex items-center justify-between pb-2 border-b border-amber-200/60 dark:border-amber-900/40">
                          <span className="text-xs font-black text-amber-900 dark:text-amber-300 uppercase tracking-wider flex items-center space-x-1.5">
                            <Wrench className="w-3.5 h-3.5" />
                            <span>{language === 'am' ? 'የጥገና ሰራተኛው ሪፖርት' : 'Maintenance Staff Side'}</span>
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                            ticket.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-400' : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-400'
                          }`}>
                            {ticket.status}
                          </span>
                        </div>

                        <div className="text-xs space-y-1">
                          <p className="text-slate-800 dark:text-slate-200 font-bold">
                            {ticket.assignedStaffName || (language === 'am' ? 'የኤሌክትሪክና ፕላምቢንግ ቴክኒሻን' : 'Electrical & Plumbing Technician')}
                          </p>
                          <p className="text-slate-600 dark:text-slate-400">
                            {language === 'am' ? 'የጥገና ማስታወሻ:' : 'Technician Action Log:'}
                          </p>
                          <p className="text-slate-700 dark:text-slate-300 italic pt-1">
                            {ticket.repairNotes || (ticket.status === 'COMPLETED' ? 'Work completed and confirmed functioning.' : 'Inspection scheduled by facilities team.')}
                          </p>
                        </div>

                        {ticket.dormStaffAcknowledged && (
                          <div className="mt-2 p-2 bg-sky-50 dark:bg-sky-950/40 rounded-lg border border-sky-200 dark:border-sky-800/40 text-[11px] text-sky-800 dark:text-sky-200">
                            <strong>{language === 'am' ? 'የዶርም ኃላፊ:' : 'Dorm Staff:'}</strong> {ticket.dormStaffName || 'Proctor'} {ticket.dormStaffNote ? `— ${ticket.dormStaffNote}` : '✓ Acknowledged'}
                          </div>
                        )}

                        {ticket.studentVerificationStatus && (
                          <div className={`mt-2 p-2 rounded-lg border text-[11px] font-bold ${
                            ticket.studentVerificationStatus === 'VERIFIED'
                              ? 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-300'
                              : ticket.studentVerificationStatus === 'REOPENED'
                                ? 'bg-red-50 dark:bg-red-950/40 border-red-300 dark:border-red-700 text-red-700 dark:text-red-300'
                                : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                          }`}>
                            {ticket.studentVerificationStatus === 'VERIFIED'
                              ? (language === 'am' ? '✓ ተማሪው ጥገናውን አረጋግጧል' : '✓ Verified by Student')
                              : ticket.studentVerificationStatus === 'REOPENED'
                                ? (language === 'am' ? `↻ ተማሪው መልሶታል: ${ticket.studentVerificationNote || ''}` : `↻ Reopened by Student: ${ticket.studentVerificationNote || ''}`)
                                : (language === 'am' ? '⏳ የተማሪ ማረጋገጫ በመጠባበቅ ላይ' : '⏳ Pending Student Verification')}
                          </div>
                        )}

                        {ticket.adminAuditNotes && (
                          <div className="mt-2 p-2 bg-white dark:bg-slate-900 rounded-lg border border-red-200 dark:border-red-900 text-[11px] text-red-700 dark:text-red-300">
                            <strong>{language === 'am' ? 'የአስተዳዳሪ አስተያየት:' : 'Admin Note:'}</strong> {ticket.adminAuditNotes}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Action Bar for Admin Audit */}
                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-end gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          adminAuditComplaint(ticket.id, 'VERIFIED_OK', 'Verified satisfactory repair by Super Admin');
                          showToast(language === 'am' ? `ቲኬት ${ticket.ticketNumber} በስኬት ተረጋግጦ ጸድቋል!` : `Ticket ${ticket.ticketNumber} verified and approved!`);
                        }}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-sm flex items-center space-x-1.5 transition cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        <span>{language === 'am' ? 'ስራውን አረጋግጥ (አጽድቅ)' : 'Approve & Verify Resolution'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setDiscrepancyTicketId(ticket.id);
                          setDiscrepancyNote('');
                          setShowDiscrepancyModal(true);
                        }}
                        className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-bold shadow-sm flex items-center space-x-1.5 transition cursor-pointer"
                      >
                        <AlertTriangle className="w-4 h-4" />
                        <span>{language === 'am' ? 'ግድፈት ጠቁም (ድጋሚ እንዲሰራ)' : 'Flag Discrepancy & Reopen'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* TAB 5: AUDIT TRAIL */}
      {/* ==================================================== */}
      {activeTab === 'audit' && (
        <div className="space-y-4 animate-in fade-in">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
              <Activity className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <span>{language === 'am' ? 'የሲስተም እንቅስቃሴ መዝገብ' : 'Comprehensive System Audit Log'}</span>
            </h3>
            <span className="text-xs font-mono text-slate-500">{auditLogs.length} Records</span>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 dark:border-blue-500/30 bg-white dark:bg-slate-900/90 shadow-sm dark:shadow-xl relative overflow-hidden transition-all">
            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-400" />
            <table className="w-full text-left text-xs text-slate-700 dark:text-slate-300">
              <thead className="bg-gradient-to-r from-slate-100 via-blue-50/40 to-slate-100 dark:from-slate-950 dark:to-slate-900 text-slate-700 dark:text-cyan-300 font-mono text-[10px] uppercase border-b border-slate-200 dark:border-slate-800 tracking-wider">
                <tr>
                  <th className="py-3 px-4 font-bold">Timestamp</th>
                  <th className="py-3 px-4 font-bold">User</th>
                  <th className="py-3 px-4 font-bold">Action</th>
                  <th className="py-3 px-4 font-bold">Details</th>
                  <th className="py-3 px-4 font-bold">IP Address</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono text-[11px]">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-blue-50/50 dark:hover:bg-blue-950/20 transition-colors">
                    <td className="py-2.5 px-4 text-slate-500 dark:text-slate-400">{log.timestamp}</td>
                    <td className="py-2.5 px-4 font-bold text-blue-700 dark:text-cyan-300">
                      <span className="px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800">
                        {log.userName} ({log.userRole})
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-bold">
                      <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-slate-800 dark:text-slate-200 font-sans text-xs">{log.details}</td>
                    <td className="py-2.5 px-4 text-slate-500 dark:text-slate-400">{log.ipAddress}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* TAB 6: SETTINGS & DATABASE BACKUP */}
      {/* ==================================================== */}
      {activeTab === 'settings' && (
        <div className="p-6 sm:p-7 rounded-2xl bg-white dark:bg-slate-900/90 border border-slate-200 dark:border-blue-500/30 space-y-6 animate-in fade-in max-w-3xl shadow-sm dark:shadow-xl relative overflow-hidden transition-all">
          <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 via-sky-500 to-cyan-400" />
          <div className="flex items-center space-x-3">
            <div className="p-2.5 rounded-xl bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-cyan-400 border border-blue-200 dark:border-blue-500/30 shadow-sm">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                {language === 'am' ? 'የዋቸሞ ዩኒቨርሲቲ ሲስተም ቅንብሮች' : 'Wachemo University System & Database Settings'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {language === 'am' ? 'የተቋም መረጃዎች፣ የዳታቤዝ ጥበቃና የደህንነት ማረጋገጫ' : 'Institutional metadata, database failover protocols & backup snapshots'}
              </p>
            </div>
          </div>

          <div className="space-y-3.5 text-xs">
            <div className="p-4 bg-gradient-to-r from-sky-50/80 via-white to-sky-50/50 dark:from-slate-950 dark:to-slate-900 rounded-xl border border-sky-200/90 dark:border-slate-800 flex items-center justify-between shadow-sm">
              <div className="flex items-center space-x-3">
                <div className="w-2.5 h-2.5 rounded-full bg-sky-500 shadow-sm" />
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">{language === 'am' ? 'የተቋም ስም' : 'University Name'}</div>
                  <div className="text-slate-600 dark:text-slate-400">Wachemo University (ዋቸሞ ዩኒቨርሲቲ)</div>
                </div>
              </div>
              <span className="text-sky-700 dark:text-sky-300 font-mono font-bold bg-sky-50 dark:bg-sky-950/60 px-2.5 py-1 rounded-lg border border-sky-200 dark:border-sky-800">Hosanna, Ethiopia</span>
            </div>

            <div className="p-4 bg-gradient-to-r from-sky-50/80 via-white to-cyan-50/40 dark:from-slate-950 dark:to-slate-900 rounded-xl border border-sky-200/90 dark:border-slate-800 flex items-center justify-between shadow-sm">
              <div className="flex items-center space-x-3">
                <div className="w-2.5 h-2.5 rounded-full bg-sky-500 shadow-sm animate-pulse" />
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">{language === 'am' ? 'የአካዳሚክ ዓመት' : 'Current Academic Year'}</div>
                  <div className="text-slate-600 dark:text-slate-400">2026/2027 G.C. (2019 E.C.)</div>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 font-bold border border-sky-300 dark:border-sky-800 font-mono text-[11px]">
                ACTIVE • 2026/27
              </span>
            </div>

            <div className="p-4 bg-gradient-to-r from-sky-50/80 via-white to-blue-50/40 dark:from-slate-950 dark:to-slate-900 rounded-xl border border-sky-200/90 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm">
              <div className="flex items-center space-x-3">
                <div className="w-2.5 h-2.5 rounded-full bg-sky-600 shadow-sm" />
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">{language === 'am' ? 'የዳታቤዝ ጥበቃና ባክአፕ' : 'Database Backup & Security'}</div>
                  <div className="text-slate-600 dark:text-slate-400">PostgreSQL 17 Central Instance • Encrypted Automated Snapshots</div>
                </div>
              </div>
              <button
                onClick={() => alert(language === 'am' ? 'የዳታቤዝ ባክአፕ ተፈጥሯል: wachemo_backup_snapshot.sql (መጠን: 42.8 MB)' : 'Database Snapshot Generated: wachemo_backup_snapshot.sql (Size: 42.8 MB)')}
                className="px-4 py-2 bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-bold rounded-xl text-xs transition shadow-md shadow-sky-500/20 cursor-pointer self-start sm:self-auto"
              >
                {language === 'am' ? '💾 ባክአፕ ፍጠር' : '💾 Create Backup Snapshot'}
              </button>
            </div>
          </div>

          {/* Email Delivery (SMTP) & Temporary ID Mailer Settings */}
          <div className="p-5 rounded-2xl bg-sky-50/70 dark:bg-slate-950/70 border border-sky-200 dark:border-sky-800/50 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center space-x-2.5">
                <Mail className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                <div>
                  <h4 className="text-sm font-black text-slate-900 dark:text-white">
                    {language === 'am' ? 'የኢሜይል መላኪያ (SMTP) ቅንብር' : 'Email Delivery (SMTP) Configuration'}
                  </h4>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400">
                    {language === 'am'
                      ? 'ጊዜያዊ መታወቂያ (Temporary ID) ወደ ተማሪዎችና ሰራተኞች እውነተኛ ኢሜይል ሳጥን እንዲደርስ ያዋቅሩ'
                      : 'Configure Gmail or university SMTP so Temporary IDs deliver straight to real user email inboxes.'}
                  </p>
                </div>
              </div>
              <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold font-mono border ${
                smtpConfigured
                  ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
                  : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700'
              }`}>
                {smtpConfigured ? 'GMAIL SMTP ACTIVE' : 'GMAIL SMTP NOT CONFIGURED'}
              </span>
            </div>

            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-sky-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-300 space-y-1">
              <div className="font-bold text-slate-900 dark:text-white">How to connect Gmail so Temporary IDs deliver straight to Gmail inboxes:</div>
              <div>1. Open your Google Account → <strong>Security</strong> → enable <strong>2-Step Verification</strong>.</div>
              <div>2. Open <strong>App passwords</strong>, create an app password (e.g. "Wachemo Portal"), and paste the 16-character password below.</div>
            </div>

            <div className="flex flex-wrap gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setSmtpHost('smtp.gmail.com');
                  setSmtpPort('465');
                }}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-sky-300 dark:border-slate-700 text-sky-700 dark:text-sky-300 font-bold hover:bg-sky-100 cursor-pointer"
              >
                Gmail Preset (smtp.gmail.com:465)
              </button>
              <button
                type="button"
                onClick={() => {
                  setSmtpHost('smtp.office365.com');
                  setSmtpPort('587');
                }}
                className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-sky-300 dark:border-slate-700 text-sky-700 dark:text-sky-300 font-bold hover:bg-sky-100 cursor-pointer"
              >
                Outlook / Office 365 (587)
              </button>
            </div>

            {smtpStatusMsg && (
              <div className={`p-3 rounded-xl border text-xs space-y-1 ${
                smtpStatusMsg.type === 'success'
                  ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-700 text-emerald-800 dark:text-emerald-200'
                  : 'bg-red-50 dark:bg-red-950/50 border-red-300 dark:border-red-700 text-red-800 dark:text-red-200'
              }`}>
                <p>{smtpStatusMsg.text}</p>
                {smtpStatusMsg.previewUrl && (
                  <a
                    href={smtpStatusMsg.previewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-sky-600 text-white font-bold text-[11px] hover:bg-sky-700"
                  >
                    Open Sent Test Email
                  </a>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">SMTP Host</label>
                <input
                  type="text"
                  value={smtpHost}
                  onChange={(e) => setSmtpHost(e.target.value)}
                  placeholder="smtp.gmail.com"
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">SMTP Port</label>
                <input
                  type="number"
                  value={smtpPort}
                  onChange={(e) => setSmtpPort(e.target.value)}
                  placeholder="465 or 587"
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">Sender Email / Username</label>
                <input
                  type="email"
                  value={smtpUser}
                  onChange={(e) => setSmtpUser(e.target.value)}
                  placeholder="yourname@gmail.com"
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 dark:text-slate-300 mb-1">App Password / SMTP Password</label>
                <input
                  type="password"
                  value={smtpPass}
                  onChange={(e) => setSmtpPass(e.target.value)}
                  placeholder="16-char Gmail App Password"
                  className="w-full px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button
                type="button"
                disabled={smtpBusy}
                onClick={async () => {
                  setSmtpBusy(true);
                  setSmtpStatusMsg(null);
                  try {
                    const res = await fetch('/api/mail/config', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        host: smtpHost,
                        port: Number(smtpPort),
                        user: smtpUser,
                        pass: smtpPass,
                        from: smtpFrom || smtpUser,
                      }),
                    });
                    const data = await res.json();
                    if (res.ok && data.success) {
                      setSmtpConfigured(true);
                      setSmtpStatusMsg({ type: 'success', text: data.message });
                    } else {
                      setSmtpStatusMsg({ type: 'error', text: data.error || 'Failed to verify SMTP.' });
                    }
                  } catch {
                    setSmtpStatusMsg({ type: 'error', text: 'Cannot reach backend server on port 5000.' });
                  } finally {
                    setSmtpBusy(false);
                  }
                }}
                className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {smtpBusy ? 'Verifying...' : 'Save & Verify SMTP'}
              </button>

              <input
                type="email"
                value={smtpTestEmail}
                onChange={(e) => setSmtpTestEmail(e.target.value)}
                placeholder="recipient@gmail.com (for test)"
                className="flex-1 min-w-[180px] px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs text-slate-900 dark:text-white"
              />
              <button
                type="button"
                disabled={smtpBusy}
                onClick={async () => {
                  setSmtpBusy(true);
                  setSmtpStatusMsg(null);
                  try {
                    const target = smtpTestEmail.trim() || smtpUser.trim();
                    const res = await fetch('/api/mail/test', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ to: target }),
                    });
                    const data = await res.json();
                    setSmtpStatusMsg({
                      type: res.ok && data.success ? 'success' : 'error',
                      text: data.message || data.error || 'Failed to send test email.',
                    });
                    const outRes = await fetch('/api/mail/outbox');
                    if (outRes.ok) {
                      const outData = await outRes.json();
                      if (Array.isArray(outData.outbox)) setMailOutbox(outData.outbox);
                    }
                  } catch {
                    setSmtpStatusMsg({ type: 'error', text: 'Test email request failed.' });
                  } finally {
                    setSmtpBusy(false);
                  }
                }}
                className="px-4 py-2 rounded-xl border border-sky-400 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/40 text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                Send Test Email
              </button>
            </div>

            {mailOutbox.length > 0 && (
              <div className="pt-2 border-t border-sky-200 dark:border-slate-800 space-y-2">
                <div className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                  Recent Verification Emails ({mailOutbox.length})
                </div>
                <div className="max-h-40 overflow-y-auto space-y-1.5">
                  {mailOutbox.slice(0, 6).map(item => (
                    <div key={item.id} className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <div>
                        <span className="font-semibold text-slate-900 dark:text-white">{item.to}</span>
                        <span className="mx-1.5 text-slate-500">({item.purpose})</span>
                        <span className={`font-bold ${item.status === 'SENT' ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                          [{item.status || item.mode}]
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: EDIT COLLEGE (EN & AM) */}
      {/* ==================================================== */}
      {editingCollege && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-cyan-500/40 rounded-2xl p-6 shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <Edit className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                <span>{t('acad.editCollege')}</span>
              </h3>
              <button onClick={() => setEditingCollege(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditCollegeSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                  {t('acad.collegeNameEn')} *
                </label>
                <input
                  type="text"
                  value={editingCollege.name}
                  onChange={(e) => setEditingCollege({ ...editingCollege, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                  {t('acad.collegeNameAm')} *
                </label>
                <input
                  type="text"
                  value={editingCollege.amharicName}
                  onChange={(e) => setEditingCollege({ ...editingCollege, amharicName: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                    {t('acad.collegeCode')} *
                  </label>
                  <input
                    type="text"
                    value={editingCollege.code}
                    onChange={(e) => setEditingCollege({ ...editingCollege, code: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono uppercase"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                    {t('table.status')}
                  </label>
                  <select
                    value={editingCollege.isActive ? 'ACTIVE' : 'INACTIVE'}
                    onChange={(e) => setEditingCollege({ ...editingCollege, isActive: e.target.value === 'ACTIVE' })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-bold"
                  >
                    <option value="ACTIVE">{t('status.ACTIVE')}</option>
                    <option value="INACTIVE">{t('status.SUSPENDED')}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                  {t('acad.description')}
                </label>
                <textarea
                  rows={2}
                  value={editingCollege.description}
                  onChange={(e) => setEditingCollege({ ...editingCollege, description: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingCollege(null)}
                  className="px-4 py-2 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded font-semibold cursor-pointer"
                >
                  {t('btn.cancel')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded shadow-sm cursor-pointer"
                >
                  {t('acad.saveChanges')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: EDIT DEPARTMENT (EN & AM) */}
      {/* ==================================================== */}
      {editingDept && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-emerald-500/40 rounded-2xl p-6 shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <Edit className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>{t('acad.editDept')}</span>
              </h3>
              <button onClick={() => setEditingDept(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditDepartmentSubmit} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                  {t('acad.parentCollege')} *
                </label>
                <select
                  value={editingDept.collegeId}
                  onChange={(e) => setEditingDept({ ...editingDept, collegeId: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  required
                >
                  {colleges.map(c => (
                    <option key={c.id} value={c.id}>
                      {language === 'am' ? c.amharicName : c.name} ({c.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                  {t('acad.deptNameEn')} *
                </label>
                <input
                  type="text"
                  value={editingDept.name}
                  onChange={(e) => setEditingDept({ ...editingDept, name: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                  {t('acad.deptNameAm')} *
                </label>
                <input
                  type="text"
                  value={editingDept.amharicName}
                  onChange={(e) => setEditingDept({ ...editingDept, amharicName: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                    {t('acad.deptCode')} *
                  </label>
                  <input
                    type="text"
                    value={editingDept.code}
                    onChange={(e) => setEditingDept({ ...editingDept, code: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono uppercase"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                    {t('table.status')}
                  </label>
                  <select
                    value={editingDept.isActive ? 'ACTIVE' : 'INACTIVE'}
                    onChange={(e) => setEditingDept({ ...editingDept, isActive: e.target.value === 'ACTIVE' })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-bold"
                  >
                    <option value="ACTIVE">{t('status.ACTIVE')}</option>
                    <option value="INACTIVE">{t('status.SUSPENDED')}</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingDept(null)}
                  className="px-4 py-2 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded font-semibold cursor-pointer"
                >
                  {t('btn.cancel')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded shadow-sm cursor-pointer"
                >
                  {t('acad.saveChanges')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: EDIT STUDENT (EN & AM) */}
      {/* ==================================================== */}
      {editingStudent && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-cyan-500/40 rounded-2xl p-6 shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <Edit className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                <span>{language === 'am' ? 'የተማሪ መረጃ ማሻሻያ' : 'Edit Official Student Record'}</span>
              </h3>
              <button onClick={() => setEditingStudent(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditStudentSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">{t('table.studentId')} *</label>
                  <input
                    type="text"
                    value={editingStudent.studentId}
                    onChange={(e) => setEditingStudent({ ...editingStudent, studentId: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">{t('table.gender')}</label>
                  <select
                    value={editingStudent.gender}
                    onChange={(e) => setEditingStudent({ ...editingStudent, gender: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    <option value="MALE">{t('gender.MALE')}</option>
                    <option value="FEMALE">{t('gender.FEMALE')}</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">{language === 'am' ? 'ሙሉ ስም (በእንግሊዝኛ)' : 'Full Name (English)'} *</label>
                <input
                  type="text"
                  value={editingStudent.fullName}
                  onChange={(e) => setEditingStudent({ ...editingStudent, fullName: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">{language === 'am' ? 'ሙሉ ስም (በአማርኛ)' : 'Full Name (Amharic)'} *</label>
                <input
                  type="text"
                  value={editingStudent.amharicName || ''}
                  onChange={(e) => setEditingStudent({ ...editingStudent, amharicName: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">{t('auth.college')} *</label>
                <select
                  value={editingStudent.collegeName}
                  onChange={(e) => {
                    const col = e.target.value;
                    const validDepts = departments.filter(d => d.collegeName === col);
                    setEditingStudent({
                      ...editingStudent,
                      collegeName: col,
                      departmentName: validDepts[0]?.name || editingStudent.departmentName
                    });
                  }}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  required
                >
                  {colleges.map(c => (
                    <option key={c.id} value={c.name}>
                      {language === 'am' ? c.amharicName : c.name} ({c.code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">{t('auth.department')} *</label>
                <select
                  value={editingStudent.departmentName}
                  onChange={(e) => setEditingStudent({ ...editingStudent, departmentName: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  required
                >
                  {departments
                    .filter(d => d.collegeName === editingStudent.collegeName)
                    .map(d => (
                      <option key={d.id} value={d.name}>
                        {language === 'am' ? d.amharicName : d.name} ({d.code})
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">{t('auth.batch')}</label>
                  <select
                    value={editingStudent.batch}
                    onChange={(e) => setEditingStudent({ ...editingStudent, batch: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  >
                    {batches.map(b => (
                      <option key={b.id} value={b.name}>{b.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">{t('table.status')}</label>
                  <select
                    value={editingStudent.status}
                    onChange={(e) => setEditingStudent({ ...editingStudent, status: e.target.value as any })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-bold"
                  >
                    <option value="VERIFIED">{t('status.VERIFIED')}</option>
                    <option value="FLAGGED">{t('status.FLAGGED')}</option>
                    <option value="PENDING">{t('status.PENDING')}</option>
                    <option value="REJECTED">{t('status.REJECTED')}</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingStudent(null)}
                  className="px-4 py-2 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded font-semibold cursor-pointer"
                >
                  {t('btn.cancel')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded shadow-sm cursor-pointer"
                >
                  {t('btn.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: EDIT STAFF USER (ASSIGN BUILDING & RESPONSIBILITIES) */}
      {/* ==================================================== */}
      {editingStaff && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-amber-500/40 rounded-2xl p-6 shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <Edit className="w-4 h-4 text-amber-500" />
                <span>{t('staff.editStaff')}</span>
              </h3>
              <button onClick={() => setEditingStaff(null)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditStaffSubmit} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">{language === 'am' ? 'ሙሉ ስም (በእንግሊዝኛ)' : 'Full Name (English)'} *</label>
                  <input
                    type="text"
                    value={editingStaff.name}
                    onChange={(e) => setEditingStaff({ ...editingStaff, name: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">{language === 'am' ? 'ሙሉ ስም (በአማርኛ)' : 'Full Name (Amharic)'}</label>
                  <input
                    type="text"
                    value={editingStaff.amharicName || ''}
                    onChange={(e) => setEditingStaff({ ...editingStaff, amharicName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">Email *</label>
                  <input
                    type="email"
                    value={editingStaff.email}
                    onChange={(e) => setEditingStaff({ ...editingStaff, email: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">Phone</label>
                  <input
                    type="text"
                    value={editingStaff.phone || ''}
                    onChange={(e) => setEditingStaff({ ...editingStaff, phone: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              {/* Assigned Building (For Dormitory Managers) */}
              {editingStaff.role === 'DORMITORY_MANAGER' && (
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                    {t('staff.assignedDorm')} *
                  </label>
                  <select
                    value={editingStaff.assignedDormName || ''}
                    onChange={(e) => setEditingStaff({ ...editingStaff, assignedDormName: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-bold"
                  >
                    {dormitories.map(d => (
                      <option key={d.id} value={d.name}>
                        {language === 'am' ? d.amharicName : d.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Assigned Area / Directorate */}
              {editingStaff.role !== 'DORMITORY_MANAGER' && (
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                    {t('staff.assignedArea')} *
                  </label>
                  <input
                    type="text"
                    value={editingStaff.assignedArea || ''}
                    onChange={(e) => setEditingStaff({ ...editingStaff, assignedArea: e.target.value })}
                    placeholder="e.g. Campus Central Inventory Store"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                  />
                </div>
              )}

              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">{t('table.status')}</label>
                <select
                  value={editingStaff.status || 'ACTIVE'}
                  onChange={(e) => setEditingStaff({ ...editingStaff, status: e.target.value as any })}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-bold"
                >
                  <option value="ACTIVE">{t('status.ACTIVE')}</option>
                  <option value="SUSPENDED">{t('status.SUSPENDED')}</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                  {language === 'am' ? 'የይለፍ ቃል ቀይር (አማራጭ)' : 'Reset Login Password (Optional)'}
                </label>
                <input
                  type="password"
                  minLength={6}
                  placeholder={language === 'am' ? 'ባዶ ይተዉት ካልተቀየረ (ቢያንስ 6 ፊደላት)' : 'Leave blank to keep current (min 6 chars)'}
                  value={editStaffPassword}
                  onChange={(e) => setEditStaffPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white font-mono"
                />
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setEditingStaff(null)}
                  className="px-4 py-2 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded font-semibold cursor-pointer"
                >
                  {t('btn.cancel')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded shadow-sm cursor-pointer"
                >
                  {t('btn.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: ADD STUDENT MANUALLY (EN & AM) */}
      {/* ==================================================== */}
      {showAddStudentModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-cyan-500/40 rounded-2xl p-6 shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <Plus className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
                <span>{t('admin.addStudent')}</span>
              </h3>
              <button onClick={() => setShowAddStudentModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {manualAddError && (
              <div className="p-2.5 bg-red-50 dark:bg-red-950/80 border border-red-300 text-red-700 dark:text-red-300 rounded text-xs">
                {manualAddError}
              </div>
            )}

            <form onSubmit={handleAddStudentSubmit} className="space-y-3 text-xs">
              {/* Student Category Selector */}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                  {language === 'am' ? 'የተማሪ ዓይነት (Student Category)' : 'Student Category'} *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {([
                    { id: 'SENIOR' as StudentCategory, en: 'Senior (WCU ID)', am: 'ነባር ተማሪ' },
                    { id: 'FRESHMAN' as StudentCategory, en: 'Freshman (Entrance)', am: 'ፍሬሽማን (አዲስ)' },
                    { id: 'REMEDIAL' as StudentCategory, en: 'Remedial (Entrance)', am: 'ሪሜዲያል' }
                  ]).map(cat => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setNewStudentCategory(cat.id)}
                      className={`py-2 px-2 rounded-lg font-bold border text-[11px] transition cursor-pointer ${
                        newStudentCategory === cat.id
                          ? 'bg-sky-600 border-sky-500 text-white shadow-sm'
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-sky-50'
                      }`}
                    >
                      {language === 'am' ? cat.am : cat.en}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {newStudentCategory === 'SENIOR' ? (
                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">{t('table.studentId')} *</label>
                    <input
                      type="text"
                      placeholder={`e.g. WCU/${extractBatchYear(newStudentBatch) || '2026'}/0099`}
                      value={newStudentId}
                      onChange={(e) => setNewStudentId(e.target.value.toUpperCase())}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-white font-mono"
                      required
                    />
                  </div>
                ) : (
                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                      {language === 'am' ? 'የመግቢያ መታወቂያ (Entrance ID)' : 'Entrance ID'} *
                    </label>
                    <input
                      type="text"
                      placeholder={newStudentCategory === 'FRESHMAN' ? 'e.g. ENT/2026/1003' : 'e.g. REM/2026/2003'}
                      value={newStudentEntranceId}
                      onChange={(e) => setNewStudentEntranceId(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-sky-400 dark:border-sky-600 rounded text-slate-900 dark:text-white font-mono"
                      required
                    />
                  </div>
                )}
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">{t('table.gender')}</label>
                  <select
                    value={newStudentGender}
                    onChange={(e) => setNewStudentGender(e.target.value as any)}
                    className="w-full px-2 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-white"
                  >
                    <option value="MALE">{t('gender.MALE')}</option>
                    <option value="FEMALE">{t('gender.FEMALE')}</option>
                  </select>
                </div>
              </div>

              {(newStudentCategory === 'FRESHMAN' || newStudentCategory === 'REMEDIAL') && (
                <div className="p-2 rounded-lg bg-sky-50 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800 text-[11px] text-sky-800 dark:text-sky-300">
                  {language === 'am'
                    ? 'ማሳሰቢያ፡ ተማሪው በሙሉ ስምና በመግቢያ መታወቂያ ሲመዘገብ ሲስተሙ በራሱ WCU/batch/**** መታወቂያ ይፈጥራል::'
                    : 'Auto-ID Rule: When this student registers with Full Name & Entrance ID, the system automatically generates their WCU/batch/**** ID.'}
                </div>
              )}

              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">{language === 'am' ? 'ሙሉ ስም (በእንግሊዝኛ)' : 'Full Name (English)'} *</label>
                <input
                  type="text"
                  placeholder="e.g. Kasahun Worku Tola"
                  value={newStudentNameEn}
                  onChange={(e) => setNewStudentNameEn(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">{language === 'am' ? 'ሙሉ ስም (በአማርኛ)' : 'Full Name (Amharic)'} *</label>
                <input
                  type="text"
                  placeholder="e.g. ካሳሁን ወርቁ ቶላ"
                  value={newStudentNameAm}
                  onChange={(e) => setNewStudentNameAm(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-white"
                />
              </div>

              {newStudentCategory === 'SENIOR' && (
                <>
                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">{t('auth.college')} *</label>
                    <select
                      value={newStudentCollege}
                      onChange={(e) => {
                        setNewStudentCollege(e.target.value);
                        const validDepts = departments.filter(d => d.collegeName === e.target.value);
                        setNewStudentDept(validDepts[0]?.name || '');
                      }}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-white"
                      required
                    >
                      <option value="">-- {t('auth.college')} --</option>
                      {colleges.map(c => (
                        <option key={c.id} value={c.name}>
                          {language === 'am' ? c.amharicName : c.name} ({c.code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">{t('auth.department')} *</label>
                    <select
                      value={newStudentDept}
                      onChange={(e) => setNewStudentDept(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-white"
                      required
                    >
                      <option value="">-- {t('auth.department')} --</option>
                      {departments
                        .filter(d => !newStudentCollege || d.collegeName === newStudentCollege)
                        .map(d => (
                          <option key={d.id} value={d.name}>
                            {language === 'am' ? d.amharicName : d.name} ({d.code})
                          </option>
                        ))}
                    </select>
                  </div>
                </>
              )}

              {newStudentCategory === 'SENIOR' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">{t('auth.batch')}</label>
                    <select
                      value={newStudentBatch}
                      onChange={(e) => setNewStudentBatch(e.target.value)}
                      className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-white"
                    >
                      {batches.map(b => <option key={b.id} value={b.name}>{b.name}</option>)}
                    </select>
                  </div>

                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">{t('auth.semester')}</label>
                    <select
                      value={newStudentSemester}
                      onChange={(e) => setNewStudentSemester(e.target.value)}
                      className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-white"
                    >
                      {semesters.map(s => <option key={s.id} value={s.name}>{s.name}</option>)}
                    </select>
                  </div>
                </div>
              )}

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddStudentModal(false)}
                  className="px-4 py-2 bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-300 rounded font-semibold cursor-pointer"
                >
                  {t('btn.cancel')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded shadow-sm cursor-pointer"
                >
                  {t('btn.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: EXCEL (.xlsx/.xls/.csv) BULK UPLOAD */}
      {/* ==================================================== */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 border border-sky-200 dark:border-sky-500/40 rounded-2xl p-6 shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <FileSpreadsheet className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                <span>{language === 'am' ? 'የተማሪዎች ዝርዝር በExcel (.xlsx/.xls/.csv) ጫን' : 'Upload Student Roster (Excel / CSV)'}</span>
              </h3>
              <button
                onClick={() => {
                  setShowUploadModal(false);
                  setUploadFileName('');
                  setUploadParsedRows([]);
                  setUploadParseError('');
                  setUploadSuccessMsg('');
                }}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {uploadSuccessMsg && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-500 rounded-xl text-emerald-800 dark:text-emerald-300 text-xs flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span>{uploadSuccessMsg}</span>
              </div>
            )}

            {uploadParseError && (
              <div className="p-3 bg-red-50 dark:bg-red-950/80 border border-red-300 dark:border-red-500 rounded-xl text-red-700 dark:text-red-300 text-xs flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{uploadParseError}</span>
              </div>
            )}

            {/* Excel File Dropzone */}
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const droppedFile = e.dataTransfer.files?.[0];
                if (droppedFile) handleExcelFileUpload(droppedFile);
              }}
              onClick={() => excelInputRef.current?.click()}
              className="border-2 border-dashed border-sky-300 dark:border-sky-500/50 bg-sky-50/60 dark:bg-sky-950/30 hover:bg-sky-100/70 dark:hover:bg-sky-950/50 rounded-2xl p-6 text-center cursor-pointer transition space-y-2"
            >
              <input
                ref={excelInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleExcelFileUpload(file);
                  e.target.value = '';
                }}
              />
              <div className="mx-auto w-12 h-12 rounded-2xl bg-sky-600 text-white flex items-center justify-center shadow-md shadow-sky-500/25">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                {uploadFileName
                  ? `${language === 'am' ? 'የተመረጠ ፋይል፡' : 'Selected File:'} ${uploadFileName}`
                  : (language === 'am' ? 'የExcel ፋይል (.xlsx / .xls / .csv) እዚህ ይጣሉ ወይም ጠቅ ያድርጉ' : 'Click or Drag & Drop Excel File (.xlsx, .xls, .csv)')}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {language === 'am'
                  ? 'Senior (Student ID) እና Freshman / Remedial (Entrance ID, 16-digit FAN, Phone, Gender) ሁሉንም ይደግፋል::'
                  : 'Supports Senior (Student ID), Freshman & Remedial (Entrance ID, 16-digit FAN, Phone, Gender) sheets.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="text-slate-500 dark:text-slate-400">
                Columns: <span className="font-mono text-sky-700 dark:text-sky-300">Category, Student ID, Entrance ID, National ID / FAN, Full Name, Phone, College, Department, Batch, Semester, Gender</span>
              </div>
              <button
                type="button"
                onClick={downloadExcelTemplate}
                className="px-3 py-1.5 rounded-lg bg-sky-100 hover:bg-sky-200 dark:bg-sky-900/50 dark:hover:bg-sky-800/70 text-sky-800 dark:text-sky-200 font-bold flex items-center space-x-1.5 transition cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{language === 'am' ? 'የExcel ናሙና (.xlsx) አውርድ' : 'Download Excel Template (.xlsx)'}</span>
              </button>
            </div>

            {/* Live Parsed Excel Preview Table */}
            {uploadParsedRows.length > 0 && (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {language === 'am' ? 'የExcel መረጃ ቅድመ-እይታ' : 'Parsed Spreadsheet Preview'}
                  </span>
                  <div className="flex items-center space-x-2">
                    <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 dark:bg-sky-900/60 dark:text-sky-300 font-bold">
                      Total: {uploadParsedRows.length}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-300 font-bold">
                      Ready: {uploadParsedRows.filter(r => !r.isDuplicate).length}
                    </span>
                    {uploadParsedRows.some(r => r.isDuplicate) && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300 font-bold">
                        Duplicates Skipped: {uploadParsedRows.filter(r => r.isDuplicate).length}
                      </span>
                    )}
                  </div>
                </div>
                <div className="max-h-52 overflow-auto rounded-xl border border-sky-200 dark:border-slate-700">
                  <table className="w-full text-left text-[11px]">
                    <thead className="bg-sky-50 dark:bg-slate-950 text-sky-900 dark:text-sky-300 font-mono sticky top-0">
                      <tr>
                        <th className="py-2 px-2.5">Type</th>
                        <th className="py-2 px-2.5">ID / Entrance</th>
                        <th className="py-2 px-2.5">Full Name</th>
                        <th className="py-2 px-2.5">FAN / Phone</th>
                        <th className="py-2 px-2.5">Dept & Gender</th>
                        <th className="py-2 px-2.5">Import</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {uploadParsedRows.map((row) => (
                        <tr key={row.id} className={row.isDuplicate ? 'bg-amber-50/50 dark:bg-amber-950/20 opacity-70' : ''}>
                          <td className="py-1.5 px-2.5 font-mono font-bold text-sky-700 dark:text-sky-300">
                            {row.studentCategory || 'SENIOR'}
                          </td>
                          <td className="py-1.5 px-2.5 font-mono">
                            {row.entranceId || row.studentId}
                          </td>
                          <td className="py-1.5 px-2.5 font-semibold text-slate-900 dark:text-white">
                            {row.fullName}
                          </td>
                          <td className="py-1.5 px-2.5 font-mono text-[10px] text-slate-600 dark:text-slate-400">
                            {row.nationalIdFan || '-'}
                            {row.phone ? ` • ${row.phone}` : ''}
                          </td>
                          <td className="py-1.5 px-2.5 text-slate-600 dark:text-slate-400">
                            {row.departmentName} ({row.gender})
                          </td>
                          <td className="py-1.5 px-2.5">
                            {row.isDuplicate ? (
                              <span className="text-amber-700 dark:text-amber-400 font-bold">Duplicate</span>
                            ) : (
                              <span className="text-emerald-700 dark:text-emerald-400 font-bold">Ready</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Secondary Option: Manual CSV Text Paste */}
            <details className="rounded-xl border border-slate-200 dark:border-slate-800 p-3 bg-slate-50/60 dark:bg-slate-950/40">
              <summary className="text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                {language === 'am' ? 'አማራጭ፡ በጽሑፍ (CSV) ቅርጸት ይለጥፉ' : 'Alternative: Paste Comma-Separated CSV Text Manually'}
              </summary>
              <div className="mt-3 space-y-2">
                <textarea
                  rows={4}
                  value={uploadText}
                  onChange={(e) => setUploadText(e.target.value)}
                  placeholder={`WCU/2026/0050, Ermias Alemu Desta, ኤርሚያስ አለሙ ደስታ, College of Engineering and Technology, Software Engineering, Batch 2026, Semester 1, Male`}
                  className="w-full p-2.5 bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white font-mono focus:outline-none focus:border-sky-500"
                />
                <button
                  type="button"
                  onClick={() => {
                    setUploadFileName('');
                    setUploadParsedRows([]);
                    setUploadText(`WCU/2026/0060, Betelhem Tefera, ቤተልሔም ተፈራ, College of Engineering and Technology, Software Engineering, Batch 2026, Semester 1, Female\nWCU/2026/0061, Kalkidan Bekele, ቃልኪዳን በቀለ, College of Business and Economics, Accounting and Finance, Batch 2026, Semester 1, Female`);
                  }}
                  className="text-xs text-sky-600 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  {language === 'am' ? 'ናሙና CSV ሙላ' : 'Insert Sample CSV Rows'}
                </button>
              </div>
            </details>

            <div className="flex justify-end items-center space-x-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowUploadModal(false);
                  setUploadFileName('');
                  setUploadParsedRows([]);
                  setUploadParseError('');
                  setUploadSuccessMsg('');
                }}
                className="px-4 py-2 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-semibold cursor-pointer"
              >
                {t('btn.cancel')}
              </button>
              <button
                type="button"
                onClick={handleBulkUpload}
                className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white font-bold rounded-lg text-xs shadow-sm flex items-center space-x-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>
                  {uploadParsedRows.length > 0
                    ? (language === 'am'
                        ? `${uploadParsedRows.filter(r => !r.isDuplicate).length} ተማሪዎችን አስገባ`
                        : `Import ${uploadParsedRows.filter(r => !r.isDuplicate).length} Student(s)`)
                    : (language === 'am' ? 'መረጃውን አስገባ' : 'Import Records')}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: ADD STAFF USER (PHOTO & PHONE MANDATORY)       */}
      {/* ==================================================== */}
      {showAddStaffModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-amber-500/40 rounded-2xl p-6 shadow-2xl space-y-4 animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <UserPlus className="w-4 h-4 text-amber-500" />
                <span>{t('admin.addStaff')}</span>
              </h3>
              <button onClick={() => setShowAddStaffModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            {staffSuccessMsg && (
              <div className="p-3 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 text-emerald-800 dark:text-emerald-300 text-xs rounded-xl flex items-center space-x-2">
                <CheckCircle className="w-4 h-4 text-emerald-600" />
                <span>{staffSuccessMsg}</span>
              </div>
            )}

            {staffPhotoError && (
              <div className="p-3 bg-red-50 dark:bg-red-950/80 border border-red-300 text-red-800 dark:text-red-300 text-xs rounded-xl flex items-center space-x-2">
                <AlertTriangle className="w-4 h-4 text-red-600" />
                <span>{staffPhotoError}</span>
              </div>
            )}

            <form onSubmit={handleAddStaffSubmit} className="space-y-3.5 text-xs">
              {/* Mandatory Staff Photo Upload */}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1.5 font-bold">
                  {language === 'am' ? 'የሰራተኛው የፕሮፋይል ፎቶ (ግዴታ)' : 'Staff Profile Photo (Mandatory)'} *
                </label>
                <input
                  type="file"
                  ref={staffPhotoInputRef}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onloadend = () => {
                        setStaffPhoto(reader.result as string);
                        setStaffPhotoError('');
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                  accept="image/*"
                  className="hidden"
                />

                <div className="flex items-center space-x-3.5">
                  <div className="w-16 h-16 rounded-xl border-2 border-dashed border-amber-400 dark:border-amber-500 overflow-hidden bg-slate-50 dark:bg-slate-950 flex items-center justify-center shrink-0">
                    {staffPhoto ? (
                      <img src={staffPhoto} alt="Staff Preview" className="w-full h-full object-cover" />
                    ) : (
                      <Camera className="w-6 h-6 text-slate-400" />
                    )}
                  </div>

                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => staffPhotoInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center space-x-1.5 cursor-pointer transition shadow-sm"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{language === 'am' ? 'ፎቶ ምረጥ / ጫን *' : 'Upload Staff Photo *'}</span>
                    </button>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      {staffPhoto ? (language === 'am' ? 'ፎቶ ተመርጧል ✔' : 'Photo selected ✔') : (language === 'am' ? 'ፎቶ መጫን ግዴታ ነው' : 'Mandatory staff identification photo')}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">{language === 'am' ? 'ሙሉ ስም (በእንግሊዝኛ)' : 'Staff Full Name (English)'} *</label>
                <input
                  type="text"
                  placeholder="e.g. Proctor Almaz Negash"
                  value={staffName}
                  onChange={(e) => setStaffName(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">{language === 'am' ? 'ሙሉ ስም (በአማርኛ)' : 'Staff Full Name (Amharic)'} *</label>
                <input
                  type="text"
                  placeholder="e.g. ፕሮክተር አልማዝ ነጋሽ"
                  value={staffNameAm}
                  onChange={(e) => setStaffNameAm(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">Official Email *</label>
                <input
                  type="email"
                  placeholder="e.g. almaz.n@wachemo.edu.et"
                  value={staffEmail}
                  onChange={(e) => setStaffEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                  required
                />
              </div>

              {/* Mandatory Phone Number */}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                  {language === 'am' ? 'ስልክ ቁጥር (ግዴታ)' : 'Phone Number (Mandatory)'} *
                </label>
                <input
                  type="text"
                  placeholder="+251 911 234567"
                  value={staffPhone}
                  onChange={(e) => setStaffPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                  required
                />
              </div>

              {/* Mandatory Staff Login Password */}
              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                  {language === 'am' ? 'የመግቢያ ይለፍ ቃል (Password - ግዴታ)' : 'Account Login Password (Mandatory)'} *
                </label>
                <div className="relative">
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type={showStaffPassword ? 'text' : 'password'}
                    minLength={6}
                    placeholder={language === 'am' ? 'ቢያንስ 6 ፊደላት ወይም ቁጥሮች' : 'Minimum 6 characters'}
                    value={staffPassword}
                    onChange={(e) => setStaffPassword(e.target.value)}
                    className="w-full pl-9 pr-9 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowStaffPassword(prev => !prev)}
                    className="absolute right-2.5 top-2 text-slate-400 hover:text-sky-600 dark:hover:text-sky-400 cursor-pointer"
                  >
                    {showStaffPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">{t('nav.role')} *</label>
                <select
                  value={staffRole}
                  onChange={(e) => setStaffRole(e.target.value as any)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-semibold"
                >
                  <option value="DORMITORY_MANAGER">{t('role.DORMITORY_MANAGER')}</option>
                  <option value="ACCOMMODATION_OFFICER">{t('role.ACCOMMODATION_OFFICER')}</option>
                  <option value="PROPERTY_MANAGER">{t('role.PROPERTY_MANAGER')}</option>
                  <option value="MAINTENANCE_STAFF">{t('role.MAINTENANCE_STAFF')}</option>
                </select>
              </div>

              {staffRole === 'DORMITORY_MANAGER' && (
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">{t('staff.assignedDorm')} *</label>
                  <select
                    value={staffAssignedDorm}
                    onChange={(e) => setStaffAssignedDorm(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold"
                  >
                    {dormitories.map(d => (
                      <option key={d.id} value={d.name}>
                        {language === 'am' ? d.amharicName : d.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {staffRole !== 'DORMITORY_MANAGER' && (
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">{t('staff.assignedArea')} *</label>
                  <input
                    type="text"
                    value={staffAssignedArea}
                    onChange={(e) => setStaffAssignedArea(e.target.value)}
                    placeholder="e.g. Central Accommodation Unit"
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
              )}

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddStaffModal(false)}
                  className="px-4 py-2 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-semibold cursor-pointer"
                >
                  {t('btn.cancel')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl shadow-sm cursor-pointer"
                >
                  Create Staff Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: ADD DORMITORY BLOCK                           */}
      {/* ==================================================== */}
      {showAddDormModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-blue-500/40 rounded-2xl p-6 shadow-2xl space-y-4 animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                <Bed className="w-5 h-5 text-amber-500" />
                <span>{language === 'am' ? 'አዲስ የተማሪዎች ማደሪያ ብሎክ መዝግብ' : 'Add New Dormitory Residential Block'}</span>
              </h3>
              <button onClick={() => setShowAddDormModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddDormSubmit} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                    {language === 'am' ? 'የብሎክ ስም (እንግሊዝኛ) *' : 'Block Name (English) *'}
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Block 48 - Aba Jifar Hall"
                    value={newDormNameEn}
                    onChange={(e) => setNewDormNameEn(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                    {language === 'am' ? 'የብሎክ ስም (አማርኛ) *' : 'Block Name (Amharic) *'}
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. ብሎክ 48 - አባ ጅፋር አዳራሽ"
                    value={newDormNameAm}
                    onChange={(e) => setNewDormNameAm(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                    {language === 'am' ? 'የብሎክ ቁጥር *' : 'Block Number *'}
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Block 48"
                    value={newDormBlockNum}
                    onChange={(e) => setNewDormBlockNum(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                    {language === 'am' ? 'የጾታ ዓይነት *' : 'Gender Type *'}
                  </label>
                  <select
                    value={newDormGender}
                    onChange={(e) => setNewDormGender(e.target.value as any)}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-bold"
                  >
                    <option value="MALE">{language === 'am' ? 'ወንድ (MALE)' : 'Men (MALE)'}</option>
                    <option value="FEMALE">{language === 'am' ? 'ሴት (FEMALE)' : 'Women (FEMALE)'}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                    {language === 'am' ? 'ጠቅላላ ወለሎች' : 'Floors'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={newDormFloors}
                    onChange={(e) => setNewDormFloors(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                    {language === 'am' ? 'ጠቅላላ ክፍሎች' : 'Rooms'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={newDormRooms}
                    onChange={(e) => setNewDormRooms(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                    {language === 'am' ? 'ጠቅላላ አልጋዎች' : 'Total Beds'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={newDormBeds}
                    onChange={(e) => setNewDormBeds(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                  {language === 'am' ? 'ኃላፊ ፕሮክተር / አስተዳዳሪ ስም' : 'Assigned Proctor / Manager Name'}
                </label>
                <input
                  type="text"
                  placeholder="e.g. Proctor Yohannes Haile"
                  value={newDormProctor}
                  onChange={(e) => setNewDormProctor(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-slate-700 dark:text-slate-300 mb-1 font-bold">
                  {language === 'am' ? 'የህንፃ ፎቶ' : 'Block Campus Photo'}
                </label>
                <select
                  value={newDormImage}
                  onChange={(e) => setNewDormImage(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono text-xs"
                >
                  <option value="/assets/images/dormitory_blocks.jpg">Dormitory Blocks (Standard)</option>
                  <option value="/assets/images/campus_gate.jpg">Campus Gate Block View</option>
                  <option value="/assets/images/campus_fountain.jpg">Central Plaza Block View</option>
                  <option value="/assets/images/campus_aerial.jpg">Campus Aerial Block View</option>
                  <option value="/assets/images/graduation_ceremony.jpg">Academic Quad Block View</option>
                </select>
              </div>

              <div className="flex justify-end space-x-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAddDormModal(false)}
                  className="px-4 py-2 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl font-semibold cursor-pointer"
                >
                  {t('btn.cancel')}
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-xl shadow-sm cursor-pointer"
                >
                  {language === 'am' ? 'ብሎኩን መዝግብ' : 'Register Dormitory Block'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* MODAL: FLAG DISCREPANCY & REOPEN TICKET              */}
      {/* ==================================================== */}
      {showDiscrepancyModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-red-300 dark:border-red-500/40 rounded-2xl p-6 shadow-2xl space-y-4 animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
              <h3 className="text-base font-bold text-red-600 dark:text-red-400 flex items-center space-x-2">
                <AlertTriangle className="w-5 h-5" />
                <span>{language === 'am' ? 'የጥገና ግድፈት መመዝገቢያ' : 'Flag Repair Discrepancy'}</span>
              </h3>
              <button onClick={() => setShowDiscrepancyModal(false)} className="text-slate-400 hover:text-slate-600 dark:hover:text-white cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400">
              {language === 'am'
                ? 'በተማሪው ሪፖርትና በቴክኒሻኑ ስራ መካከል የተገኘውን ግድፈት ይግለጹ:: ቲኬቱ ወደ "በሂደት ላይ" ተመልሶ ለጥገና ሰራተኛው ይላካል::'
                : 'State the discrepancy between student complaint and technician notes. The ticket will be reopened to IN_PROGRESS for rectification.'}
            </p>

            <textarea
              rows={4}
              value={discrepancyNote}
              onChange={(e) => setDiscrepancyNote(e.target.value)}
              placeholder={language === 'am' ? 'ምሳሌ፡ ተማሪው ችግሩ እንዳልተፈታ አመልክቷል፣ የተለወጠው ቱቦ አሁንም ያፈሳል...' : 'e.g. Student reported the leak continues after repair. Seal was improperly seated. Needs re-inspection.'}
              className="w-full p-3 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-xs text-slate-900 dark:text-white focus:outline-none focus:border-red-500"
              required
            />

            <div className="flex justify-end space-x-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowDiscrepancyModal(false)}
                className="px-4 py-2 bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-semibold cursor-pointer"
              >
                {t('btn.cancel')}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!discrepancyNote.trim()) return;
                  if (discrepancyTicketId) {
                    adminAuditComplaint(discrepancyTicketId, 'DISCREPANCY_FLAGGED', discrepancyNote.trim());
                    showToast(language === 'am' ? 'ግድፈት ተመዝግቧል፣ ቲኬቱ ድጋሚ እንዲሰራ ተልኳል!' : 'Discrepancy logged! Ticket reopened for repair.');
                  }
                  setShowDiscrepancyModal(false);
                }}
                className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white font-bold rounded-xl text-xs shadow-sm cursor-pointer"
              >
                {language === 'am' ? 'ግድፈት መዝግብና ድጋሚ ላክ' : 'Flag & Reopen Ticket'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================== */}
      {/* ENLARGED DEFECT PHOTO PREVIEW MODAL                  */}
      {/* ==================================================== */}
      {previewDefectPhoto && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
          onClick={() => setPreviewDefectPhoto(null)}
        >
          <div className="relative max-w-2xl max-h-[85vh] bg-slate-950 rounded-2xl overflow-hidden border border-white/20 shadow-2xl p-2" onClick={(e) => e.stopPropagation()}>
            <img src={previewDefectPhoto} alt="Enlarged Defect" className="max-w-full max-h-[75vh] object-contain rounded-xl" />
            <button
              onClick={() => setPreviewDefectPhoto(null)}
              className="absolute top-4 right-4 p-2 bg-black/70 hover:bg-black text-white rounded-full transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}
      </div>
    </DashboardLayout>
  );
};
