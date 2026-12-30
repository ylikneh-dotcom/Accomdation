import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  User,
  UserRole,
  StudentCategory,
  OfficialStudentRecord,
  College,
  Department,
  Batch,
  Semester,
  Dormitory,
  Room,
  AccommodationApplication,
  Property,
  MaintenanceComplaint,
  SystemAuditLog,
  SystemNotification,
  EmailChangeRequest
} from '../types';
import {
  INITIAL_USERS,
  INITIAL_OFFICIAL_STUDENTS,
  INITIAL_COLLEGES,
  INITIAL_DEPARTMENTS,
  INITIAL_BATCHES,
  INITIAL_SEMESTERS,
  INITIAL_DORMITORIES,
  INITIAL_ROOMS,
  INITIAL_APPLICATIONS,
  INITIAL_PROPERTIES,
  INITIAL_MAINTENANCE_COMPLAINTS,
  INITIAL_AUDIT_LOGS
} from '../services/mockData';

interface VerificationResult {
  success: boolean;
  message: string;
  matchedRecord?: OfficialStudentRecord;
  generatedStudentId?: string;
  flagReason?: string;
}

export const extractBatchYear = (batch?: string): string => {
  const m = String(batch || '').match(/\b(20\d{2})\b/);
  return m ? m[1] : '';
};

export const alignStudentIdWithBatch = (studentId?: string, batch?: string): string => {
  const cleanId = String(studentId || '').trim().toUpperCase();
  if (!cleanId || cleanId === 'PENDING-ID') return cleanId || 'PENDING-ID';
  const batchYear = extractBatchYear(batch);
  // Matches WCU/2024/0001, WCU/2024/001, and legacy WU/2024/001
  const m = cleanId.match(/^(?:WCU|WU)\/(\d{4})\/([A-Z0-9]{1,6})$/i);
  if (m) {
    const targetYear = batchYear || m[1];
    const seq = m[2].toUpperCase();
    const paddedSeq = seq.length < 4 ? seq.padStart(4, '0') : seq;
    return `WCU/${targetYear}/${paddedSeq}`;
  }
  return cleanId;
};

export const isStudentIdMatchingBatch = (studentId?: string, batch?: string): boolean => {
  const cleanId = String(studentId || '').trim().toUpperCase();
  if (!cleanId || cleanId === 'PENDING-ID') return true;
  const batchYear = extractBatchYear(batch);
  if (!batchYear) return true;
  const m = cleanId.match(/^WCU\/(\d{4})\/([A-Z0-9]{4})$/i);
  if (!m) return false;
  return m[1] === batchYear;
};

export const isValidEthiopianMobilePhone = (phone?: string): boolean => {
  const trimmed = String(phone || '').trim();
  // Strictly +251 9* *** **** (optional single spaces after +251, 9*, ***) OR 9******** (exact 9 digits starting with 9)
  return /^(?:\+251\s?9\d\s?\d{3}\s?\d{4}|9\d{8})$/.test(trimmed);
};

interface TempIdDispatchResult {
  success: boolean;
  smtpConfigured?: boolean;
  deliveryMode?: 'SMTP';
  message: string;
  flagReason?: string;
}

interface LoginResult {
  success: boolean;
  message?: string;
  requiresTempIdVerification?: boolean;
  requiresLoginEmailOtp?: boolean;
  requiresAccountChoice?: boolean;
  matchingAccounts?: User[];
  pendingUser?: User;
}

interface AuthContextType {
  currentUser: User | null;
  role: UserRole | null;
  setCurrentUser: (user: User | null) => void;
  login: (identifier: string, password?: string) => LoginResult;
  logout: () => void;
  switchRole: (role: UserRole) => void;

  // Email Temporary ID & Verification Actions (delivered strictly to Gmail/Email Inbox)
  sendTemporaryIdToEmail: (email: string, recipientName: string, purpose: 'STUDENT_REGISTER' | 'STUDENT_LOGIN' | 'STAFF_LOGIN' | 'STAFF_INVITE' | 'CHANGE_PASSWORD' | 'CHANGE_EMAIL') => Promise<TempIdDispatchResult>;
  verifyTemporaryIdCode: (email: string, tempId: string) => Promise<{ success: boolean; message: string }>;
  verifyStudentLoginOtp: (params: { userId: string; code: string }) => Promise<{ success: boolean; message: string; user?: User }>;
  verifyUserLoginOtp: (params: { userId: string; code: string; pendingUser?: User }) => Promise<{ success: boolean; message: string; user?: User }>;
  loginWithServerCheck: (identifier: string, password: string) => Promise<LoginResult>;
  validateStudentForEmailTempId: (data: {
    studentCategory?: StudentCategory;
    studentId: string;
    entranceId?: string;
    nationalIdFan?: string;
    fullName: string;
    email: string;
    collegeName: string;
    departmentName: string;
    batch: string;
    semester: string;
  }) => Promise<TempIdDispatchResult>;
  verifyStaffTempIdAndActivate: (params: {
    userId: string;
    tempId: string;
    newEmail?: string;
    newPassword?: string;
  }) => Promise<{ success: boolean; message: string; user?: User; pendingAdminApproval?: boolean }>;
  changeCredentialsByEmail: (params: {
    currentEmail: string;
    tempId: string;
    newEmail?: string;
    newPassword?: string;
  }) => Promise<{ success: boolean; message: string; pendingAdminApproval?: boolean }>;

  // Real-Time Notifications & Staff Email Change Approvals
  notifications: SystemNotification[];
  emailChangeRequests: EmailChangeRequest[];
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  reviewEmailChangeRequest: (id: string, decision: 'APPROVE' | 'REJECT', adminNotes?: string) => Promise<{ success: boolean; message: string }>;
  refreshFromServer: () => Promise<void>;
  serverOnline: boolean;

  // Verification & Registration
  officialStudents: OfficialStudentRecord[];
  verifyStudentSelfAgainstAdminFile: (data: {
    studentCategory?: StudentCategory;
    studentId: string;
    entranceId?: string;
    nationalIdFan?: string;
    fullName: string;
    collegeName: string;
    departmentName: string;
    batch: string;
    semester: string;
  }) => VerificationResult;
  alignAllStudentIdsToBatch: () => number;
  registerAndVerifyStudent: (data: {
    studentCategory?: StudentCategory;
    studentId: string;
    entranceId?: string;
    nationalIdFan?: string;
    fullName: string;
    email?: string;
    temporaryId?: string;
    phone?: string;
    collegeName: string;
    departmentName: string;
    batch: string;
    semester: string;
    password: string;
    avatar?: string;
    photo?: string;
  }) => VerificationResult;
  updateUserProfileAvatar: (avatarUrl: string) => void;
  generateStudentIdCardOnce: () => { success: boolean; message: string; user?: User };

  // Admin Data Management
  colleges: College[];
  departments: Department[];
  batches: Batch[];
  semesters: Semester[];
  dormitories: Dormitory[];
  rooms: Room[];
  applications: AccommodationApplication[];
  properties: Property[];
  complaints: MaintenanceComplaint[];
  auditLogs: SystemAuditLog[];
  allUsers: User[];

  // Admin Actions
  addOfficialStudentsBulk: (newRecords: OfficialStudentRecord[]) => void;
  addOfficialStudentSingle: (record: Omit<OfficialStudentRecord, 'id' | 'uploadedAt' | 'isRegistered'>) => void;
  updateOfficialStudentStatus: (id: string, status: OfficialStudentRecord['status']) => void;
  updateOfficialStudentRecord: (id: string, updated: Partial<OfficialStudentRecord>) => void;
  deleteOfficialStudent: (id: string) => void;

  // Academic Structure Actions
  addCollege: (college: Omit<College, 'id'>) => void;
  updateCollege: (id: string, updated: Partial<College>) => { success: boolean; message: string };
  deleteCollege: (id: string) => { success: boolean; message: string };
  addDepartment: (dept: Omit<Department, 'id'>) => void;
  updateDepartment: (id: string, updated: Partial<Department>) => { success: boolean; message: string };
  deleteDepartment: (id: string) => { success: boolean; message: string };

  // Staff Actions (Admin can add and control all staff)
  addStaffUser: (user: Omit<User, 'id' | 'status'>) => { user: User; dispatchPromise: Promise<TempIdDispatchResult> };
  updateStaffUser: (id: string, updated: Partial<User>) => void;

  // Accommodation Actions
  applyForAccommodation: (application: Omit<AccommodationApplication, 'id' | 'appliedDate' | 'status'>) => void;
  allocateBed: (applicationId: string, dormName: string, roomNumber: string, bedNumber: string) => void;
  runAiAutoAllocation: () => { count: number; message: string };

  // Dormitory Management Actions
  addDormitory: (dorm: Omit<Dormitory, 'id'>) => void;
  deleteDormitory: (id: string) => { success: boolean; message: string };

  // Maintenance Actions
  submitComplaint: (complaint: Omit<MaintenanceComplaint, 'id' | 'ticketNumber' | 'createdAt' | 'status'>) => MaintenanceComplaint;
  updateComplaintStatus: (id: string, status: MaintenanceComplaint['status'], repairNotes?: string) => void;
  acknowledgeComplaintAsDorm: (id: string, note?: string) => void;
  verifyComplaintAsStudent: (id: string, decision: 'VERIFIED' | 'REOPENED', note?: string) => void;
  adminAuditComplaint: (id: string, status: 'VERIFIED_OK' | 'DISCREPANCY_FLAGGED', notes: string) => void;

  // Property Actions
  addProperty: (property: Omit<Property, 'id'>) => void;
  updatePropertyCondition: (id: string, condition: Property['condition']) => void;
  transferProperty: (id: string, newBuilding: string, newRoom: string) => void;
}

const ORIGINAL_STAFF_USERNAMES: Record<string, string> = {
  'user-admin': 'admin@wachemo.edu.et',
  'user-dorm-mgr': 'dorm.mgr@wachemo.edu.et',
  'user-accom-off': 'accommodation@wachemo.edu.et',
  'user-prop-mgr': 'property@wachemo.edu.et',
  'user-maint-staff': 'maintenance@wachemo.edu.et',
};

const normalizeUserRecord = (u: User): User => {
  const origEmail = u.id ? ORIGINAL_STAFF_USERNAMES[u.id] : undefined;
  if (origEmail) {
    return {
      ...u,
      email: origEmail,
      verificationEmail: u.verificationEmail || 'ylikneh@gmail.com',
    };
  }
  if (String(u.email || '').trim().toLowerCase() === 'abebe.wu@wachemo.edu.et') {
    return { ...u, email: 'abebe.wcu@wachemo.edu.et' };
  }
  return u;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Load or initialize state from localStorage (with automatic WCU/<batch>/**** healing)
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('wu_current_user');
    if (!saved) return null;
    const parsed: User = normalizeUserRecord(JSON.parse(saved));
    if (parsed.role === 'STUDENT' && parsed.studentId && parsed.batch) {
      return { ...parsed, studentId: alignStudentIdWithBatch(parsed.studentId, parsed.batch) };
    }
    return parsed;
  });

  const [officialStudents, setOfficialStudents] = useState<OfficialStudentRecord[]>(() => {
    const saved = localStorage.getItem('wu_official_students');
    const seedById = new Map(INITIAL_OFFICIAL_STUDENTS.map(s => [s.id, s]));
    const normalizeList = (list: OfficialStudentRecord[]) =>
      list.map(s => {
        const seed = seedById.get(s.id);
        const hasMojibake = s.amharicName && /á[Š‹ŒŽ‘’“”•–—˜™š›œžŸ\u0080-\u00BF]/.test(s.amharicName);
        return {
          ...s,
          amharicName: hasMojibake && seed?.amharicName ? seed.amharicName : s.amharicName,
          studentId: alignStudentIdWithBatch(s.studentId, s.batch)
        };
      });
    if (!saved) return normalizeList(INITIAL_OFFICIAL_STUDENTS);
    const parsed: OfficialStudentRecord[] = JSON.parse(saved);
    const existingIds = new Set(parsed.map(s => s.id));
    const missingSeeds = INITIAL_OFFICIAL_STUDENTS.filter(s => !existingIds.has(s.id));
    return normalizeList(missingSeeds.length > 0 ? [...parsed, ...missingSeeds] : parsed);
  });

  const [colleges, setColleges] = useState<College[]>(() => {
    const saved = localStorage.getItem('wu_colleges');
    const list: College[] = saved ? JSON.parse(saved) : INITIAL_COLLEGES;
    const seedById = new Map(INITIAL_COLLEGES.map(c => [c.id, c]));
    return list.map(c => {
      const seed = seedById.get(c.id);
      const hasMojibake = c.amharicName && /á[Š‹ŒŽ‘’“”•–—˜™š›œžŸ\u0080-\u00BF]/.test(c.amharicName);
      return hasMojibake && seed ? { ...c, amharicName: seed.amharicName } : c;
    });
  });

  const [departments, setDepartments] = useState<Department[]>(() => {
    const saved = localStorage.getItem('wu_departments');
    const list: Department[] = saved ? JSON.parse(saved) : INITIAL_DEPARTMENTS;
    const seedById = new Map(INITIAL_DEPARTMENTS.map(d => [d.id, d]));
    return list.map(d => {
      const seed = seedById.get(d.id);
      const hasMojibake = d.amharicName && /á[Š‹ŒŽ‘’“”•–—˜™š›œžŸ\u0080-\u00BF]/.test(d.amharicName);
      return hasMojibake && seed ? { ...d, amharicName: seed.amharicName } : d;
    });
  });

  const [batches] = useState<Batch[]>(INITIAL_BATCHES);
  const [semesters] = useState<Semester[]>(INITIAL_SEMESTERS);

  const [dormitories, setDormitories] = useState<Dormitory[]>(() => {
    const saved = localStorage.getItem('wu_dormitories');
    const list: Dormitory[] = saved ? JSON.parse(saved) : INITIAL_DORMITORIES;
    const seedById = new Map(INITIAL_DORMITORIES.map(d => [d.id, d]));
    return list.map(d => {
      const seed = seedById.get(d.id);
      const hasMojibake = d.amharicName && /á[Š‹ŒŽ‘’“”•–—˜™š›œžŸ\u0080-\u00BF]/.test(d.amharicName);
      return hasMojibake && seed ? { ...d, amharicName: seed.amharicName } : d;
    });
  });

  const [rooms, setRooms] = useState<Room[]>(() => {
    const saved = localStorage.getItem('wu_rooms');
    const list: Room[] = saved ? JSON.parse(saved) : INITIAL_ROOMS;
    return list.map(r => ({
      ...r,
      beds: r.beds.map(b =>
        b.studentId && b.studentBatch
          ? { ...b, studentId: alignStudentIdWithBatch(b.studentId, b.studentBatch) }
          : b
      )
    }));
  });

  const [applications, setApplications] = useState<AccommodationApplication[]>(() => {
    const saved = localStorage.getItem('wu_applications');
    const list: AccommodationApplication[] = saved ? JSON.parse(saved) : INITIAL_APPLICATIONS;
    return list.map(a => ({
      ...a,
      studentId: alignStudentIdWithBatch(a.studentId, a.batch),
      studentIdNumber: alignStudentIdWithBatch(a.studentIdNumber, a.batch)
    }));
  });

  const [properties, setProperties] = useState<Property[]>(() => {
    const saved = localStorage.getItem('wu_properties');
    if (!saved) return INITIAL_PROPERTIES;
    const parsed: Property[] = JSON.parse(saved);
    const seedMap = new Map(INITIAL_PROPERTIES.map(p => [p.id, p]));
    return parsed.map(item => {
      const seed = seedMap.get(item.id);
      const propertyCode = item.propertyCode ? item.propertyCode.replace(/^WU-/i, 'WCU-') : item.propertyCode;
      const serialNumber = item.serialNumber ? item.serialNumber.replace(/-WU-/gi, '-WCU-') : item.serialNumber;
      const base = { ...item, propertyCode, serialNumber };
      if (seed && !base.imageUrl && (!base.images || base.images.length === 0)) {
        return { ...base, imageUrl: seed.imageUrl, images: seed.images };
      }
      return base;
    });
  });

  const [complaints, setComplaints] = useState<MaintenanceComplaint[]>(() => {
    const saved = localStorage.getItem('wu_complaints');
    const list: MaintenanceComplaint[] = saved ? JSON.parse(saved) : INITIAL_MAINTENANCE_COMPLAINTS;
    return list.map(c => ({
      ...c,
      ticketNumber: c.ticketNumber ? c.ticketNumber.replace(/^WU-/i, 'WCU-') : c.ticketNumber,
      studentId: c.studentId ? alignStudentIdWithBatch(c.studentId) : c.studentId
    }));
  });

  const [auditLogs, setAuditLogs] = useState<SystemAuditLog[]>(() => {
    const saved = localStorage.getItem('wu_audit_logs');
    const list: SystemAuditLog[] = saved ? JSON.parse(saved) : INITIAL_AUDIT_LOGS;
    return list.map(l => ({
      ...l,
      details: l.details ? l.details.replace(/\bwu_batch2024_admissions\.xlsx\b/gi, 'wcu_batch2024_admissions.xlsx') : l.details
    }));
  });

  const [allUsers, setAllUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem('wu_all_users');
    const list: User[] = saved ? JSON.parse(saved) : INITIAL_USERS;
    return list.map(raw => {
      const u = normalizeUserRecord(raw);
      return u.role === 'STUDENT' && u.studentId && u.batch
        ? { ...u, studentId: alignStudentIdWithBatch(u.studentId, u.batch) }
        : u;
    });
  });

  // Real-time notifications (NO sample placeholders — strictly from server events!)
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [emailChangeRequests, setEmailChangeRequests] = useState<EmailChangeRequest[]>([]);
  const [serverOnline, setServerOnline] = useState<boolean>(false);

  // Use VITE_API_URL in production (e.g., Vercel frontend -> Render/Railway HTTPS backend).
  // In local dev/LAN, relative '/api' automatically proxies through Vite :3000 to host backend :5000.
  const BACKEND_API = String((import.meta as any).env?.VITE_API_URL || '').replace(/\/+$/, '');
  const isRemoteStaticHostWithoutApi =
    !BACKEND_API &&
    typeof window !== 'undefined' &&
    window.location.hostname.endsWith('.vercel.app');

  const sendTemporaryIdToEmail = async (
    email: string,
    recipientName: string,
    purpose: 'STUDENT_REGISTER' | 'STUDENT_LOGIN' | 'STAFF_LOGIN' | 'STAFF_INVITE' | 'CHANGE_PASSWORD' | 'CHANGE_EMAIL'
  ): Promise<TempIdDispatchResult> => {
    const cleanEmail = email.trim().toLowerCase();

    try {
      const res = await fetch(`${BACKEND_API}/api/auth/send-temp-id`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, recipientName, purpose }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        return {
          success: false,
          smtpConfigured: false,
          message: isRemoteStaticHostWithoutApi
            ? 'Vercel is hosting only the frontend — no backend API is connected (missing VITE_API_URL). Deploy backend/ to Render or Railway with Gmail SMTP, set VITE_API_URL in Vercel Environment Variables, and redeploy.'
            : 'Email server returned an invalid response (HTML instead of JSON). Confirm the backend is running on port 5000.'
        };
      }
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        logAudit('TEMP_ID_EMAILED', `Sent Temporary ID strictly to Gmail/email ${cleanEmail} for ${purpose} [SMTP].`);
        return {
          success: true,
          smtpConfigured: true,
          deliveryMode: 'SMTP',
          message: data.message || `Temporary ID sent to ${cleanEmail}. Check your Gmail inbox.`
        };
      }
      return {
        success: false,
        smtpConfigured: data?.smtpConfigured,
        message: data?.error || 'Could not send Temporary ID to Gmail. Check Admin SMTP settings.'
      };
    } catch {
      return {
        success: false,
        message: isRemoteStaticHostWithoutApi
          ? 'This Vercel deployment is missing VITE_API_URL. Vercel only hosts the frontend — deploy the backend (Render/Railway) with Gmail SMTP and set VITE_API_URL in Vercel Project Settings → Environment Variables, then redeploy.'
          : 'Cannot reach the Wachemo server email service right now. Please confirm the host server is running and connected to the same network.'
      };
    }
  };

  const verifyTemporaryIdCode = async (email: string, tempId: string): Promise<{ success: boolean; message: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    const cleanCode = tempId.trim().toUpperCase();
    if (!cleanEmail || !cleanCode) {
      return { success: false, message: 'Email and Temporary ID are required.' };
    }

    try {
      const res = await fetch(`${BACKEND_API}/api/auth/verify-temp-id`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, tempId: cleanCode }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success) {
        return { success: true, message: data.message || 'Email verified successfully.' };
      }
      return {
        success: false,
        message: data?.error || 'Temporary ID does not match the code sent to your Gmail account.'
      };
    } catch {
      return {
        success: false,
        message: 'Cannot reach the Wachemo verification server. Confirm the host server is running.'
      };
    }
  };

  const syncPostgres = (path: string, method: 'POST' | 'PATCH' | 'DELETE', body?: unknown) => {
    void fetch(`${BACKEND_API}${path}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }).catch(() => {
      // Backend temporarily unreachable; local cache stays intact
    });
  };

  const syncCollectionToServer = (collection: string, items: unknown[]) => {
    syncPostgres('/api/sync/collection', 'POST', { collection, items });
  };

  const refreshFromServer = async () => {
    try {
      const res = await fetch(`${BACKEND_API}/api/bootstrap`);
      if (!res.ok) return;
      const data = await res.json();
      if (!data || (data.source !== 'PostgreSQL' && data.source !== 'SHARED_STORE')) return;
      setServerOnline(true);
      if (Array.isArray(data.colleges) && data.colleges.length > 0) setColleges(data.colleges);
      if (Array.isArray(data.departments) && data.departments.length > 0) setDepartments(data.departments);
      if (Array.isArray(data.officialStudents) && data.officialStudents.length > 0) {
        setOfficialStudents((data.officialStudents as OfficialStudentRecord[]).map(s => ({
          ...s,
          studentId: alignStudentIdWithBatch(s.studentId, s.batch)
        })));
      }
      if (Array.isArray(data.allUsers) && data.allUsers.length > 0) {
        const cleaned = (data.allUsers as User[]).map(raw => {
          const u = normalizeUserRecord(raw);
          return u.role === 'STUDENT' && u.studentId && u.batch
            ? { ...u, studentId: alignStudentIdWithBatch(u.studentId, u.batch) }
            : u;
        });
        setAllUsers(cleaned);
        setCurrentUser(prev => {
          if (!prev) return prev;
          const fresh = cleaned.find(u => u.id === prev.id);
          return fresh ? { ...prev, ...fresh } : prev;
        });
      }
      if (Array.isArray(data.dormitories) && data.dormitories.length > 0) setDormitories(data.dormitories);
      if (Array.isArray(data.rooms) && data.rooms.length > 0) {
        setRooms((data.rooms as Room[]).map(r => ({
          ...r,
          beds: r.beds.map(b =>
            b.studentId && b.studentBatch
              ? { ...b, studentId: alignStudentIdWithBatch(b.studentId, b.studentBatch) }
              : b
          )
        })));
      }
      if (Array.isArray(data.applications)) {
        setApplications((data.applications as AccommodationApplication[]).map(a => ({
          ...a,
          studentId: alignStudentIdWithBatch(a.studentId, a.batch),
          studentIdNumber: alignStudentIdWithBatch(a.studentIdNumber, a.batch)
        })));
      }
      if (Array.isArray(data.properties) && data.properties.length > 0) {
        setProperties((data.properties as Property[]).map(item => ({
          ...item,
          propertyCode: item.propertyCode ? item.propertyCode.replace(/^WU-/i, 'WCU-') : item.propertyCode,
          serialNumber: item.serialNumber ? item.serialNumber.replace(/-WU-/gi, '-WCU-') : item.serialNumber
        })));
      }
      if (Array.isArray(data.complaints)) {
        setComplaints((data.complaints as MaintenanceComplaint[]).map(c => ({
          ...c,
          ticketNumber: c.ticketNumber ? c.ticketNumber.replace(/^WU-/i, 'WCU-') : c.ticketNumber,
          studentId: c.studentId ? alignStudentIdWithBatch(c.studentId) : c.studentId
        })));
      }
      if (Array.isArray(data.auditLogs) && data.auditLogs.length > 0) setAuditLogs(data.auditLogs);
      if (Array.isArray(data.notifications)) setNotifications(data.notifications);
      if (Array.isArray(data.emailChangeRequests)) setEmailChangeRequests(data.emailChangeRequests);
    } catch {
      setServerOnline(false);
    }
  };

  // Hydrate shared server state on mount + subscribe to REAL-TIME SSE updates across ALL phones & PCs!
  useEffect(() => {
    void refreshFromServer();
    let es: EventSource | null = null;
    try {
      es = new EventSource(`${BACKEND_API}/api/events`);
      es.addEventListener('connected', () => {
        setServerOnline(true);
      });
      es.addEventListener('state_updated', () => {
        void refreshFromServer();
      });
      es.onerror = () => {
        setServerOnline(false);
      };
    } catch {
      // Fallback polling below handles sync
    }
    const pollId = setInterval(() => {
      void refreshFromServer();
    }, 15000);
    return () => {
      clearInterval(pollId);
      if (es) es.close();
    };
  }, []);

  // Sync state to localStorage
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('wu_current_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('wu_current_user');
    }
  }, [currentUser]);

  useEffect(() => {
    localStorage.setItem('wu_official_students', JSON.stringify(officialStudents));
  }, [officialStudents]);

  useEffect(() => {
    localStorage.setItem('wu_colleges', JSON.stringify(colleges));
  }, [colleges]);

  useEffect(() => {
    localStorage.setItem('wu_departments', JSON.stringify(departments));
  }, [departments]);

  useEffect(() => {
    localStorage.setItem('wu_dormitories', JSON.stringify(dormitories));
  }, [dormitories]);

  useEffect(() => {
    localStorage.setItem('wu_rooms', JSON.stringify(rooms));
  }, [rooms]);

  useEffect(() => {
    localStorage.setItem('wu_applications', JSON.stringify(applications));
  }, [applications]);

  useEffect(() => {
    localStorage.setItem('wu_properties', JSON.stringify(properties));
  }, [properties]);

  useEffect(() => {
    localStorage.setItem('wu_complaints', JSON.stringify(complaints));
  }, [complaints]);

  useEffect(() => {
    localStorage.setItem('wu_audit_logs', JSON.stringify(auditLogs));
  }, [auditLogs]);

  useEffect(() => {
    localStorage.setItem('wu_all_users', JSON.stringify(allUsers));
  }, [allUsers]);

  // Log an audit trail item
  const logAudit = (action: string, details: string) => {
    const newLog: SystemAuditLog = {
      id: `log-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      userId: currentUser?.id || 'system',
      userName: currentUser?.name || 'System Guest',
      userRole: currentUser?.role || 'SYSTEM',
      action,
      details,
      ipAddress: '10.240.12.88'
    };
    setAuditLogs(prev => [newLog, ...prev]);
  };

  // Role-based Login handler with ID number / email, password, and Temporary ID email check
  const login = (identifier: string, password?: string): LoginResult => {
    const trimmed = identifier.trim().toLowerCase();
    const cleanPass = password?.trim() || '';

    if (!trimmed) {
      return { success: false, message: 'Please enter your Student ID or Official Staff Email.' };
    }

    // Check matching users by studentId (normalizing legacy WU/YYYY/NNN -> WCU/YYYY/NNNN) or email
    const normalizedId = alignStudentIdWithBatch(trimmed).toLowerCase();
    const matches = allUsers.filter(u =>
      u.email.toLowerCase() === trimmed ||
      (u.studentId && (
        u.studentId.toLowerCase() === trimmed ||
        u.studentId.toLowerCase() === normalizedId
      ))
    );

    if (matches.length === 0) {
      return {
        success: false,
        message: 'Account not found. Please verify your Student ID or Email.'
      };
    }

    const passMatches = matches.filter(u =>
      u.password ? cleanPass === u.password : (!cleanPass || cleanPass === 'password123')
    );

    if (passMatches.length === 0) {
      return {
        success: false,
        message: 'Incorrect password. Please try again.'
      };
    }

    if (passMatches.length > 1) {
      return {
        success: false,
        requiresAccountChoice: true,
        matchingAccounts: passMatches,
        message: 'Multiple staff/admin accounts share this email. Select which role you want to sign into.'
      };
    }

    const matched = passMatches[0];

    // Require email Temporary ID verification for newly invited staff accounts
    if (matched.emailVerified === false) {
      logAudit('STAFF_TEMP_ID_CHECK_REQUIRED', `Staff user ${matched.email} prompted to verify Temporary ID sent to email.`);
      return {
        success: false,
        requiresTempIdVerification: true,
        pendingUser: matched,
        message: `First-time verification required: Enter the Temporary ID sent to ${matched.email} to confirm your account (and optionally update your email/password).`
      };
    }

    // Require 6-digit email verification code on EVERY login for Students, Staff & Admin
    // (after email account has been added/verified)
    if (matched.role === 'STUDENT' || (matched.email && matched.email.includes('@'))) {
      logAudit('LOGIN_OTP_REQUIRED', `${matched.role} ${matched.studentId || matched.email} prompted for 6-digit email verification.`);
      return {
        success: false,
        requiresLoginEmailOtp: true,
        pendingUser: matched,
        message: `Security verification required: Enter the 6-digit code sent to ${matched.email} to finish signing in.`
      };
    }

    setCurrentUser(matched);
    logAudit('USER_LOGIN', `User ${matched.name} (${matched.role}) logged in successfully via ${matched.studentId || matched.email}.`);
    return { success: true };
  };

  // Authoritative server-side login check (works across ALL phones & PCs even before cache refresh!)
  const loginWithServerCheck = async (identifier: string, password: string): Promise<LoginResult> => {
    const trimmed = identifier.trim();
    const cleanPass = password.trim();
    if (!trimmed) {
      return { success: false, message: 'Please enter your Student ID or Official Email.' };
    }
    try {
      const res = await fetch(`${BACKEND_API}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: trimmed, password: cleanPass }),
      });
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        return login(identifier, password);
      }
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success && data.user) {
        const srvUser = data.user as User;
        setAllUsers(prev => {
          const exists = prev.some(u => u.id === srvUser.id);
          return exists ? prev.map(u => u.id === srvUser.id ? { ...u, ...srvUser } : u) : [...prev, srvUser];
        });
        if (srvUser.emailVerified === false) {
          return {
            success: false,
            requiresTempIdVerification: true,
            pendingUser: srvUser,
            message: `First-time verification required: Enter the Temporary ID sent to ${srvUser.email} to confirm your account.`
          };
        }
        return {
          success: false,
          requiresLoginEmailOtp: true,
          pendingUser: srvUser,
          message: `Security verification required: Enter the 6-digit code sent to ${srvUser.email} to finish signing in.`
        };
      }
      if (data?.requiresAccountChoice && Array.isArray(data.matchingAccounts)) {
        return {
          success: false,
          requiresAccountChoice: true,
          matchingAccounts: data.matchingAccounts as User[],
          message: data.message || 'Select which staff/admin role you want to sign into.',
        };
      }
      if (res.status === 401 && data?.error) {
        return { success: false, message: data.error };
      }
      } catch {
        // Fallback to local state when server unreachable
      }
      return login(identifier, password);
  };

  const verifyUserLoginOtp = async (params: {
    userId: string;
    code: string;
    pendingUser?: User;
  }): Promise<{ success: boolean; message: string; user?: User }> => {
    const target = params.pendingUser || allUsers.find(u => u.id === params.userId);
    if (!target) {
      return { success: false, message: 'Account not found.' };
    }
    const cleanCode = params.code.replace(/\D/g, '');
    if (cleanCode.length !== 6) {
      return { success: false, message: 'Please enter the exact 6-digit verification code sent to your email.' };
    }
    const verifyEmail = target.verificationEmail || target.email;
    const check = await verifyTemporaryIdCode(verifyEmail, cleanCode);
    if (!check.success) {
      return { success: false, message: check.message };
    }
    setCurrentUser(target);
    logAudit('USER_LOGIN', `${target.role} ${target.name} (${target.studentId || target.email}) logged in after 6-digit email verification.`);
    return { success: true, message: '6-digit email verification confirmed!', user: target };
  };

  const verifyStudentLoginOtp = async (params: {
    userId: string;
    code: string;
  }): Promise<{ success: boolean; message: string; user?: User }> => {
    return verifyUserLoginOtp(params);
  };

  const verifyStaffTempIdAndActivate = async (params: {
    userId: string;
    tempId: string;
    newEmail?: string;
    newPassword?: string;
  }) => {
    const target = allUsers.find(u => u.id === params.userId);
    if (!target) {
      return { success: false, message: 'Staff account not found.' };
    }
    const verifyEmail = target.verificationEmail || target.email;
    const check = await verifyTemporaryIdCode(verifyEmail, params.tempId);
    if (!check.success) {
      return { success: false, message: check.message };
    }

    const requestedNewEmail = params.newEmail?.trim().toLowerCase();
    const isChangingEmail = Boolean(requestedNewEmail && requestedNewEmail !== target.email.toLowerCase());
    const updatedPassword = params.newPassword && params.newPassword.trim().length >= 6 ? params.newPassword.trim() : target.password;

    try {
      const actRes = await fetch(`${BACKEND_API}/api/auth/activate-staff`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: target.id,
          newEmail: isChangingEmail ? requestedNewEmail : undefined,
          newPassword: updatedPassword,
        }),
      });
      const actData = await actRes.json().catch(() => null);
      const updatedUser: User = (actData?.user as User) || {
        ...target,
        password: updatedPassword,
        emailVerified: true,
        temporaryId: undefined,
      };
      setAllUsers(prev => prev.map(u => u.id === target.id ? updatedUser : u));
      setCurrentUser(updatedUser);
      void refreshFromServer();
      return {
        success: true,
        pendingAdminApproval: isChangingEmail,
        message: isChangingEmail
          ? `Account activated! Your requested email change to ${requestedNewEmail} was sent to Super Admin for verification.`
          : 'Temporary ID verified! Account activated.',
        user: updatedUser
      };
    } catch {
      const updatedUser: User = { ...target, password: updatedPassword, emailVerified: true, temporaryId: undefined };
      setAllUsers(prev => prev.map(u => u.id === target.id ? updatedUser : u));
      setCurrentUser(updatedUser);
      return { success: true, message: 'Temporary ID verified! Account activated.', user: updatedUser };
    }
  };

  const changeCredentialsByEmail = async (params: {
    currentEmail: string;
    tempId: string;
    newEmail?: string;
    newPassword?: string;
  }): Promise<{ success: boolean; message: string; pendingAdminApproval?: boolean }> => {
    const lookupEmail = params.currentEmail.trim().toLowerCase();
    const user = allUsers.find(u =>
      u.email.toLowerCase() === lookupEmail ||
      (u.verificationEmail && u.verificationEmail.toLowerCase() === lookupEmail)
    );
    if (!user) {
      return { success: false, message: `No account found with email ${lookupEmail}.` };
    }

    const baseVerifyEmail = (user.verificationEmail || user.email).toLowerCase();
    const verifyTargetEmail = (params.newEmail && params.newEmail.trim()) ? params.newEmail.trim().toLowerCase() : baseVerifyEmail;
    const check = await verifyTemporaryIdCode(verifyTargetEmail, params.tempId);
    if (!check.success) {
      const fallbackCheck = await verifyTemporaryIdCode(baseVerifyEmail, params.tempId);
      if (!fallbackCheck.success) {
        return check;
      }
    }

    const isStaffEmailChange =
      ['DORMITORY_MANAGER', 'ACCOMMODATION_OFFICER', 'PROPERTY_MANAGER', 'MAINTENANCE_STAFF'].includes(user.role) &&
      Boolean(params.newEmail?.trim()) &&
      params.newEmail!.trim().toLowerCase() !== lookupEmail;

    try {
      const res = await fetch(`${BACKEND_API}/api/auth/change-by-email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          currentEmail: lookupEmail,
          targetEmail: verifyTargetEmail,
          newEmail: params.newEmail?.trim() ? params.newEmail.trim().toLowerCase() : undefined,
          newPassword: params.newPassword?.trim() || undefined,
          tempId: params.tempId.trim()
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        return { success: false, message: data?.error || 'Could not update credentials.' };
      }

      if (data.pendingAdminApproval) {
        void refreshFromServer();
        return {
          success: true,
          pendingAdminApproval: true,
          message: data.message || 'Email change request verified and sent to Super Admin for approval.'
        };
      }

      const finalEmail = params.newEmail?.trim() ? params.newEmail.trim().toLowerCase() : user.email;
      const finalPass = params.newPassword?.trim() && params.newPassword.trim().length >= 6 ? params.newPassword.trim() : user.password;
      const updatedUser: User = { ...user, email: finalEmail, password: finalPass, emailVerified: true };
      setAllUsers(prev => prev.map(u => u.id === user.id ? updatedUser : u));
      if (currentUser?.id === user.id) setCurrentUser(updatedUser);
      void refreshFromServer();
      return {
        success: true,
        pendingAdminApproval: false,
        message: data.message || `Security update confirmed via email verification!`
      };
    } catch {
      if (isStaffEmailChange) {
        return { success: false, message: 'Cannot submit staff email change request while server is unreachable.' };
      }
      return { success: false, message: 'Cannot reach server to complete credential change.' };
    }
  };

  const markNotificationRead = (id: string) => {
    if (!currentUser) return;
    setNotifications(prev =>
      prev.map(n => n.id === id && !n.readBy.includes(currentUser.id) ? { ...n, readBy: [...n.readBy, currentUser.id] } : n)
    );
    syncPostgres(`/api/notifications/${id}/read`, 'PATCH', { userId: currentUser.id });
  };

  const markAllNotificationsRead = () => {
    if (!currentUser) return;
    setNotifications(prev =>
      prev.map(n => !n.readBy.includes(currentUser.id) ? { ...n, readBy: [...n.readBy, currentUser.id] } : n)
    );
    syncPostgres('/api/notifications/mark-all-read', 'POST', { userId: currentUser.id, role: currentUser.role });
  };

  const reviewEmailChangeRequest = async (id: string, decision: 'APPROVE' | 'REJECT', adminNotes?: string) => {
    try {
      const res = await fetch(`${BACKEND_API}/api/email-change-requests/${id}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          decision,
          adminNotes,
          reviewedBy: currentUser?.name || 'Super Admin',
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        return { success: false, message: data?.error || 'Failed to review request.' };
      }
      await refreshFromServer();
      return {
        success: true,
        message: decision === 'APPROVE' ? 'Staff email change approved and verified!' : 'Staff email change request rejected.',
      };
    } catch {
      return { success: false, message: 'Cannot reach server to review request.' };
    }
  };

  // Self-verification check against the Admin Official File before sending Temp ID / registering
  const verifyStudentSelfAgainstAdminFile = (data: {
    studentCategory?: StudentCategory;
    studentId: string;
    entranceId?: string;
    nationalIdFan?: string;
    fullName: string;
    collegeName: string;
    departmentName: string;
    batch: string;
    semester: string;
  }): VerificationResult => {
    const category: StudentCategory = data.studentCategory || 'SENIOR';
    const cleanName = data.fullName.trim().toLowerCase();

    if (category === 'FRESHMAN' || category === 'REMEDIAL') {
      const cleanEntranceId = (data.entranceId || '').trim().toUpperCase();
      const fanDigits = (data.nationalIdFan || '').replace(/\D/g, '');
      if (!cleanEntranceId) {
        return {
          success: false,
          message: `Please enter your official ${category === 'FRESHMAN' ? 'Freshman' : 'Remedial'} Entrance ID.`
        };
      }
      if (fanDigits.length !== 16) {
        return {
          success: false,
          message: 'Valid 16-digit National ID / FAN (Fayda Alias Number) is required.'
        };
      }
      const duplicateFanUser = allUsers.find(u => u.nationalIdFan && u.nationalIdFan === fanDigits);
      if (duplicateFanUser) {
        return {
          success: false,
          message: `Security Alert: National ID / FAN (${fanDigits}) is already linked to account (${duplicateFanUser.studentId}).`
        };
      }
      const alreadyUser = allUsers.find(u => u.entranceId?.toUpperCase() === cleanEntranceId);
      if (alreadyUser) {
        return {
          success: false,
          message: `Security Alert: Entrance ID ${cleanEntranceId} is already registered (${alreadyUser.studentId}).`
        };
      }

      const officialRecord = officialStudents.find(s => {
        const recCat = s.studentCategory || 'SENIOR';
        const matchEnt = s.entranceId?.trim().toUpperCase() === cleanEntranceId;
        const matchFallbackId = recCat === category && s.studentId?.trim().toUpperCase() === cleanEntranceId;
        return recCat === category && (matchEnt || matchFallbackId);
      });

      if (!officialRecord) {
        return {
          success: false,
          message: `Official File Not Found: Entrance ID ${cleanEntranceId} is not present in the Admin ${category} student file.`
        };
      }
      if (officialRecord.status === 'REJECTED') {
        return {
          success: false,
          message: `Registration Blocked: Your ${category} Admin file record (${cleanEntranceId}) is marked REJECTED.`
        };
      }
      if (officialRecord.isRegistered) {
        return {
          success: false,
          message: `This ${category} Entrance ID (${cleanEntranceId}) has already been verified and registered.`
        };
      }

      const nameMatch =
        officialRecord.fullName.trim().toLowerCase() === cleanName ||
        (officialRecord.amharicName && officialRecord.amharicName.trim() === data.fullName.trim());
      if (!nameMatch) {
        setOfficialStudents(prev => prev.map(s =>
          s.id === officialRecord.id
            ? { ...s, status: 'FLAGGED', notes: `${category} self-verification failed: Full Name mismatch` }
            : s
        ));
        return {
          success: false,
          flagReason: 'Name Mismatch',
          message: 'Self-Verification Failed: Full Name does not match the Admin official file for this Entrance ID.'
        };
      }

      if (officialRecord.nationalIdFan) {
        const fileFan = officialRecord.nationalIdFan.replace(/\D/g, '');
        if (fileFan && fileFan !== fanDigits) {
          setOfficialStudents(prev => prev.map(s =>
            s.id === officialRecord.id
              ? { ...s, status: 'FLAGGED', notes: `${category} self-verification failed: 16-digit FAN mismatch` }
              : s
          ));
          return {
            success: false,
            flagReason: 'FAN Mismatch',
            message: 'Self-Verification Failed: Entered 16-digit National ID / FAN does not match the Admin file record.'
          };
        }
      }

      const batchYear = extractBatchYear(officialRecord.batch) || String(new Date().getFullYear());
      return {
        success: true,
        matchedRecord: officialRecord,
        message: `Admin File Verified: ${officialRecord.fullName} (${category} • Batch ${batchYear} • WCU/${batchYear}/**** will be issued).`
      };
    }

    // SENIOR verification against Admin official file
    const cleanId = data.studentId.trim().toUpperCase();
    const idMatch = cleanId.match(/^WCU\/(\d{4})\/([A-Z0-9]{4})$/i);
    if (!idMatch) {
      return {
        success: false,
        message: 'Student ID must strictly follow WCU/batch/**** (e.g. WCU/2024/0001).'
      };
    }

    const idYear = idMatch[1];
    const normalBatchYear = extractBatchYear(data.batch);
    if (normalBatchYear && idYear !== normalBatchYear) {
      return {
        success: false,
        flagReason: 'ID Batch Mismatch',
        message: `ID Batch Mismatch: Student ID year (${idYear}) must equal your selected Batch (${data.batch}). Expected format: WCU/${normalBatchYear}/${idMatch[2]}.`
      };
    }

    const existingUser = allUsers.find(u => u.studentId?.toUpperCase() === cleanId);
    if (existingUser) {
      return {
        success: false,
        message: `Security Alert: Student ID ${cleanId} is already registered to an active account.`
      };
    }

    const officialRecord = officialStudents.find(s =>
      alignStudentIdWithBatch(s.studentId, s.batch).toUpperCase() === cleanId
    );
    if (!officialRecord) {
      return {
        success: false,
        message: `Official File Not Found: Student ID ${cleanId} was not found in the Admin official student file.`
      };
    }
    if (officialRecord.status === 'REJECTED') {
      return {
        success: false,
        message: `Registration Blocked: Student record ${cleanId} is marked REJECTED by Admin.`
      };
    }
    if (officialRecord.isRegistered) {
      return {
        success: false,
        message: `Student ID ${cleanId} is already marked registered in the Admin file.`
      };
    }

    const recordIdYear = extractBatchYear(officialRecord.batch);
    if (recordIdYear && idYear !== recordIdYear) {
      return {
        success: false,
        flagReason: 'Record Batch Mismatch',
        message: `Batch Mismatch: Admin file assigns ${officialRecord.batch}, so ID batch must be WCU/${recordIdYear}/****.`
      };
    }

    const nameMatch =
      officialRecord.fullName.trim().toLowerCase() === cleanName ||
      (officialRecord.amharicName && officialRecord.amharicName.trim() === data.fullName.trim());
    const collegeMatch = officialRecord.collegeName === data.collegeName;
    const deptMatch = officialRecord.departmentName === data.departmentName;
    const batchMatch = officialRecord.batch === data.batch;
    const semMatch = officialRecord.semester === data.semester;

    if (!(nameMatch && collegeMatch && deptMatch && batchMatch && semMatch)) {
      const mismatches = [
        !nameMatch ? '[Full Name]' : '',
        !collegeMatch ? '[College]' : '',
        !deptMatch ? '[Department]' : '',
        !batchMatch ? '[Batch]' : '',
        !semMatch ? '[Semester]' : ''
      ].filter(Boolean).join(' ');
      setOfficialStudents(prev => prev.map(s =>
        s.id === officialRecord.id
          ? { ...s, status: 'FLAGGED', notes: `Self-verification mismatch: ${mismatches}` }
          : s
      ));
      return {
        success: false,
        flagReason: `Data Mismatch: ${mismatches}`,
        message: `Self-Verification Failed: ${mismatches} do not match your Admin file record.`
      };
    }

    return {
      success: true,
      matchedRecord: officialRecord,
      message: `Admin File Verified: ${officialRecord.fullName} (${cleanId} • ${officialRecord.batch} • ${officialRecord.departmentName}).`
    };
  };

  // Validate Student Official Record BEFORE sending Temporary Verification ID to their email
  const validateStudentForEmailTempId = async (data: {
    studentCategory?: StudentCategory;
    studentId: string;
    entranceId?: string;
    nationalIdFan?: string;
    fullName: string;
    email: string;
    collegeName: string;
    departmentName: string;
    batch: string;
    semester: string;
  }): Promise<TempIdDispatchResult> => {
    const cleanEmail = data.email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { success: false, message: 'Please enter a valid Email Account to receive your Temporary ID.' };
    }
    if (allUsers.some(u => u.email.toLowerCase() === cleanEmail)) {
      return { success: false, message: `Email ${cleanEmail} is already registered to another account.` };
    }

    const selfCheck = verifyStudentSelfAgainstAdminFile(data);
    if (!selfCheck.success) {
      return {
        success: false,
        flagReason: selfCheck.flagReason,
        message: selfCheck.message
      };
    }

    return await sendTemporaryIdToEmail(cleanEmail, data.fullName.trim(), 'STUDENT_REGISTER');
  };

  // Switch role instantly for smooth multi-role evaluation
  const switchRole = (role: UserRole) => {
    const roleUser = allUsers.find(u => u.role === role);
    if (roleUser) {
      setCurrentUser(roleUser);
      logAudit('ROLE_SWITCH', `Switched active session to role: ${role}`);
    }
  };

  const logout = () => {
    if (currentUser) {
      logAudit('USER_LOGOUT', `User ${currentUser.name} logged out.`);
    }
    setCurrentUser(null);
  };

  // ==========================================
  // Section 5: Student Registration & Official Verification Process
  // Supports: SENIOR (WCU/batch/****) & FRESHMAN / REMEDIAL (Entrance ID + Full Name -> Auto WCU/batch/****)
  // ==========================================
  const registerAndVerifyStudent = (data: {
    studentCategory?: StudentCategory;
    studentId: string;
    entranceId?: string;
    nationalIdFan?: string;
    fullName: string;
    email?: string;
    temporaryId?: string;
    phone?: string;
    collegeName: string;
    departmentName: string;
    batch: string;
    semester: string;
    password: string;
    avatar?: string;
    photo?: string;
  }): VerificationResult => {
    const category: StudentCategory = data.studentCategory || 'SENIOR';
    const cleanName = data.fullName.trim().toLowerCase();
    const studentAvatar = data.avatar || data.photo || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150';

    if (!isValidEthiopianMobilePhone(data.phone)) {
      return {
        success: false,
        message: 'Phone number must strictly follow +251 9* *** **** or 9******** (exact 9 digits starting with 9).'
      };
    }

    // FRESHMAN or REMEDIAL FLOW: Verify Entrance ID + Full Name + 16-Digit National ID / FAN, then Auto-Generate WCU/batch/**** ID
    if (category === 'FRESHMAN' || category === 'REMEDIAL') {
      const cleanEntranceId = (data.entranceId || '').trim().toUpperCase();
      const fanDigits = (data.nationalIdFan || '').replace(/\D/g, '');
      if (!cleanEntranceId) {
        return {
          success: false,
          message: `Please enter your official ${category === 'FRESHMAN' ? 'Freshman' : 'Remedial'} Entrance ID.`
        };
      }
      if (fanDigits.length !== 16) {
        return {
          success: false,
          message: 'Please enter your valid 16-digit National ID / FAN (Fayda Alias Number).'
        };
      }

      const duplicateFanUser = allUsers.find(u => u.nationalIdFan && u.nationalIdFan === fanDigits);
      if (duplicateFanUser) {
        return {
          success: false,
          message: `Security Alert: National ID / FAN (${fanDigits}) is already linked to a registered account (${duplicateFanUser.studentId}).`
        };
      }

      const alreadyUser = allUsers.find(u => u.entranceId?.toUpperCase() === cleanEntranceId);
      if (alreadyUser) {
        return {
          success: false,
          message: `Security Alert: Entrance ID ${cleanEntranceId} is already registered (Assigned Student ID: ${alreadyUser.studentId}). Multiple accounts are prohibited.`
        };
      }

      const officialRecord = officialStudents.find(s => {
        const recCat = s.studentCategory || 'SENIOR';
        const matchEnt = s.entranceId?.trim().toUpperCase() === cleanEntranceId;
        const matchFallbackId = recCat === category && s.studentId?.trim().toUpperCase() === cleanEntranceId;
        return recCat === category && (matchEnt || matchFallbackId);
      });

      if (!officialRecord) {
        logAudit('ENTRANCE_REGISTRATION_FAILED', `No ${category} Admin roster entry found for Entrance ID: ${cleanEntranceId}`);
        return {
          success: false,
          message: `Official Verification Failed: Entrance ID ${cleanEntranceId} was not found in the ${category} admission roster uploaded by Admin.`
        };
      }

      if (officialRecord.isRegistered) {
        return {
          success: false,
          message: `This ${category} Entrance ID (${cleanEntranceId}) has already been verified and registered.`
        };
      }

      const nameMatch =
        officialRecord.fullName.trim().toLowerCase() === cleanName ||
        (officialRecord.amharicName && officialRecord.amharicName.trim() === data.fullName.trim());

      if (!nameMatch) {
        setOfficialStudents(prev => prev.map(s =>
          s.id === officialRecord.id
            ? { ...s, status: 'FLAGGED', notes: `${category} Entrance verification failed: Full Name mismatch` }
            : s
        ));
        logAudit('ENTRANCE_REGISTRATION_FLAGGED', `${category} registration for ${cleanEntranceId} flagged due to name mismatch.`);
        return {
          success: false,
          flagReason: 'Name Mismatch: Full Name does not match the Admin admission roster for this Entrance ID.',
          message: 'Verification Denied: Submitted Full Name does not match Admin official record for this Entrance ID. Record flagged for review.'
        };
      }

      if (officialRecord.nationalIdFan) {
        const fileFan = officialRecord.nationalIdFan.replace(/\D/g, '');
        if (fileFan && fileFan !== fanDigits) {
          setOfficialStudents(prev => prev.map(s =>
            s.id === officialRecord.id
              ? { ...s, status: 'FLAGGED', notes: `${category} Entrance verification failed: 16-digit FAN mismatch` }
              : s
          ));
          logAudit('ENTRANCE_REGISTRATION_FLAGGED', `${category} registration for ${cleanEntranceId} flagged due to FAN mismatch.`);
          return {
            success: false,
            flagReason: 'National ID / FAN Mismatch',
            message: 'Verification Denied: Entered 16-digit National ID / FAN does not match the Admin admission file.'
          };
        }
      }

      // Generate official WCU/batch/**** ID strictly equal to the student's normal batch year!
      const batchYear = extractBatchYear(officialRecord.batch) || String(new Date().getFullYear());
      const idPattern = new RegExp(`^WCU/${batchYear}/(\\d{4})$`, 'i');
      let maxSeq = 0;

      [...officialStudents.map(s => s.studentId), ...allUsers.map(u => u.studentId || '')].forEach(idStr => {
        const m = idStr.trim().match(idPattern);
        if (m) {
          const num = parseInt(m[1], 10);
          if (num > maxSeq) maxSeq = num;
        }
      });

      const generatedStudentId = `WCU/${batchYear}/${String(maxSeq + 1).padStart(4, '0')}`;
      const finalCollege = category === 'REMEDIAL' ? 'Remedial Studies Directorate' : 'Freshman Studies Directorate';
      const finalDept = category === 'REMEDIAL' ? 'Remedial Program' : 'Freshman Program';
      const finalBatch = `Batch ${batchYear}`;
      const finalSemester = 'Semester 1';

      const updatedRecord: OfficialStudentRecord = {
        ...officialRecord,
        studentId: generatedStudentId,
        nationalIdFan: fanDigits,
        collegeName: finalCollege,
        departmentName: finalDept,
        batch: finalBatch,
        semester: finalSemester,
        status: 'VERIFIED',
        isRegistered: true,
        avatar: studentAvatar,
        notes: `${category} verified via Entrance ID ${cleanEntranceId} & FAN ${fanDigits}; Auto-ID: ${generatedStudentId}`
      };

      const newStudentUser: User = {
        id: `user-stu-${Date.now()}`,
        name: officialRecord.fullName,
        amharicName: officialRecord.amharicName,
        email: (data.email && data.email.trim().toLowerCase()) || `${generatedStudentId.toLowerCase().replace(/[^a-z0-9]/g, '')}@wachemo.edu.et`,
        role: 'STUDENT',
        studentId: generatedStudentId,
        entranceId: cleanEntranceId,
        nationalIdFan: fanDigits,
        studentCategory: category,
        idCardGenerated: false,
        temporaryId: data.temporaryId,
        emailVerified: Boolean(data.email),
        collegeId: finalCollege,
        departmentName: finalDept,
        batch: finalBatch,
        semester: finalSemester,
        phone: data.phone?.trim() || '+251 900 000000',
        password: data.password,
        avatar: studentAvatar,
        status: 'ACTIVE'
      };

      setOfficialStudents(prev => prev.map(s => s.id === officialRecord.id ? updatedRecord : s));
      setAllUsers(prev => [...prev, newStudentUser]);
      setCurrentUser(newStudentUser);

      syncPostgres('/api/users/register-student', 'POST', {
        officialRecordId: officialRecord.id,
        newStudentId: generatedStudentId,
        nationalIdFan: fanDigits,
        batch: finalBatch,
        semester: finalSemester,
        phone: data.phone?.trim(),
        avatar: studentAvatar,
        user: newStudentUser
      });

      logAudit('NEW_STUDENT_AUTO_ID_REGISTERED', `${category} student ${officialRecord.fullName} (Entrance: ${cleanEntranceId}) verified and assigned ID ${generatedStudentId}.`);

      return {
        success: true,
        generatedStudentId,
        matchedRecord: updatedRecord,
        message: `Verification Confirmed! Your official Wachemo University Student ID has been generated: ${generatedStudentId}`
      };
    }

    // SENIOR STUDENT FLOW (Self-verified against Admin Official File + WCU/batch/**** equals normal batch)
    const selfVerification = verifyStudentSelfAgainstAdminFile(data);
    if (!selfVerification.success || !selfVerification.matchedRecord) {
      logAudit('SENIOR_REGISTRATION_FAILED', `Self-verification failed for ${data.studentId}: ${selfVerification.message}`);
      return selfVerification;
    }
    const cleanId = alignStudentIdWithBatch(data.studentId, data.batch);
    const officialRecord = selfVerification.matchedRecord;

    // 4. Exact Match: Verify and approve student account with their uploaded photo
    const newStudentUser: User = {
      id: `user-stu-${Date.now()}`,
      name: officialRecord.fullName,
      amharicName: officialRecord.amharicName,
      email: (data.email && data.email.trim().toLowerCase()) || `${cleanId.toLowerCase().replace(/[^a-z0-9]/g, '')}@wachemo.edu.et`,
      role: 'STUDENT',
      studentId: officialRecord.studentId,
      studentCategory: 'SENIOR',
      idCardGenerated: false,
      temporaryId: data.temporaryId,
      emailVerified: Boolean(data.email),
      collegeId: officialRecord.collegeName,
      departmentName: officialRecord.departmentName,
      batch: officialRecord.batch,
      semester: officialRecord.semester,
      phone: data.phone?.trim() || '+251 900 000000',
      password: data.password,
      avatar: studentAvatar,
      status: 'ACTIVE'
    };

    // Update official roster entry to registered & verified with their photo
    setOfficialStudents(prev => prev.map(s =>
      s.id === officialRecord.id
        ? { ...s, status: 'VERIFIED', isRegistered: true, avatar: studentAvatar }
        : s
    ));

    // Add to system users
    setAllUsers(prev => [...prev, newStudentUser]);
    setCurrentUser(newStudentUser);

    syncPostgres('/api/users/register-student', 'POST', {
      officialRecordId: officialRecord.id,
      newStudentId: officialRecord.studentId,
      batch: data.batch,
      semester: data.semester,
      phone: data.phone?.trim(),
      avatar: studentAvatar,
      user: newStudentUser
    });

    logAudit('STUDENT_VERIFIED_REGISTERED', `Student ${officialRecord.fullName} (${cleanId}) successfully verified against official list with uploaded profile photo.`);

    return {
      success: true,
      generatedStudentId: officialRecord.studentId,
      message: 'Official Verification Confirmed! Identity matched Wachemo University registrar records. Welcome to your Student Accommodation Portal.',
      matchedRecord: officialRecord
    };
  };

  // Strict One-Time International CR80 ID Card Generation
  const generateStudentIdCardOnce = () => {
    if (!currentUser) {
      return { success: false, message: 'No active student session found.' };
    }
    if (currentUser.idCardGenerated) {
      return {
        success: false,
        message: `ID Card already generated once on ${currentUser.idCardGeneratedAt || 'earlier date'}. Generating another ID card is strictly prohibited.`
      };
    }

    const serial = `WCU-ID-${new Date().getFullYear()}-${String(Math.floor(100000 + Math.random() * 900000))}`;
    const timestamp = new Date().toLocaleString();
    const updatedUser: User = {
      ...currentUser,
      idCardGenerated: true,
      idCardGeneratedAt: timestamp,
      idCardSerial: serial
    };

    setCurrentUser(updatedUser);
    setAllUsers(prev => prev.map(u => u.id === currentUser.id ? updatedUser : u));
    syncPostgres(`/api/staff/${currentUser.id}`, 'PATCH', {
      idCardGenerated: true,
      idCardGeneratedAt: timestamp,
      idCardSerial: serial
    });
    logAudit('STUDENT_ID_CARD_GENERATED_ONCE', `Issued one-time CR80 ID Card (${serial}) for ${currentUser.name} (${currentUser.studentId}).`);

    return {
      success: true,
      message: `Official International ID Card (${serial}) generated successfully! This was your one-time generation.`,
      user: updatedUser
    };
  };

  const updateUserProfileAvatar = (avatarUrl: string) => {
    if (currentUser) {
      const updated = { ...currentUser, avatar: avatarUrl };
      setCurrentUser(updated);
      setAllUsers(prev => prev.map(u => u.id === currentUser.id ? updated : u));
      if (currentUser.studentId) {
        setOfficialStudents(prev => prev.map(s =>
          s.studentId.toUpperCase() === currentUser.studentId?.toUpperCase()
            ? { ...s, avatar: avatarUrl }
            : s
        ));
      }
      logAudit('STUDENT_PROFILE_PHOTO_UPDATED', `User ${currentUser.name} updated profile photo.`);
    }
  };

  // Super Admin Roster Management
  const addOfficialStudentsBulk = (newRecords: OfficialStudentRecord[]) => {
    setOfficialStudents(prev => {
      const existingSeniorIds = new Set(
        prev
          .filter(p => p.studentId && p.studentId.toUpperCase() !== 'PENDING-ID')
          .map(p => p.studentId.toUpperCase())
      );
      const existingEntranceIds = new Set(
        prev
          .filter(p => p.entranceId)
          .map(p => p.entranceId!.toUpperCase())
      );
      const existingFans = new Set(
        prev
          .filter(p => p.nationalIdFan)
          .map(p => p.nationalIdFan!.replace(/\D/g, ''))
      );

      const seenBatchSeniorIds = new Set<string>();
      const seenBatchEntranceIds = new Set<string>();
      const seenBatchFans = new Set<string>();

      const filtered = newRecords
        .map(r => ({
          ...r,
          studentId: alignStudentIdWithBatch(r.studentId, r.batch)
        }))
        .filter(r => {
        const sid = alignStudentIdWithBatch(r.studentId || '', r.batch);
        const eid = (r.entranceId || '').trim().toUpperCase();
        const fan = (r.nationalIdFan || '').replace(/\D/g, '');

        if (sid && sid !== 'PENDING-ID') {
          if (existingSeniorIds.has(sid) || seenBatchSeniorIds.has(sid)) return false;
          seenBatchSeniorIds.add(sid);
        }
        if (eid) {
          if (existingEntranceIds.has(eid) || seenBatchEntranceIds.has(eid)) return false;
          seenBatchEntranceIds.add(eid);
        }
        if (fan && fan.length === 16) {
          if (existingFans.has(fan) || seenBatchFans.has(fan)) return false;
          seenBatchFans.add(fan);
        }
        return Boolean(sid && sid !== 'PENDING-ID') || Boolean(eid);
      });

      return [...filtered, ...prev];
    });
    syncPostgres('/api/students/bulk', 'POST', { records: newRecords });
    logAudit('OFFICIAL_ROSTER_BULK_IMPORT', `Super Admin imported ${newRecords.length} records into official student registry.`);
  };

  const addOfficialStudentSingle = (record: Omit<OfficialStudentRecord, 'id' | 'uploadedAt' | 'isRegistered'>) => {
    const alignedId = alignStudentIdWithBatch(record.studentId, record.batch);
    const newRecord: OfficialStudentRecord = {
      ...record,
      studentId: alignedId,
      id: `rec-${Date.now()}`,
      uploadedAt: new Date().toISOString().split('T')[0],
      isRegistered: false
    };
    setOfficialStudents(prev => [newRecord, ...prev]);
    syncPostgres('/api/students', 'POST', newRecord);
    logAudit('OFFICIAL_STUDENT_ADDED_MANUAL', `Added official student: ${record.fullName} (${alignedId})`);
  };

  const updateOfficialStudentStatus = (id: string, status: OfficialStudentRecord['status']) => {
    setOfficialStudents(prev => prev.map(s => s.id === id ? { ...s, status } : s));
    syncPostgres(`/api/students/${id}`, 'PATCH', { status });
    logAudit('STUDENT_STATUS_UPDATE', `Updated student record ${id} status to ${status}`);
  };

  const updateOfficialStudentRecord = (id: string, updated: Partial<OfficialStudentRecord>) => {
    setOfficialStudents(prev => prev.map(s => {
      if (s.id !== id) return s;
      const mergedBatch = updated.batch ?? s.batch;
      const mergedStudentId = alignStudentIdWithBatch(updated.studentId ?? s.studentId, mergedBatch);
      return { ...s, ...updated, studentId: mergedStudentId };
    }));
    syncPostgres(`/api/students/${id}`, 'PATCH', updated);
    logAudit('STUDENT_RECORD_UPDATED', `Admin updated official student record: ${updated.fullName || id}`);
  };

  const alignAllStudentIdsToBatch = (): number => {
    const fixedCount = officialStudents.filter(
      s => s.studentId !== 'PENDING-ID' && alignStudentIdWithBatch(s.studentId, s.batch) !== s.studentId
    ).length;

    setOfficialStudents(prev => prev.map(s => {
      const aligned = alignStudentIdWithBatch(s.studentId, s.batch);
      if (aligned !== s.studentId) {
        syncPostgres(`/api/students/${s.id}`, 'PATCH', { studentId: aligned });
        return { ...s, studentId: aligned };
      }
      return s;
    }));
    setAllUsers(prev => prev.map(u => {
      if (u.role !== 'STUDENT' || !u.studentId || !u.batch) return u;
      const aligned = alignStudentIdWithBatch(u.studentId, u.batch);
      if (aligned !== u.studentId) {
        return { ...u, studentId: aligned };
      }
      return u;
    }));
    if (currentUser?.role === 'STUDENT' && currentUser.studentId && currentUser.batch) {
      const alignedCurrent = alignStudentIdWithBatch(currentUser.studentId, currentUser.batch);
      if (alignedCurrent !== currentUser.studentId) {
        setCurrentUser({ ...currentUser, studentId: alignedCurrent });
      }
    }
    setRooms(prev => prev.map(r => ({
      ...r,
      beds: r.beds.map(b =>
        b.studentId && b.studentBatch
          ? { ...b, studentId: alignStudentIdWithBatch(b.studentId, b.studentBatch) }
          : b
      )
    })));
    setApplications(prev => prev.map(a => ({
      ...a,
      studentId: alignStudentIdWithBatch(a.studentId, a.batch),
      studentIdNumber: alignStudentIdWithBatch(a.studentIdNumber, a.batch)
    })));
    syncPostgres('/api/students/align-batch-ids', 'POST');
    logAudit('ALIGN_ALL_BATCH_IDS', `Aligned student IDs (${fixedCount} roster updates) so WCU/<batch>/**** matches normal batch.`);
    return fixedCount;
  };

  const deleteOfficialStudent = (id: string) => {
    setOfficialStudents(prev => prev.filter(s => s.id !== id));
    syncPostgres(`/api/students/${id}`, 'DELETE');
    logAudit('STUDENT_RECORD_DELETED', `Deleted student record ${id} from official database.`);
  };

  // Academic Structure
  const addCollege = (college: Omit<College, 'id'>) => {
    const newCol: College = { ...college, id: `col-${Date.now()}` };
    setColleges(prev => {
      const next = [...prev, newCol];
      syncCollectionToServer('colleges', next);
      return next;
    });
    logAudit('COLLEGE_CREATED', `Created college: ${college.name} (${college.code})`);
  };

  const updateCollege = (id: string, updated: Partial<College>) => {
    const existing = colleges.find(c => c.id === id);
    if (!existing) return { success: false, message: 'College not found.' };

    setColleges(prev => {
      const next = prev.map(c => c.id === id ? { ...c, ...updated } : c);
      syncCollectionToServer('colleges', next);
      return next;
    });

    // If college name changed, sync departments and students
    if (updated.name && updated.name !== existing.name) {
      setDepartments(prev => {
        const next = prev.map(d => d.collegeId === id ? { ...d, collegeName: updated.name! } : d);
        syncCollectionToServer('departments', next);
        return next;
      });
      setOfficialStudents(prev => {
        const next = prev.map(s => s.collegeName === existing.name ? { ...s, collegeName: updated.name! } : s);
        syncCollectionToServer('officialStudents', next);
        return next;
      });
    }

    logAudit('COLLEGE_UPDATED', `Admin updated college: ${updated.name || existing.name}`);
    return { success: true, message: `College '${updated.name || existing.name}' updated successfully!` };
  };

  const deleteCollege = (id: string) => {
    const target = colleges.find(c => c.id === id);
    if (!target) return { success: false, message: 'College not found.' };

    // Check Business Rule 11: Prevent deletion if active students are attached
    const studentsInCollege = officialStudents.filter(s => s.collegeName === target.name);
    if (studentsInCollege.length > 0) {
      return {
        success: false,
        message: `Deletion Blocked: Cannot delete '${target.name}' because ${studentsInCollege.length} official student records are registered under it. Reassign students first.`
      };
    }

    setColleges(prev => {
      const next = prev.filter(c => c.id !== id);
      syncCollectionToServer('colleges', next);
      return next;
    });
    setDepartments(prev => {
      const next = prev.filter(d => d.collegeId !== id);
      syncCollectionToServer('departments', next);
      return next;
    });
    logAudit('COLLEGE_DELETED', `Deleted college: ${target.name}`);
    return { success: true, message: `College '${target.name}' deleted successfully.` };
  };

  const addDepartment = (dept: Omit<Department, 'id'>) => {
    const newDept: Department = { ...dept, id: `dept-${Date.now()}` };
    setDepartments(prev => {
      const next = [...prev, newDept];
      syncCollectionToServer('departments', next);
      return next;
    });
    logAudit('DEPARTMENT_CREATED', `Created department: ${dept.name} under ${dept.collegeName}`);
  };

  const updateDepartment = (id: string, updated: Partial<Department>) => {
    const existing = departments.find(d => d.id === id);
    if (!existing) return { success: false, message: 'Department not found.' };

    setDepartments(prev => {
      const next = prev.map(d => d.id === id ? { ...d, ...updated } : d);
      syncCollectionToServer('departments', next);
      return next;
    });

    // If department name changed, sync students
    if (updated.name && updated.name !== existing.name) {
      setOfficialStudents(prev => {
        const next = prev.map(s => s.departmentName === existing.name ? { ...s, departmentName: updated.name! } : s);
        syncCollectionToServer('officialStudents', next);
        return next;
      });
    }

    logAudit('DEPARTMENT_UPDATED', `Admin updated department: ${updated.name || existing.name}`);
    return { success: true, message: `Department '${updated.name || existing.name}' updated successfully!` };
  };

  const deleteDepartment = (id: string) => {
    const target = departments.find(d => d.id === id);
    if (!target) return { success: false, message: 'Department not found.' };

    // Check Business Rule 11: Prevent deletion if active students are attached
    const studentsInDept = officialStudents.filter(s => s.departmentName === target.name);
    if (studentsInDept.length > 0) {
      return {
        success: false,
        message: `Deletion Blocked: Cannot delete '${target.name}' because ${studentsInDept.length} students are currently enrolled in it.`
      };
    }

    setDepartments(prev => {
      const next = prev.filter(d => d.id !== id);
      syncCollectionToServer('departments', next);
      return next;
    });
    logAudit('DEPARTMENT_DELETED', `Deleted department: ${target.name}`);
    return { success: true, message: `Department '${target.name}' deleted successfully.` };
  };

  // Staff Management (Super Admin adds staff by email & dispatches Temporary ID strictly to Gmail inbox)
  const addStaffUser = (user: Omit<User, 'id' | 'status'>) => {
    const newUser: User = {
      ...user,
      id: `staff-${Date.now()}`,
      status: 'ACTIVE',
      emailVerified: false
    };
    setAllUsers(prev => [...prev, newUser]);
    syncPostgres('/api/staff', 'POST', newUser);
    const dispatchPromise = sendTemporaryIdToEmail(user.email, user.name, 'STAFF_INVITE');
    logAudit('STAFF_USER_CREATED', `Admin registered staff member: ${user.name} (${user.role}) • Temporary ID dispatched to ${user.email}.`);
    return { user: newUser, dispatchPromise };
  };

  const updateStaffUser = (id: string, updated: Partial<User>) => {
    setAllUsers(prev => prev.map(u => u.id === id ? { ...u, ...updated } : u));
    if (currentUser?.id === id) {
      setCurrentUser(prev => prev ? { ...prev, ...updated } : prev);
    }
    syncPostgres(`/api/staff/${id}`, 'PATCH', updated);
    logAudit('STAFF_USER_UPDATED', `Admin updated staff member details: ${updated.name || id}`);
  };

  const normalizeText = (val?: string) => (val || '').trim().toLowerCase();
  const normalizeBatch = (val?: string) => (val || '').replace(/^batch\s+/i, '').trim().toLowerCase();

  const resolveCollegeForDepartment = (deptName: string | undefined, deptsList: Department[]): string => {
    if (!deptName) return '';
    const found = deptsList.find(d => normalizeText(d.name) === normalizeText(deptName));
    return found?.collegeName || '';
  };

  /**
   * Strict step-by-step accommodation allocation engine:
   * - Special Case Exception: medical/disability needs -> accessible / ground floor immediately
   * - Step 1: Same Department + Same Batch
   * - Step 2: Same Department (any batch)
   * - Step 3: Same College
   * - Step 4: Next available room in gender-matched dormitory
   */
  const findStepBasedAllocation = (
    app: Pick<AccommodationApplication, 'gender' | 'college' | 'department' | 'batch' | 'specialNeeds'>,
    roomsPool: Room[],
    dormsPool: Dormitory[],
    deptsPool: Department[],
    studentsPool: OfficialStudentRecord[]
  ) => {
    const genderDorms = dormsPool.filter(d => d.isActive && d.genderType === app.gender);
    const activeDorms = genderDorms.length > 0
      ? genderDorms
      : dormsPool.filter(d => d.isActive && d.genderType === 'MIXED');
    const allowedDormIds = new Set((activeDorms.length > 0 ? activeDorms : dormsPool).map(d => d.id));

    const eligibleRooms = roomsPool.filter(
      r =>
        allowedDormIds.has(r.dormitoryId) &&
        r.status !== 'MAINTENANCE' &&
        r.roomType !== 'PROCTOR' &&
        r.roomType !== 'ISOLATION' &&
        r.beds.some(b => b.status === 'AVAILABLE')
    );

    const pickBed = (room: Room, preferLower: boolean) => {
      const available = room.beds.filter(b => b.status === 'AVAILABLE');
      if (preferLower) {
        const lower = available.find(b => b.bedNumber.toLowerCase().includes('lower'));
        if (lower) return lower;
      }
      return available[0];
    };

    const getBedMeta = (bed: Room['beds'][number]) => {
      const official = bed.studentId
        ? studentsPool.find(s => s.studentId === bed.studentId)
        : undefined;
      const dept = bed.studentDepartment || official?.departmentName || '';
      const batch = bed.studentBatch || official?.batch || '';
      const college = official?.collegeName || resolveCollegeForDepartment(dept, deptsPool);
      return { dept, batch, college };
    };

    if (eligibleRooms.length === 0) {
      const fallbackDorm = activeDorms[0] || dormsPool[0];
      return {
        dormitoryId: fallbackDorm?.id || (app.gender === 'FEMALE' ? 'dorm-2' : 'dorm-1'),
        dormitoryName: fallbackDorm?.name || (app.gender === 'FEMALE' ? 'Block 46 - Taytu Hall (Women)' : 'Block 45 - Tewodros Hall (Men)'),
        roomNumber: app.gender === 'FEMALE' ? 'B46-101' : 'B45-103',
        bedNumber: 'Bed 1 (Lower)',
        score: 70,
        reason: 'Fallback assignment: No open beds currently registered in matrix; queued for block assignment.'
      };
    }

    // Special Case Override (bypasses Dept+Batch -> Dept -> College cascade)
    if (app.specialNeeds) {
      const sortedAccessible = [...eligibleRooms].sort((a, b) => {
        const aAcc = a.roomType === 'ACCESSIBLE' ? 0 : 1;
        const bAcc = b.roomType === 'ACCESSIBLE' ? 0 : 1;
        if (aAcc !== bAcc) return aAcc - bAcc;
        if (a.floorNumber !== b.floorNumber) return a.floorNumber - b.floorNumber;
        const aLower = a.beds.some(bed => bed.status === 'AVAILABLE' && bed.bedNumber.toLowerCase().includes('lower')) ? 0 : 1;
        const bLower = b.beds.some(bed => bed.status === 'AVAILABLE' && bed.bedNumber.toLowerCase().includes('lower')) ? 0 : 1;
        return aLower - bLower;
      });
      const chosenRoom = sortedAccessible[0];
      const chosenBed = pickBed(chosenRoom, true);
      return {
        dormitoryId: chosenRoom.dormitoryId,
        dormitoryName: chosenRoom.dormitoryName,
        roomNumber: chosenRoom.roomNumber,
        bedNumber: chosenBed.bedNumber,
        score: 99,
        reason: `Special Case Override: Medical/accessibility priority placed student on Floor ${chosenRoom.floorNumber} (${chosenRoom.roomNumber}, ${chosenBed.bedNumber}).`
      };
    }

    const targetDept = normalizeText(app.department);
    const targetBatch = normalizeBatch(app.batch);
    const targetCollege = normalizeText(app.college || resolveCollegeForDepartment(app.department, deptsPool));

    // Step 1: Same Department AND Same Batch
    const step1Candidates = eligibleRooms
      .map(room => ({
        room,
        matches: room.beds.filter(b => {
          if (b.status !== 'OCCUPIED') return false;
          const meta = getBedMeta(b);
          return (
            Boolean(targetDept) &&
            Boolean(targetBatch) &&
            normalizeText(meta.dept) === targetDept &&
            normalizeBatch(meta.batch) === targetBatch
          );
        }).length
      }))
      .filter(item => item.matches > 0)
      .sort((a, b) => b.matches - a.matches || a.room.floorNumber - b.room.floorNumber);

    if (step1Candidates.length > 0) {
      const chosenRoom = step1Candidates[0].room;
      const chosenBed = pickBed(chosenRoom, false);
      return {
        dormitoryId: chosenRoom.dormitoryId,
        dormitoryName: chosenRoom.dormitoryName,
        roomNumber: chosenRoom.roomNumber,
        bedNumber: chosenBed.bedNumber,
        score: 98,
        reason: `Step 1 (Same Dept & Same Batch): Matched with ${app.department} batchmates (${app.batch}) in ${chosenRoom.roomNumber}.`
      };
    }

    // Step 2: Same Department (any batch)
    const step2Candidates = eligibleRooms
      .map(room => ({
        room,
        matches: room.beds.filter(b => {
          if (b.status !== 'OCCUPIED') return false;
          const meta = getBedMeta(b);
          return Boolean(targetDept) && normalizeText(meta.dept) === targetDept;
        }).length
      }))
      .filter(item => item.matches > 0)
      .sort((a, b) => b.matches - a.matches || a.room.floorNumber - b.room.floorNumber);

    if (step2Candidates.length > 0) {
      const chosenRoom = step2Candidates[0].room;
      const chosenBed = pickBed(chosenRoom, false);
      return {
        dormitoryId: chosenRoom.dormitoryId,
        dormitoryName: chosenRoom.dormitoryName,
        roomNumber: chosenRoom.roomNumber,
        bedNumber: chosenBed.bedNumber,
        score: 92,
        reason: `Step 2 (Same Department): No open room in ${app.batch}; grouped with ${app.department} peers in ${chosenRoom.roomNumber}.`
      };
    }

    // Step 3: Same College
    const step3Candidates = eligibleRooms
      .map(room => ({
        room,
        matches: room.beds.filter(b => {
          if (b.status !== 'OCCUPIED') return false;
          const meta = getBedMeta(b);
          return Boolean(targetCollege) && normalizeText(meta.college) === targetCollege;
        }).length
      }))
      .filter(item => item.matches > 0)
      .sort((a, b) => b.matches - a.matches || a.room.floorNumber - b.room.floorNumber);

    if (step3Candidates.length > 0) {
      const chosenRoom = step3Candidates[0].room;
      const chosenBed = pickBed(chosenRoom, false);
      return {
        dormitoryId: chosenRoom.dormitoryId,
        dormitoryName: chosenRoom.dormitoryName,
        roomNumber: chosenRoom.roomNumber,
        bedNumber: chosenBed.bedNumber,
        score: 85,
        reason: `Step 3 (Same College): No open ${app.department} room; grouped with fellow ${app.college || 'college'} students in ${chosenRoom.roomNumber}.`
      };
    }

    // Step 4: Next available room (prefer empty room to start a new cohort cluster)
    const step4Rooms = [...eligibleRooms].sort(
      (a, b) => a.occupiedCount - b.occupiedCount || a.floorNumber - b.floorNumber || a.roomNumber.localeCompare(b.roomNumber)
    );
    const chosenRoom = step4Rooms[0];
    const chosenBed = pickBed(chosenRoom, false);
    return {
      dormitoryId: chosenRoom.dormitoryId,
      dormitoryName: chosenRoom.dormitoryName,
      roomNumber: chosenRoom.roomNumber,
      bedNumber: chosenBed.bedNumber,
      score: 78,
      reason: `Step 4 (New Group Room): Opened ${chosenRoom.roomNumber} for ${app.department} (${app.batch}).`
    };
  };

  // Accommodation Application (scores locally & persists/re-scores via Python RandomForest + PostgreSQL)
  const applyForAccommodation = (data: Omit<AccommodationApplication, 'id' | 'appliedDate' | 'status'>) => {
    const recommendation = findStepBasedAllocation(data, rooms, dormitories, departments, officialStudents);
    const appId = `app-${Date.now()}`;

    const newApp: AccommodationApplication = {
      ...data,
      id: appId,
      appliedDate: new Date().toISOString().split('T')[0],
      status: 'AI_RECOMMENDED',
      aiRecommendation: recommendation
    };

    setApplications(prev => [newApp, ...prev]);

    void fetch(`${BACKEND_API}/api/applications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newApp),
    })
      .then(res => (res.ok ? res.json() : null))
      .then(payload => {
        if (payload?.recommendation) {
          const mlRec = payload.recommendation;
          setApplications(prev =>
            prev.map(a =>
              a.id === appId
                ? {
                    ...a,
                    aiRecommendation: {
                      dormitoryId: mlRec.dormitoryId || recommendation.dormitoryId,
                      dormitoryName: mlRec.dormitoryName || recommendation.dormitoryName,
                      roomNumber: mlRec.roomNumber || recommendation.roomNumber,
                      bedNumber: mlRec.bedNumber || recommendation.bedNumber,
                      score: Math.round(mlRec.mlScore || recommendation.score),
                      reason: mlRec.reason || recommendation.reason
                    }
                  }
                : a
            )
          );
        }
      })
      .catch(() => {});

    logAudit('ACCOMMODATION_APPLICATION_SUBMITTED', `Student ${data.studentName} (${data.studentIdNumber}) submitted dormitory application.`);
  };

  // Allocate bed to student
  const allocateBed = (applicationId: string, dormName: string, roomNumber: string, bedNumber: string) => {
    const targetApp = applications.find(a => a.id === applicationId);

    setApplications(prev => prev.map(app =>
      app.id === applicationId
        ? {
          ...app,
          status: 'ALLOCATED',
          allocatedDorm: dormName,
          allocatedRoom: roomNumber,
          allocatedBed: bedNumber
        }
        : app
    ));

    // Update Room & Bed occupancy in visual matrix
    setRooms(prev => prev.map(room => {
      if (room.roomNumber === roomNumber) {
        const updatedBeds = room.beds.map(bed => {
          if (bed.bedNumber === bedNumber) {
            return {
              ...bed,
              status: 'OCCUPIED' as const,
              studentId: targetApp?.studentIdNumber,
              studentName: targetApp?.studentName,
              studentDepartment: targetApp?.department,
              studentBatch: targetApp?.batch,
              assignedDate: new Date().toISOString().split('T')[0]
            };
          }
          return bed;
        });

        const occupiedCount = updatedBeds.filter(b => b.status === 'OCCUPIED').length;
        return {
          ...room,
          occupiedCount,
          status: occupiedCount >= room.capacity ? ('FULL' as const) : ('AVAILABLE' as const),
          beds: updatedBeds
        };
      }
      return room;
    }));

    // Update dorm stats
    setDormitories(prev => prev.map(dorm => {
      if (dorm.name.includes(dormName.split(' ')[0])) {
        return { ...dorm, occupiedBeds: dorm.occupiedBeds + 1 };
      }
      return dorm;
    }));

    syncPostgres(`/api/applications/${applicationId}/allocate`, 'POST', {
      dormName,
      roomNumber,
      bedNumber,
      studentIdNumber: targetApp?.studentIdNumber,
      studentName: targetApp?.studentName,
      department: targetApp?.department,
      batch: targetApp?.batch
    });

    logAudit('BED_ALLOCATED', `Bed ${bedNumber} in ${roomNumber} allocated to application ${applicationId}`);
  };

  // Run AI batch auto-allocation following strict step-by-step hierarchy
  const runAiAutoAllocation = () => {
    let count = 0;
    const today = new Date().toISOString().split('T')[0];

    // Clone working room & bed pool so sequential placements group incoming peers dynamically
    const workingRooms: Room[] = rooms.map(r => ({
      ...r,
      beds: r.beds.map(b => ({ ...b }))
    }));

    // Prioritize Special Case applications first, then standard applications
    const pendingApps = applications.filter(a => a.status === 'PENDING' || a.status === 'AI_RECOMMENDED');
    const orderedPending = [...pendingApps].sort((a, b) => Number(b.specialNeeds) - Number(a.specialNeeds));

    const allocatedResults = new Map<string, { rec: NonNullable<AccommodationApplication['aiRecommendation']>; }>();

    for (const app of orderedPending) {
      const rec = findStepBasedAllocation(app, workingRooms, dormitories, departments, officialStudents);
      allocatedResults.set(app.id, { rec });
      count++;

      // Occupy the assigned bed in workingRooms so subsequent batchmates/deptmates join the same room
      const roomIdx = workingRooms.findIndex(r => r.roomNumber === rec.roomNumber);
      if (roomIdx !== -1) {
        const room = workingRooms[roomIdx];
        const bedIdx = room.beds.findIndex(b => b.bedNumber === rec.bedNumber && b.status === 'AVAILABLE');
        if (bedIdx !== -1) {
          room.beds[bedIdx] = {
            ...room.beds[bedIdx],
            status: 'OCCUPIED',
            studentId: app.studentIdNumber,
            studentName: app.studentName,
            studentDepartment: app.department,
            studentBatch: app.batch,
            assignedDate: today
          };
          const occupiedCount = room.beds.filter(b => b.status === 'OCCUPIED').length;
          room.occupiedCount = occupiedCount;
          room.status = occupiedCount >= room.capacity ? 'FULL' : 'AVAILABLE';
        }
      }
      const res = allocatedResults.get(app.id);
      if (res) {
        syncPostgres(`/api/applications/${app.id}/allocate`, 'POST', {
          dormName: res.rec.dormitoryName,
          roomNumber: res.rec.roomNumber,
          bedNumber: res.rec.bedNumber,
          studentIdNumber: app.studentIdNumber,
          studentName: app.studentName,
          department: app.department,
          batch: app.batch
        });
      }
    }

    setApplications(prev =>
      prev.map(app => {
        const res = allocatedResults.get(app.id);
        if (!res) return app;
        return {
          ...app,
          status: 'ALLOCATED',
          aiRecommendation: res.rec,
          allocatedDorm: res.rec.dormitoryName,
          allocatedRoom: res.rec.roomNumber,
          allocatedBed: res.rec.bedNumber
        };
      })
    );

    setRooms(workingRooms);

    // Sync dormitory occupied bed counts from workingRooms
    setDormitories(prev =>
      prev.map(dorm => {
        const dormRooms = workingRooms.filter(r => r.dormitoryId === dorm.id);
        if (dormRooms.length === 0) return dorm;
        const roomOccupiedSum = dormRooms.reduce((sum, r) => sum + r.occupiedCount, 0);
        return {
          ...dorm,
          occupiedBeds: Math.max(dorm.occupiedBeds, roomOccupiedSum)
        };
      })
    );

    logAudit('AI_BATCH_ALLOCATION_RUN', `Step-by-step AI Smart Allocation completed for ${count} student applications.`);
    return {
      count,
      message: `Allocated ${count} student(s) following Special Case -> Step 1 (Same Dept & Batch) -> Step 2 (Same Dept) -> Step 3 (Same College) rules.`
    };
  };

  // Maintenance Complaint
  const submitComplaint = (data: Omit<MaintenanceComplaint, 'id' | 'ticketNumber' | 'createdAt' | 'status'>): MaintenanceComplaint => {
    const newComplaint: MaintenanceComplaint = {
      ...data,
      id: `maint-${Date.now()}`,
      ticketNumber: `WCU-MNT-2024-${String(complaints.length + 1).padStart(3, '0')}`,
      createdAt: new Date().toLocaleString(),
      status: 'SUBMITTED'
    };

    setComplaints(prev => [newComplaint, ...prev]);
    syncPostgres('/api/complaints', 'POST', newComplaint);
    logAudit('MAINTENANCE_COMPLAINT_SUBMITTED', `Complaint ${newComplaint.ticketNumber} logged for room ${data.roomNumber}`);
    return newComplaint;
  };

  const updateComplaintStatus = (id: string, status: MaintenanceComplaint['status'], repairNotes?: string) => {
    setComplaints(prev => prev.map(c =>
      c.id === id
        ? {
          ...c,
          status,
          repairNotes: repairNotes || c.repairNotes,
          completedAt: status === 'COMPLETED' ? new Date().toLocaleString() : c.completedAt,
          ...(status === 'COMPLETED' ? { studentVerificationStatus: 'PENDING' as const } : {})
        }
        : c
    ));
    syncPostgres(`/api/complaints/${id}`, 'PATCH', {
      status,
      repairNotes,
      assignedStaffName: currentUser?.name,
    });
    logAudit('MAINTENANCE_STATUS_UPDATED', `Ticket ${id} status moved to ${status}`);
  };

  const acknowledgeComplaintAsDorm = (id: string, note?: string) => {
    const staffName = currentUser?.name || 'Dormitory Staff';
    setComplaints(prev => prev.map(c =>
      c.id === id
        ? {
          ...c,
          dormStaffNotified: true,
          dormStaffAcknowledged: true,
          dormStaffName: staffName,
          dormStaffNote: note || c.dormStaffNote,
          dormStaffAcknowledgedAt: new Date().toLocaleString(),
        }
        : c
    ));
    syncPostgres(`/api/complaints/${id}`, 'PATCH', {
      dormStaffAcknowledged: true,
      dormStaffName: staffName,
      dormStaffNote: note,
    });
    logAudit('MAINTENANCE_DORM_ACKNOWLEDGED', `Dormitory staff ${staffName} acknowledged ticket ${id}.`);
  };

  const verifyComplaintAsStudent = (id: string, decision: 'VERIFIED' | 'REOPENED', note?: string) => {
    setComplaints(prev => prev.map(c =>
      c.id === id
        ? {
          ...c,
          studentVerificationStatus: decision,
          studentVerificationNote: note,
          studentVerifiedAt: new Date().toLocaleString(),
          status: decision === 'VERIFIED' ? 'VERIFIED' : 'IN_PROGRESS',
        }
        : c
    ));
    syncPostgres(`/api/complaints/${id}`, 'PATCH', {
      studentVerificationStatus: decision,
      studentVerificationNote: note,
    });
    logAudit('MAINTENANCE_STUDENT_VERIFIED', `Student marked ticket ${id} as ${decision}.`);
  };

  // Dormitory Management
  const addDormitory = (dormData: Omit<Dormitory, 'id'>) => {
    const newDorm: Dormitory = {
      ...dormData,
      id: `dorm-${Date.now()}`
    };
    setDormitories(prev => {
      const next = [...prev, newDorm];
      syncCollectionToServer('dormitories', next);
      return next;
    });
    logAudit('DORMITORY_ADDED', `Super Admin added dormitory block: ${newDorm.name} (${newDorm.blockNumber})`);
  };

  const deleteDormitory = (dormId: string) => {
    const dormToDelete = dormitories.find(d => d.id === dormId);
    setDormitories(prev => {
      const next = prev.filter(d => d.id !== dormId);
      syncCollectionToServer('dormitories', next);
      return next;
    });
    logAudit('DORMITORY_DELETED', `Super Admin deleted dormitory block: ${dormToDelete?.name || dormId}`);
    return { success: true, message: `Dormitory ${dormToDelete?.name || dormId} successfully deleted.` };
  };

  // Maintenance Admin Oversight & Audit
  const adminAuditComplaint = (id: string, status: 'VERIFIED_OK' | 'DISCREPANCY_FLAGGED', notes: string) => {
    setComplaints(prev => prev.map(c => 
      c.id === id 
        ? {
            ...c,
            adminVerificationStatus: status,
            adminAuditNotes: notes,
            status: status === 'DISCREPANCY_FLAGGED' ? 'IN_PROGRESS' : c.status
          }
        : c
    ));
    syncPostgres(`/api/complaints/${id}`, 'PATCH', {
      adminVerificationStatus: status,
      adminAuditNotes: notes,
      ...(status === 'DISCREPANCY_FLAGGED' ? { status: 'IN_PROGRESS' } : {})
    });
    logAudit('MAINTENANCE_AUDITED', `Super Admin audited ticket ${id}: Status = ${status}. Notes: ${notes}`);
  };

  // Property Management
  const addProperty = (prop: Omit<Property, 'id'>) => {
    const newProp: Property = { ...prop, id: `prop-${Date.now()}` };
    setProperties(prev => [newProp, ...prev]);
    syncPostgres('/api/properties', 'POST', newProp);
    logAudit('PROPERTY_REGISTERED', `Registered new asset: ${prop.propertyCode} - ${prop.name}`);
  };

  const updatePropertyCondition = (id: string, condition: Property['condition']) => {
    setProperties(prev => prev.map(p => p.id === id ? { ...p, condition } : p));
    syncPostgres(`/api/properties/${id}`, 'PATCH', { condition });
    logAudit('PROPERTY_CONDITION_CHANGED', `Property ${id} condition updated to ${condition}`);
  };

  const transferProperty = (id: string, newBuilding: string, newRoom: string) => {
    setProperties(prev => prev.map(p =>
      p.id === id
        ? { ...p, buildingName: newBuilding, roomNumber: newRoom }
        : p
    ));
    syncPostgres(`/api/properties/${id}/transfer`, 'POST', { buildingName: newBuilding, roomNumber: newRoom });
    logAudit('PROPERTY_TRANSFERRED', `Transferred property ${id} to ${newBuilding} / ${newRoom}`);
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        role: currentUser?.role || null,
        setCurrentUser,
        login,
        loginWithServerCheck,
        logout,
        switchRole,
        sendTemporaryIdToEmail,
        verifyTemporaryIdCode,
        verifyStudentLoginOtp,
        verifyUserLoginOtp,
        validateStudentForEmailTempId,
        verifyStaffTempIdAndActivate,
        changeCredentialsByEmail,
        notifications,
        emailChangeRequests,
        markNotificationRead,
        markAllNotificationsRead,
        reviewEmailChangeRequest,
        refreshFromServer,
        serverOnline,
        officialStudents,
        verifyStudentSelfAgainstAdminFile,
        alignAllStudentIdsToBatch,
        registerAndVerifyStudent,
        updateUserProfileAvatar,
        generateStudentIdCardOnce,
        colleges,
        departments,
        batches,
        semesters,
        dormitories,
        rooms,
        applications,
        properties,
        complaints,
        auditLogs,
        allUsers,
        addOfficialStudentsBulk,
        addOfficialStudentSingle,
        updateOfficialStudentStatus,
        updateOfficialStudentRecord,
        deleteOfficialStudent,
        addCollege,
        updateCollege,
        deleteCollege,
        addDepartment,
        updateDepartment,
        deleteDepartment,
        addDormitory,
        deleteDormitory,
        addStaffUser,
        updateStaffUser,
        applyForAccommodation,
        allocateBed,
        runAiAutoAllocation,
        submitComplaint,
        updateComplaintStatus,
        acknowledgeComplaintAsDorm,
        verifyComplaintAsStudent,
        adminAuditComplaint,
        addProperty,
        updatePropertyCondition,
        transferProperty
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
