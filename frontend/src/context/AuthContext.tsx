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
  SystemAuditLog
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

interface AuthContextType {
  currentUser: User | null;
  role: UserRole | null;
  setCurrentUser: (user: User | null) => void;
  login: (identifier: string, password?: string) => { success: boolean; message?: string };
  logout: () => void;
  switchRole: (role: UserRole) => void;

  // Verification & Registration
  officialStudents: OfficialStudentRecord[];
  registerAndVerifyStudent: (data: {
    studentCategory?: StudentCategory;
    studentId: string;
    entranceId?: string;
    nationalIdFan?: string;
    fullName: string;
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
  addStaffUser: (user: Omit<User, 'id' | 'status'>) => void;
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
  adminAuditComplaint: (id: string, status: 'VERIFIED_OK' | 'DISCREPANCY_FLAGGED', notes: string) => void;

  // Property Actions
  addProperty: (property: Omit<Property, 'id'>) => void;
  updatePropertyCondition: (id: string, condition: Property['condition']) => void;
  transferProperty: (id: string, newBuilding: string, newRoom: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Load or initialize state from localStorage
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('wu_current_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [officialStudents, setOfficialStudents] = useState<OfficialStudentRecord[]>(() => {
    const saved = localStorage.getItem('wu_official_students');
    if (!saved) return INITIAL_OFFICIAL_STUDENTS;
    const parsed: OfficialStudentRecord[] = JSON.parse(saved);
    const existingIds = new Set(parsed.map(s => s.id));
    const missingSeeds = INITIAL_OFFICIAL_STUDENTS.filter(s => !existingIds.has(s.id));
    return missingSeeds.length > 0 ? [...parsed, ...missingSeeds] : parsed;
  });

  const [colleges, setColleges] = useState<College[]>(() => {
    const saved = localStorage.getItem('wu_colleges');
    return saved ? JSON.parse(saved) : INITIAL_COLLEGES;
  });

  const [departments, setDepartments] = useState<Department[]>(() => {
    const saved = localStorage.getItem('wu_departments');
    return saved ? JSON.parse(saved) : INITIAL_DEPARTMENTS;
  });

  const [batches] = useState<Batch[]>(INITIAL_BATCHES);
  const [semesters] = useState<Semester[]>(INITIAL_SEMESTERS);

  const [dormitories, setDormitories] = useState<Dormitory[]>(() => {
    const saved = localStorage.getItem('wu_dormitories');
    return saved ? JSON.parse(saved) : INITIAL_DORMITORIES;
  });

  const [rooms, setRooms] = useState<Room[]>(() => {
    const saved = localStorage.getItem('wu_rooms');
    return saved ? JSON.parse(saved) : INITIAL_ROOMS;
  });

  const [applications, setApplications] = useState<AccommodationApplication[]>(() => {
    const saved = localStorage.getItem('wu_applications');
    return saved ? JSON.parse(saved) : INITIAL_APPLICATIONS;
  });

  const [properties, setProperties] = useState<Property[]>(() => {
    const saved = localStorage.getItem('wu_properties');
    if (!saved) return INITIAL_PROPERTIES;
    const parsed: Property[] = JSON.parse(saved);
    const seedMap = new Map(INITIAL_PROPERTIES.map(p => [p.id, p]));
    return parsed.map(item => {
      const seed = seedMap.get(item.id);
      if (seed && !item.imageUrl && (!item.images || item.images.length === 0)) {
        return { ...item, imageUrl: seed.imageUrl, images: seed.images };
      }
      return item;
    });
  });

  const [complaints, setComplaints] = useState<MaintenanceComplaint[]>(() => {
    const saved = localStorage.getItem('wu_complaints');
    return saved ? JSON.parse(saved) : INITIAL_MAINTENANCE_COMPLAINTS;
  });

  const [auditLogs, setAuditLogs] = useState<SystemAuditLog[]>(() => {
    const saved = localStorage.getItem('wu_audit_logs');
    return saved ? JSON.parse(saved) : INITIAL_AUDIT_LOGS;
  });

  const [allUsers, setAllUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem('wu_all_users');
    return saved ? JSON.parse(saved) : INITIAL_USERS;
  });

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

  // Role-based Login handler with ID number / email and password
  const login = (identifier: string, password?: string): { success: boolean; message?: string } => {
    const trimmed = identifier.trim().toLowerCase();
    const cleanPass = password?.trim() || '';

    if (!trimmed) {
      return { success: false, message: 'Please enter your Student ID or Official Staff Email.' };
    }

    // Check if matching predefined user by studentId or email
    const matched = allUsers.find(u =>
      u.email.toLowerCase() === trimmed ||
      (u.studentId && u.studentId.toLowerCase() === trimmed)
    );

    if (!matched) {
      return {
        success: false,
        message: 'Account not found. Please verify your Student ID or Email.'
      };
    }

    // Check password: if custom password exists on user record, enforce it strictly; otherwise allow default demo password 'password123'
    if (matched.password) {
      if (cleanPass !== matched.password) {
        return {
          success: false,
          message: 'Incorrect password. Please try again.'
        };
      }
    } else if (cleanPass && cleanPass !== 'password123') {
      return {
        success: false,
        message: 'Incorrect password. Please try again.'
      };
    }

    setCurrentUser(matched);
    logAudit('USER_LOGIN', `User ${matched.name} (${matched.role}) logged in successfully via ${matched.studentId || matched.email}.`);
    return { success: true };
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

      // Generate official WCU/batch/**** ID strictly from the registration date year!
      const batchYear = String(new Date().getFullYear());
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
        email: `${generatedStudentId.toLowerCase().replace(/[^a-z0-9]/g, '')}@wachemo.edu.et`,
        role: 'STUDENT',
        studentId: generatedStudentId,
        entranceId: cleanEntranceId,
        nationalIdFan: fanDigits,
        studentCategory: category,
        idCardGenerated: false,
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

      logAudit('NEW_STUDENT_AUTO_ID_REGISTERED', `${category} student ${officialRecord.fullName} (Entrance: ${cleanEntranceId}) verified and assigned ID ${generatedStudentId}.`);

      return {
        success: true,
        generatedStudentId,
        matchedRecord: updatedRecord,
        message: `Verification Confirmed! Your official Wachemo University Student ID has been generated: ${generatedStudentId}`
      };
    }

    // SENIOR STUDENT FLOW (Existing behavior)
    const cleanId = data.studentId.trim().toUpperCase();

    // 1. Check if student ID already registered
    const existingUser = allUsers.find(u => u.studentId?.toUpperCase() === cleanId);
    if (existingUser) {
      return {
        success: false,
        message: 'Security Alert: This Student ID is already registered and has an active account. Multiple accounts per ID are prohibited.'
      };
    }

    // 2. Locate in Official Registrar List
    const officialRecord = officialStudents.find(
      s => s.studentId.toUpperCase() === cleanId
    );

    if (!officialRecord) {
      logAudit('REGISTRATION_FAILED_NO_RECORD', `Attempted registration for non-existent ID: ${cleanId}`);
      return {
        success: false,
        message: 'Official Verification Failed: Student ID not found in Wachemo University official registrar records. Please contact your College Registrar or Super Admin.'
      };
    }

    // 3. Compare submitted information against official record
    const nameMatch = officialRecord.fullName.trim().toLowerCase() === cleanName;
    const collegeMatch = officialRecord.collegeName === data.collegeName;
    const departmentMatch = officialRecord.departmentName === data.departmentName;
    const batchMatch = officialRecord.batch === data.batch;
    const semesterMatch = officialRecord.semester === data.semester;

    const allMatched = nameMatch && collegeMatch && departmentMatch && batchMatch && semesterMatch;

    if (!allMatched) {
      // Flag the record for Super Admin review
      setOfficialStudents(prev => prev.map(s =>
        s.id === officialRecord.id
          ? { ...s, status: 'FLAGGED', notes: `Registration submitted with mismatched fields: ${!nameMatch ? '[Name Mismatch] ' : ''}${!collegeMatch ? '[College Mismatch] ' : ''}${!departmentMatch ? '[Dept Mismatch] ' : ''}` }
          : s
      ));

      logAudit('REGISTRATION_FLAGGED', `Registration for ${cleanId} flagged due to data discrepancy.`);

      return {
        success: false,
        flagReason: 'Data Mismatch: Some details do not match official university records. Your submission has been flagged for Super Admin manual review.',
        message: 'Data Mismatch: The submitted details do not match the official student roster. The record has been flagged for Administrator review.'
      };
    }

    // 4. Exact Match: Verify and approve student account with their uploaded photo
    const newStudentUser: User = {
      id: `user-stu-${Date.now()}`,
      name: officialRecord.fullName,
      amharicName: officialRecord.amharicName,
      email: `${cleanId.toLowerCase().replace(/[^a-z0-9]/g, '')}@wachemo.edu.et`,
      role: 'STUDENT',
      studentId: officialRecord.studentId,
      studentCategory: 'SENIOR',
      idCardGenerated: false,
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

      const filtered = newRecords.filter(r => {
        const sid = (r.studentId || '').trim().toUpperCase();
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
    logAudit('OFFICIAL_ROSTER_BULK_IMPORT', `Super Admin imported ${newRecords.length} records into official student registry.`);
  };

  const addOfficialStudentSingle = (record: Omit<OfficialStudentRecord, 'id' | 'uploadedAt' | 'isRegistered'>) => {
    const newRecord: OfficialStudentRecord = {
      ...record,
      id: `rec-${Date.now()}`,
      uploadedAt: new Date().toISOString().split('T')[0],
      isRegistered: false
    };
    setOfficialStudents(prev => [newRecord, ...prev]);
    logAudit('OFFICIAL_STUDENT_ADDED_MANUAL', `Added official student: ${record.fullName} (${record.studentId})`);
  };

  const updateOfficialStudentStatus = (id: string, status: OfficialStudentRecord['status']) => {
    setOfficialStudents(prev => prev.map(s => s.id === id ? { ...s, status } : s));
    logAudit('STUDENT_STATUS_UPDATE', `Updated student record ${id} status to ${status}`);
  };

  const updateOfficialStudentRecord = (id: string, updated: Partial<OfficialStudentRecord>) => {
    setOfficialStudents(prev => prev.map(s => s.id === id ? { ...s, ...updated } : s));
    logAudit('STUDENT_RECORD_UPDATED', `Admin updated official student record: ${updated.fullName || id}`);
  };

  const deleteOfficialStudent = (id: string) => {
    setOfficialStudents(prev => prev.filter(s => s.id !== id));
    logAudit('STUDENT_RECORD_DELETED', `Deleted student record ${id} from official database.`);
  };

  // Academic Structure
  const addCollege = (college: Omit<College, 'id'>) => {
    const newCol: College = { ...college, id: `col-${Date.now()}` };
    setColleges(prev => [...prev, newCol]);
    logAudit('COLLEGE_CREATED', `Created college: ${college.name} (${college.code})`);
  };

  const updateCollege = (id: string, updated: Partial<College>) => {
    const existing = colleges.find(c => c.id === id);
    if (!existing) return { success: false, message: 'College not found.' };

    setColleges(prev => prev.map(c => c.id === id ? { ...c, ...updated } : c));

    // If college name changed, sync departments and students
    if (updated.name && updated.name !== existing.name) {
      setDepartments(prev => prev.map(d => d.collegeId === id ? { ...d, collegeName: updated.name! } : d));
      setOfficialStudents(prev => prev.map(s => s.collegeName === existing.name ? { ...s, collegeName: updated.name! } : s));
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

    setColleges(prev => prev.filter(c => c.id !== id));
    setDepartments(prev => prev.filter(d => d.collegeId !== id));
    logAudit('COLLEGE_DELETED', `Deleted college: ${target.name}`);
    return { success: true, message: `College '${target.name}' deleted successfully.` };
  };

  const addDepartment = (dept: Omit<Department, 'id'>) => {
    const newDept: Department = { ...dept, id: `dept-${Date.now()}` };
    setDepartments(prev => [...prev, newDept]);
    logAudit('DEPARTMENT_CREATED', `Created department: ${dept.name} under ${dept.collegeName}`);
  };

  const updateDepartment = (id: string, updated: Partial<Department>) => {
    const existing = departments.find(d => d.id === id);
    if (!existing) return { success: false, message: 'Department not found.' };

    setDepartments(prev => prev.map(d => d.id === id ? { ...d, ...updated } : d));

    // If department name changed, sync students
    if (updated.name && updated.name !== existing.name) {
      setOfficialStudents(prev => prev.map(s => s.departmentName === existing.name ? { ...s, departmentName: updated.name! } : s));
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

    setDepartments(prev => prev.filter(d => d.id !== id));
    logAudit('DEPARTMENT_DELETED', `Deleted department: ${target.name}`);
    return { success: true, message: `Department '${target.name}' deleted successfully.` };
  };

  // Staff Management (Super Admin adds and controls all staff)
  const addStaffUser = (user: Omit<User, 'id' | 'status'>) => {
    const newUser: User = {
      ...user,
      id: `staff-${Date.now()}`,
      status: 'ACTIVE'
    };
    setAllUsers(prev => [...prev, newUser]);
    logAudit('STAFF_USER_CREATED', `Admin registered staff member: ${user.name} (${user.role})`);
  };

  const updateStaffUser = (id: string, updated: Partial<User>) => {
    setAllUsers(prev => prev.map(u => u.id === id ? { ...u, ...updated } : u));
    if (currentUser?.id === id) {
      setCurrentUser(prev => prev ? { ...prev, ...updated } : prev);
    }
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

  // Accommodation Application
  const applyForAccommodation = (data: Omit<AccommodationApplication, 'id' | 'appliedDate' | 'status'>) => {
    const recommendation = findStepBasedAllocation(data, rooms, dormitories, departments, officialStudents);

    const newApp: AccommodationApplication = {
      ...data,
      id: `app-${Date.now()}`,
      appliedDate: new Date().toISOString().split('T')[0],
      status: 'AI_RECOMMENDED',
      aiRecommendation: recommendation
    };

    setApplications(prev => [newApp, ...prev]);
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
      ticketNumber: `WU-MNT-2024-${String(complaints.length + 1).padStart(3, '0')}`,
      createdAt: new Date().toLocaleString(),
      status: 'SUBMITTED'
    };

    setComplaints(prev => [newComplaint, ...prev]);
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
          completedAt: status === 'COMPLETED' ? new Date().toLocaleString() : c.completedAt
        }
        : c
    ));
    logAudit('MAINTENANCE_STATUS_UPDATED', `Ticket ${id} status moved to ${status}`);
  };

  // Dormitory Management
  const addDormitory = (dormData: Omit<Dormitory, 'id'>) => {
    const newDorm: Dormitory = {
      ...dormData,
      id: `dorm-${Date.now()}`
    };
    setDormitories(prev => [...prev, newDorm]);
    logAudit('DORMITORY_ADDED', `Super Admin added dormitory block: ${newDorm.name} (${newDorm.blockNumber})`);
  };

  const deleteDormitory = (dormId: string) => {
    const dormToDelete = dormitories.find(d => d.id === dormId);
    setDormitories(prev => prev.filter(d => d.id !== dormId));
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
    logAudit('MAINTENANCE_AUDITED', `Super Admin audited ticket ${id}: Status = ${status}. Notes: ${notes}`);
  };

  // Property Management
  const addProperty = (prop: Omit<Property, 'id'>) => {
    const newProp: Property = { ...prop, id: `prop-${Date.now()}` };
    setProperties(prev => [newProp, ...prev]);
    logAudit('PROPERTY_REGISTERED', `Registered new asset: ${prop.propertyCode} - ${prop.name}`);
  };

  const updatePropertyCondition = (id: string, condition: Property['condition']) => {
    setProperties(prev => prev.map(p => p.id === id ? { ...p, condition } : p));
    logAudit('PROPERTY_CONDITION_CHANGED', `Property ${id} condition updated to ${condition}`);
  };

  const transferProperty = (id: string, newBuilding: string, newRoom: string) => {
    setProperties(prev => prev.map(p =>
      p.id === id
        ? { ...p, buildingName: newBuilding, roomNumber: newRoom }
        : p
    ));
    logAudit('PROPERTY_TRANSFERRED', `Transferred property ${id} to ${newBuilding} / ${newRoom}`);
  };

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        role: currentUser?.role || null,
        setCurrentUser,
        login,
        logout,
        switchRole,
        officialStudents,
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
