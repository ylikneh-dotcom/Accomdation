import fs from 'fs';
import path from 'path';

export type UserRole =
  | 'SUPER_ADMIN'
  | 'STUDENT'
  | 'DORMITORY_MANAGER'
  | 'ACCOMMODATION_OFFICER'
  | 'PROPERTY_MANAGER'
  | 'MAINTENANCE_STAFF';

export interface SystemNotification {
  id: string;
  title: string;
  amharicTitle?: string;
  message: string;
  amharicMessage?: string;
  type: 'INFO' | 'SUCCESS' | 'WARNING' | 'URGENT';
  category: 'MAINTENANCE' | 'REGISTRATION' | 'ROSTER' | 'ALLOCATION' | 'EMAIL_SECURITY' | 'PROPERTY' | 'SYSTEM';
  targetRoles: UserRole[];
  targetUserIds?: string[];
  readBy: string[];
  createdAt: string;
  relatedId?: string;
  relatedTab?: string;
}

export interface EmailChangeRequest {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  currentEmail: string;
  requestedEmail: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  requestedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  adminNotes?: string;
}

export interface SharedState {
  version: number;
  updatedAt: string;
  colleges: any[];
  departments: any[];
  officialStudents: any[];
  allUsers: any[];
  dormitories: any[];
  rooms: any[];
  applications: any[];
  properties: any[];
  complaints: any[];
  auditLogs: any[];
  notifications: SystemNotification[];
  emailChangeRequests: EmailChangeRequest[];
}

const DATA_DIR = path.resolve(__dirname, '../data');
const STATE_FILE = path.join(DATA_DIR, 'shared_state.json');

function buildInitialState(): SharedState {
  const colleges = [
    {
      id: 'col-1',
      name: 'College of Engineering and Technology',
      amharicName: 'ኢንጂነሪንግና ቴክኖሎጂ ኮሌጅ',
      code: 'ENGTECH',
      description: 'Faculty of Engineering, Computing, and Advanced Technologies',
      isActive: true,
    },
    {
      id: 'col-2',
      name: 'College of Natural and Computational Sciences',
      amharicName: 'የተፈጥሮና ኮምፒውቴሽናል ሳይንስ ኮሌጅ',
      code: 'CNCS',
      description: 'Faculty of Pure and Applied Sciences',
      isActive: true,
    },
    {
      id: 'col-3',
      name: 'College of Medicine and Health Sciences',
      amharicName: 'የሕክምናና ጤና ሳይንስ ኮሌጅ',
      code: 'CMHS',
      description: 'Comprehensive Health, Clinical Medicine and Nursing School',
      isActive: true,
    },
    {
      id: 'col-4',
      name: 'College of Business and Economics',
      amharicName: 'ቢዝነስና ኢኮኖሚክስ ኮሌጅ',
      code: 'CBE',
      description: 'School of Commerce, Management and Financial Studies',
      isActive: true,
    },
    {
      id: 'col-5',
      name: 'College of Agricultural Sciences',
      amharicName: 'የግብርና ሳይንስ ኮሌጅ',
      code: 'AGRI',
      description: 'Faculty of Plant Sciences, Animal Production and Rural Economics',
      isActive: true,
    },
  ];

  const departments = [
    { id: 'dept-1', collegeId: 'col-1', collegeName: 'College of Engineering and Technology', name: 'Software Engineering', amharicName: 'ሶፍትዌር ኢንጂነሪንግ', code: 'SE', isActive: true },
    { id: 'dept-2', collegeId: 'col-1', collegeName: 'College of Engineering and Technology', name: 'Electrical & Computer Engineering', amharicName: 'ኤሌክትሪካልና ኮምፒውተር ኢንጂነሪንግ', code: 'ECE', isActive: true },
    { id: 'dept-3', collegeId: 'col-1', collegeName: 'College of Engineering and Technology', name: 'Mechanical Engineering', amharicName: 'ሜካኒካል ኢንጂነሪንግ', code: 'ME', isActive: true },
    { id: 'dept-4', collegeId: 'col-1', collegeName: 'College of Engineering and Technology', name: 'Civil Engineering', amharicName: 'ሲቪል ኢንጂነሪንግ', code: 'CE', isActive: true },
    { id: 'dept-5', collegeId: 'col-2', collegeName: 'College of Natural and Computational Sciences', name: 'Computer Science', amharicName: 'ኮምፒውተር ሳይንስ', code: 'CS', isActive: true },
    { id: 'dept-6', collegeId: 'col-2', collegeName: 'College of Natural and Computational Sciences', name: 'Mathematics', amharicName: 'ሒሳብ', code: 'MATH', isActive: true },
    { id: 'dept-7', collegeId: 'col-2', collegeName: 'College of Natural and Computational Sciences', name: 'Statistics', amharicName: 'ስታቲስቲክስ', code: 'STAT', isActive: true },
    { id: 'dept-8', collegeId: 'col-3', collegeName: 'College of Medicine and Health Sciences', name: 'Medicine (MD)', amharicName: 'ሕክምና', code: 'MED', isActive: true },
    { id: 'dept-9', collegeId: 'col-3', collegeName: 'College of Medicine and Health Sciences', name: 'Public Health', amharicName: 'የሕዝብ ጤና', code: 'PH', isActive: true },
    { id: 'dept-10', collegeId: 'col-3', collegeName: 'College of Medicine and Health Sciences', name: 'Nursing', amharicName: 'ነርሲንግ', code: 'NURS', isActive: true },
    { id: 'dept-11', collegeId: 'col-4', collegeName: 'College of Business and Economics', name: 'Accounting and Finance', amharicName: 'አካውንቲንግና ፋይናንስ', code: 'ACC', isActive: true },
    { id: 'dept-12', collegeId: 'col-4', collegeName: 'College of Business and Economics', name: 'Management', amharicName: 'ማኔጅመንት', code: 'MGMT', isActive: true },
    { id: 'dept-13', collegeId: 'col-4', collegeName: 'College of Business and Economics', name: 'Economics', amharicName: 'ኢኮኖሚክስ', code: 'ECON', isActive: true },
    { id: 'dept-14', collegeId: 'col-5', collegeName: 'College of Agricultural Sciences', name: 'Plant Science', amharicName: 'ዕፅዋት ሳይንስ', code: 'PLNT', isActive: true },
    { id: 'dept-15', collegeId: 'col-5', collegeName: 'College of Agricultural Sciences', name: 'Animal Science', amharicName: 'እንስሳት ሳይንስ', code: 'ANML', isActive: true },
  ];

  const officialStudents = [
    { id: 'rec-1', studentId: 'WCU/2024/0001', studentCategory: 'SENIOR', fullName: 'Abebe Kebede Tadesse', amharicName: 'አበበ ከበደ ታደሰ', collegeName: 'College of Engineering and Technology', departmentName: 'Software Engineering', batch: 'Batch 2024', semester: 'Semester 1', gender: 'MALE', status: 'VERIFIED', isRegistered: true, uploadedAt: '2024-10-01', notes: 'Official registrar intake roster' },
    { id: 'rec-2', studentId: 'WCU/2024/0002', studentCategory: 'SENIOR', fullName: 'Tigist Haile Mengistu', amharicName: 'ትዕግስት ኃይሌ መንግስቱ', collegeName: 'College of Natural and Computational Sciences', departmentName: 'Computer Science', batch: 'Batch 2024', semester: 'Semester 1', gender: 'FEMALE', status: 'VERIFIED', isRegistered: false, uploadedAt: '2024-10-01', notes: 'Eligible for online registration' },
    { id: 'rec-3', studentId: 'WCU/2023/0003', studentCategory: 'SENIOR', fullName: 'Daniel Getachew Bekele', amharicName: 'ዳንኤል ጌታቸው በቀለ', collegeName: 'College of Business and Economics', departmentName: 'Accounting and Finance', batch: 'Batch 2023', semester: 'Semester 2', gender: 'MALE', status: 'VERIFIED', isRegistered: false, uploadedAt: '2024-10-01', notes: 'Eligible for online registration' },
    { id: 'rec-4', studentId: 'WCU/2024/0004', studentCategory: 'SENIOR', fullName: 'Meron Alemayehu Zewde', amharicName: 'ሜሮን አለማየሁ ዘውዴ', collegeName: 'College of Medicine and Health Sciences', departmentName: 'Public Health', batch: 'Batch 2024', semester: 'Semester 1', gender: 'FEMALE', status: 'VERIFIED', isRegistered: false, uploadedAt: '2024-10-01', notes: 'Eligible for online registration' },
    { id: 'rec-5', studentId: 'WCU/2022/0005', studentCategory: 'SENIOR', fullName: 'Yonas Berhanu Tefera', amharicName: 'ዮናስ ብርሃኑ ተፈራ', collegeName: 'College of Engineering and Technology', departmentName: 'Electrical & Computer Engineering', batch: 'Batch 2022', semester: 'Semester 1', gender: 'MALE', status: 'VERIFIED', isRegistered: false, uploadedAt: '2024-10-01', notes: 'Eligible for online registration' },
    { id: 'rec-6', studentId: 'WCU/2024/0006', studentCategory: 'SENIOR', fullName: 'Selamawit Desta Kassa', amharicName: 'ሰላማዊት ደስታ ካሳ', collegeName: 'College of Agricultural Sciences', departmentName: 'Plant Science', batch: 'Batch 2024', semester: 'Semester 1', gender: 'FEMALE', status: 'VERIFIED', isRegistered: false, uploadedAt: '2024-10-01', notes: 'Eligible for online registration' },
    { id: 'rec-7', studentId: 'WCU/2023/0007', studentCategory: 'SENIOR', fullName: 'Biruk Wolde Gidey', amharicName: 'ብሩክ ወልዴ ጊደይ', collegeName: 'College of Engineering and Technology', departmentName: 'Civil Engineering', batch: 'Batch 2023', semester: 'Semester 1', gender: 'MALE', status: 'FLAGGED', isRegistered: false, uploadedAt: '2024-10-01', notes: 'Pending verification review - name spelling mismatch' },
    { id: 'rec-fresh-1', studentId: 'PENDING-ID', entranceId: 'ENT/2026/1001', studentCategory: 'FRESHMAN', fullName: 'Hanna Girma Tsegaye', amharicName: 'ሃና ግርማ ፀጋዬ', collegeName: 'College of Natural and Computational Sciences', departmentName: 'Freshman Natural Sciences', batch: 'Batch 2026', semester: 'Semester 1', gender: 'FEMALE', status: 'VERIFIED', isRegistered: false, uploadedAt: '2026-09-01', notes: 'Freshman intake' },
    { id: 'rec-fresh-2', studentId: 'PENDING-ID', entranceId: 'ENT/2026/1002', studentCategory: 'FRESHMAN', fullName: 'Samuel Bekele Tesfaye', amharicName: 'ሳሙኤል በቀለ ተስፋዬ', collegeName: 'College of Engineering and Technology', departmentName: 'Freshman Pre-Engineering', batch: 'Batch 2026', semester: 'Semester 1', gender: 'MALE', status: 'VERIFIED', isRegistered: false, uploadedAt: '2026-09-01', notes: 'Freshman intake' },
    { id: 'rec-rem-1', studentId: 'PENDING-ID', entranceId: 'REM/2026/2001', studentCategory: 'REMEDIAL', fullName: 'Bontu Tadesse Alemu', amharicName: 'ቦንቱ ታደሰ አለሙ', collegeName: 'College of Natural and Computational Sciences', departmentName: 'Remedial Natural Sciences Program', batch: 'Batch 2026', semester: 'Semester 1', gender: 'FEMALE', status: 'VERIFIED', isRegistered: false, uploadedAt: '2026-09-01', notes: 'Remedial intake' },
    { id: 'rec-rem-2', studentId: 'PENDING-ID', entranceId: 'REM/2026/2002', studentCategory: 'REMEDIAL', fullName: 'Dawit Hailu Lemma', amharicName: 'ዳዊት ኃይሉ ለማ', collegeName: 'College of Business and Economics', departmentName: 'Remedial Social Sciences Program', batch: 'Batch 2026', semester: 'Semester 1', gender: 'MALE', status: 'VERIFIED', isRegistered: false, uploadedAt: '2026-09-01', notes: 'Remedial intake' },
  ];

  const allUsers = [
    {
      id: 'user-admin',
      name: 'Dr. Habtamu Belay',
      amharicName: 'ዶ/ር ሀብታሙ በላይ',
      email: 'admin@wachemo.edu.et',
      verificationEmail: 'ylikneh@gmail.com',
      password: 'password123',
      role: 'SUPER_ADMIN',
      studentId: 'ADMIN-001',
      phone: '+251 911 000001',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      status: 'ACTIVE',
      emailVerified: true,
    },
    {
      id: 'user-student',
      name: 'Abebe Kebede Tadesse',
      amharicName: 'አበበ ከበደ ታደሰ',
      email: 'abebe.wcu@wachemo.edu.et',
      password: 'password123',
      role: 'STUDENT',
      studentId: 'WCU/2024/0001',
      studentCategory: 'SENIOR',
      collegeId: 'col-1',
      departmentId: 'dept-1',
      departmentName: 'Software Engineering',
      batch: 'Batch 2024',
      semester: 'Semester 1',
      phone: '+251 922 123456',
      avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150',
      status: 'ACTIVE',
      emailVerified: true,
    },
    {
      id: 'user-dorm-mgr',
      name: 'Proctor Tariku Mengistu',
      amharicName: 'ፕሮክተር ታሪኩ መንግስቱ',
      email: 'dorm.mgr@wachemo.edu.et',
      verificationEmail: 'ylikneh@gmail.com',
      password: 'password123',
      role: 'DORMITORY_MANAGER',
      studentId: 'STAFF-DORM-01',
      phone: '+251 912 345678',
      assignedDormId: 'dorm-1',
      assignedDormName: 'Block 45 - Tewodros Hall (Men)',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
      status: 'ACTIVE',
      emailVerified: true,
    },
    {
      id: 'user-accom-off',
      name: 'W/ro Genet Assefa',
      amharicName: 'ወ/ሮ ገነት አሰፋ',
      email: 'accommodation@wachemo.edu.et',
      verificationEmail: 'ylikneh@gmail.com',
      password: 'password123',
      role: 'ACCOMMODATION_OFFICER',
      studentId: 'STAFF-ACCOM-01',
      phone: '+251 913 456789',
      assignedArea: 'Main Placement Directorate',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
      status: 'ACTIVE',
      emailVerified: true,
    },
    {
      id: 'user-prop-mgr',
      name: 'Ato Solomon Tesfaye',
      amharicName: 'አቶ ሰለሞን ተስፋዬ',
      email: 'property@wachemo.edu.et',
      verificationEmail: 'ylikneh@gmail.com',
      password: 'password123',
      role: 'PROPERTY_MANAGER',
      studentId: 'STAFF-PROP-01',
      phone: '+251 914 567890',
      assignedArea: 'Campus Central Inventory Store',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
      status: 'ACTIVE',
      emailVerified: true,
    },
    {
      id: 'user-maint-staff',
      name: 'Engineer Dawit Girma',
      amharicName: 'ኢንጂነር ዳዊት ግርማ',
      email: 'maintenance@wachemo.edu.et',
      verificationEmail: 'ylikneh@gmail.com',
      password: 'password123',
      role: 'MAINTENANCE_STAFF',
      studentId: 'STAFF-MAINT-01',
      phone: '+251 915 678901',
      assignedArea: 'Electrical & Plumbing Section',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
      status: 'ACTIVE',
      emailVerified: true,
    },
  ];

  const dormitories = [
    { id: 'dorm-1', name: 'Block 45 - Tewodros Hall (Men)', amharicName: 'ብሎክ 45 - ቴዎድሮስ አዳራሽ (ወንድ)', blockNumber: 'Block 45', genderType: 'MALE', totalFloors: 4, totalRooms: 48, totalBeds: 192, occupiedBeds: 148, managerId: 'user-dorm-mgr', managerName: 'Tariku Mengistu', image: '/assets/images/dormitory_blocks.jpg', isActive: true },
    { id: 'dorm-2', name: 'Block 46 - Taytu Hall (Women)', amharicName: 'ብሎክ 46 - ጣይቱ አዳራሽ (ሴት)', blockNumber: 'Block 46', genderType: 'FEMALE', totalFloors: 4, totalRooms: 48, totalBeds: 192, occupiedBeds: 160, managerId: 'user-dorm-mgr', managerName: 'Tariku Mengistu', image: '/assets/images/dormitory_blocks.jpg', isActive: true },
    { id: 'dorm-3', name: 'Block 47 - Postgraduate & Special Needs Block', amharicName: 'ብሎክ 47 - ድኅረ ምረቃና ልዩ ፍላጎት ብሎክ', blockNumber: 'Block 47', genderType: 'MIXED', totalFloors: 3, totalRooms: 36, totalBeds: 108, occupiedBeds: 62, managerId: 'user-dorm-mgr', managerName: 'Tariku Mengistu', image: '/assets/images/dormitory_blocks.jpg', isActive: true },
  ];

  const rooms = [
    {
      id: 'room-101', dormitoryId: 'dorm-1', dormitoryName: 'Block 45 - Tewodros Hall (Men)', roomNumber: 'B45-101', floorNumber: 1, capacity: 4, occupiedCount: 4, roomType: 'STANDARD', status: 'FULL',
      beds: [
        { id: 'b-101-1', roomId: 'room-101', bedNumber: 'Bed 1 (Lower)', status: 'OCCUPIED', studentId: 'WCU/2024/0001', studentName: 'Abebe Kebede Tadesse', studentDepartment: 'Software Engineering', studentBatch: '2024' },
        { id: 'b-101-2', roomId: 'room-101', bedNumber: 'Bed 2 (Upper)', status: 'OCCUPIED', studentId: 'WCU/2024/0011', studentName: 'Chala Demissie', studentDepartment: 'Software Engineering', studentBatch: '2024' },
        { id: 'b-101-3', roomId: 'room-101', bedNumber: 'Bed 3 (Lower)', status: 'OCCUPIED', studentId: 'WCU/2024/0012', studentName: 'Kidus Yohannes', studentDepartment: 'Computer Science', studentBatch: '2024' },
        { id: 'b-101-4', roomId: 'room-101', bedNumber: 'Bed 4 (Upper)', status: 'OCCUPIED', studentId: 'WCU/2024/0013', studentName: 'Henok Tilahun', studentDepartment: 'Software Engineering', studentBatch: '2024' },
      ],
    },
    {
      id: 'room-102', dormitoryId: 'dorm-1', dormitoryName: 'Block 45 - Tewodros Hall (Men)', roomNumber: 'B45-102', floorNumber: 1, capacity: 4, occupiedCount: 2, roomType: 'ACCESSIBLE', status: 'AVAILABLE',
      beds: [
        { id: 'b-102-1', roomId: 'room-102', bedNumber: 'Bed 1 (Lower)', status: 'OCCUPIED', studentId: 'WCU/2024/0020', studentName: 'Samuel Alemu', studentDepartment: 'Civil Engineering', studentBatch: '2024' },
        { id: 'b-102-2', roomId: 'room-102', bedNumber: 'Bed 2 (Upper)', status: 'AVAILABLE' },
        { id: 'b-102-3', roomId: 'room-102', bedNumber: 'Bed 3 (Lower)', status: 'OCCUPIED', studentId: 'WCU/2024/0021', studentName: 'Mulugeta Kassa', studentDepartment: 'Mechanical Engineering', studentBatch: '2024' },
        { id: 'b-102-4', roomId: 'room-102', bedNumber: 'Bed 4 (Upper)', status: 'AVAILABLE' },
      ],
    },
    {
      id: 'room-103', dormitoryId: 'dorm-1', dormitoryName: 'Block 45 - Tewodros Hall (Men)', roomNumber: 'B45-103', floorNumber: 1, capacity: 4, occupiedCount: 1, roomType: 'STANDARD', status: 'AVAILABLE',
      beds: [
        { id: 'b-103-1', roomId: 'room-103', bedNumber: 'Bed 1 (Lower)', status: 'OCCUPIED', studentId: 'WCU/2024/0030', studentName: 'Binyam Fikre', studentDepartment: 'Electrical & Computer Engineering', studentBatch: '2024' },
        { id: 'b-103-2', roomId: 'room-103', bedNumber: 'Bed 2 (Upper)', status: 'AVAILABLE' },
        { id: 'b-103-3', roomId: 'room-103', bedNumber: 'Bed 3 (Lower)', status: 'AVAILABLE' },
        { id: 'b-103-4', roomId: 'room-103', bedNumber: 'Bed 4 (Upper)', status: 'MAINTENANCE' },
      ],
    },
    {
      id: 'room-201', dormitoryId: 'dorm-1', dormitoryName: 'Block 45 - Tewodros Hall (Men)', roomNumber: 'B45-201', floorNumber: 2, capacity: 4, occupiedCount: 3, roomType: 'STANDARD', status: 'AVAILABLE',
      beds: [
        { id: 'b-201-1', roomId: 'room-201', bedNumber: 'Bed 1 (Lower)', status: 'OCCUPIED', studentId: 'WCU/2023/0110', studentName: 'Nigus Haile', studentDepartment: 'Economics', studentBatch: '2023' },
        { id: 'b-201-2', roomId: 'room-201', bedNumber: 'Bed 2 (Upper)', status: 'OCCUPIED', studentId: 'WCU/2023/0111', studentName: 'Eyob Solomon', studentDepartment: 'Management', studentBatch: '2023' },
        { id: 'b-201-3', roomId: 'room-201', bedNumber: 'Bed 3 (Lower)', status: 'OCCUPIED', studentId: 'WCU/2023/0112', studentName: 'Natnael Girma', studentDepartment: 'Economics', studentBatch: '2023' },
        { id: 'b-201-4', roomId: 'room-201', bedNumber: 'Bed 4 (Upper)', status: 'AVAILABLE' },
      ],
    },
    {
      id: 'room-202', dormitoryId: 'dorm-1', dormitoryName: 'Block 45 - Tewodros Hall (Men)', roomNumber: 'B45-202', floorNumber: 2, capacity: 4, occupiedCount: 0, roomType: 'STANDARD', status: 'AVAILABLE',
      beds: [
        { id: 'b-202-1', roomId: 'room-202', bedNumber: 'Bed 1 (Lower)', status: 'AVAILABLE' },
        { id: 'b-202-2', roomId: 'room-202', bedNumber: 'Bed 2 (Upper)', status: 'AVAILABLE' },
        { id: 'b-202-3', roomId: 'room-202', bedNumber: 'Bed 3 (Lower)', status: 'AVAILABLE' },
        { id: 'b-202-4', roomId: 'room-202', bedNumber: 'Bed 4 (Upper)', status: 'AVAILABLE' },
      ],
    },
    {
      id: 'room-46-101', dormitoryId: 'dorm-2', dormitoryName: 'Block 46 - Taytu Hall (Women)', roomNumber: 'B46-101', floorNumber: 1, capacity: 4, occupiedCount: 2, roomType: 'ACCESSIBLE', status: 'AVAILABLE',
      beds: [
        { id: 'b-46-101-1', roomId: 'room-46-101', bedNumber: 'Bed 1 (Lower)', status: 'OCCUPIED', studentId: 'WCU/2024/0002', studentName: 'Tigist Haile Mengistu', studentDepartment: 'Medicine (MD)', studentBatch: '2024' },
        { id: 'b-46-101-2', roomId: 'room-46-101', bedNumber: 'Bed 2 (Upper)', status: 'OCCUPIED', studentId: 'WCU/2024/0041', studentName: 'Hanna Bekele Tadesse', studentDepartment: 'Nursing', studentBatch: '2024' },
        { id: 'b-46-101-3', roomId: 'room-46-101', bedNumber: 'Bed 3 (Lower)', status: 'AVAILABLE' },
        { id: 'b-46-101-4', roomId: 'room-46-101', bedNumber: 'Bed 4 (Upper)', status: 'AVAILABLE' },
      ],
    },
    {
      id: 'room-46-102', dormitoryId: 'dorm-2', dormitoryName: 'Block 46 - Taytu Hall (Women)', roomNumber: 'B46-102', floorNumber: 1, capacity: 4, occupiedCount: 1, roomType: 'STANDARD', status: 'AVAILABLE',
      beds: [
        { id: 'b-46-102-1', roomId: 'room-46-102', bedNumber: 'Bed 1 (Lower)', status: 'OCCUPIED', studentId: 'WCU/2024/0004', studentName: 'Meron Tadesse Ayele', studentDepartment: 'Software Engineering', studentBatch: '2024' },
        { id: 'b-46-102-2', roomId: 'room-46-102', bedNumber: 'Bed 2 (Upper)', status: 'AVAILABLE' },
        { id: 'b-46-102-3', roomId: 'room-46-102', bedNumber: 'Bed 3 (Lower)', status: 'AVAILABLE' },
        { id: 'b-46-102-4', roomId: 'room-46-102', bedNumber: 'Bed 4 (Upper)', status: 'AVAILABLE' },
      ],
    },
    {
      id: 'room-46-201', dormitoryId: 'dorm-2', dormitoryName: 'Block 46 - Taytu Hall (Women)', roomNumber: 'B46-201', floorNumber: 2, capacity: 4, occupiedCount: 0, roomType: 'STANDARD', status: 'AVAILABLE',
      beds: [
        { id: 'b-46-201-1', roomId: 'room-46-201', bedNumber: 'Bed 1 (Lower)', status: 'AVAILABLE' },
        { id: 'b-46-201-2', roomId: 'room-46-201', bedNumber: 'Bed 2 (Upper)', status: 'AVAILABLE' },
        { id: 'b-46-201-3', roomId: 'room-46-201', bedNumber: 'Bed 3 (Lower)', status: 'AVAILABLE' },
        { id: 'b-46-201-4', roomId: 'room-46-201', bedNumber: 'Bed 4 (Upper)', status: 'AVAILABLE' },
      ],
    },
  ];

  const applications = [
    {
      id: 'app-1',
      studentId: 'WCU/2024/0001',
      studentName: 'Abebe Kebede Tadesse',
      studentIdNumber: 'WCU/2024/0001',
      gender: 'MALE',
      college: 'College of Engineering and Technology',
      department: 'Software Engineering',
      batch: 'Batch 2024',
      semester: 'Semester 1',
      specialNeeds: false,
      emergencyContact: '+251 911 223344 (Kebede Tadesse - Father)',
      appliedDate: '2024-10-05',
      status: 'ALLOCATED',
      aiRecommendation: {
        dormitoryId: 'dorm-1',
        dormitoryName: 'Block 45 - Tewodros Hall (Men)',
        roomNumber: 'B45-101',
        bedNumber: 'Bed 1 (Lower)',
        score: 98,
        reason: 'Step 1 (Same Dept & Same Batch): Matched with Software Engineering batchmates in B45-101.',
      },
      allocatedDorm: 'Block 45 - Tewodros Hall (Men)',
      allocatedRoom: 'B45-101',
      allocatedBed: 'Bed 1 (Lower)',
    },
    {
      id: 'app-2',
      studentId: 'WCU/2023/0003',
      studentName: 'Daniel Getachew Bekele',
      studentIdNumber: 'WCU/2023/0003',
      gender: 'MALE',
      college: 'College of Business and Economics',
      department: 'Accounting and Finance',
      batch: 'Batch 2023',
      semester: 'Semester 2',
      specialNeeds: false,
      emergencyContact: '+251 922 889900 (Getachew Bekele)',
      appliedDate: '2024-10-06',
      status: 'AI_RECOMMENDED',
      aiRecommendation: {
        dormitoryId: 'dorm-1',
        dormitoryName: 'Block 45 - Tewodros Hall (Men)',
        roomNumber: 'B45-201',
        bedNumber: 'Bed 4 (Upper)',
        score: 86,
        reason: 'Step 3 (Same College): Room B45-201 houses Business & Economics Batch 2023 students.',
      },
    },
    {
      id: 'app-3',
      studentId: 'WCU/2022/0005',
      studentName: 'Yonas Berhanu Tefera',
      studentIdNumber: 'WCU/2022/0005',
      gender: 'MALE',
      college: 'College of Engineering and Technology',
      department: 'Electrical & Computer Engineering',
      batch: 'Batch 2022',
      semester: 'Semester 1',
      specialNeeds: true,
      specialNeedsDescription: 'Physical mobility assistance (requires ground floor lower bunk).',
      emergencyContact: '+251 933 112233 (Sister)',
      appliedDate: '2024-10-07',
      status: 'PENDING',
      aiRecommendation: {
        dormitoryId: 'dorm-1',
        dormitoryName: 'Block 45 - Tewodros Hall (Men)',
        roomNumber: 'B45-102',
        bedNumber: 'Bed 2 (Upper)',
        score: 99,
        reason: 'Special Case Override: Accessible Ground Floor room B45-102 prioritized.',
      },
    },
  ];

  const properties = [
    { id: 'prop-1', propertyCode: 'WCU-PROP-2024-001', name: 'Heavy Duty Steel Double Bunk Bed Frame', category: 'DORM_BED', buildingType: 'DORMITORY', buildingName: 'Block 45 - Tewodros Hall', roomNumber: 'Room 101', purchaseDate: '2023-08-15', condition: 'EXCELLENT', serialNumber: 'SN-BBF-001', assignedTo: 'Block 45 Proctor', remarks: '4 bunk beds verified in Room 101', imageUrl: '/assets/images/properties/bunk_bed.jpg', images: ['/assets/images/properties/bunk_bed.jpg'] },
    { id: 'prop-2', propertyCode: 'WCU-PROP-2024-002', name: 'High-Density Orthopedic Dorm Mattress (4-inch)', category: 'FURNITURE', buildingType: 'DORMITORY', buildingName: 'Block 45 - Tewodros Hall', roomNumber: 'Room 101 Bed 1', purchaseDate: '2023-08-15', condition: 'GOOD', serialNumber: 'SN-MAT-1011', assignedTo: 'Abebe Kebede (WCU/2024/0001)', imageUrl: '/assets/images/properties/dorm_mattress.jpg', images: ['/assets/images/properties/dorm_mattress.jpg'] },
    { id: 'prop-3', propertyCode: 'WCU-PROP-2024-003', name: 'Dell OptiPlex 7090 Desktop Computer', category: 'ELECTRONICS', buildingType: 'ACADEMIC_BLOCK', buildingName: 'Engineering Complex A', roomNumber: 'Lab 204 (Software Lab)', purchaseDate: '2022-11-20', condition: 'EXCELLENT', serialNumber: 'DL-7090-WCU-0442', assignedTo: 'Software Eng Dept Lab Coordinator', imageUrl: '/assets/images/properties/desktop_pc.jpg', images: ['/assets/images/properties/desktop_pc.jpg'] },
    { id: 'prop-4', propertyCode: 'WCU-PROP-2024-004', name: 'Binocular Compound Laboratory Microscope', category: 'LABORATORY', buildingType: 'LABORATORY', buildingName: 'Health Sciences Hall', roomNumber: 'Medical Lab 1', purchaseDate: '2023-02-10', condition: 'GOOD', serialNumber: 'MIC-OLYMP-88', assignedTo: 'Head of Medical Laboratory Sciences', imageUrl: '/assets/images/properties/microscope.jpg', images: ['/assets/images/properties/microscope.jpg'] },
    { id: 'prop-5', propertyCode: 'WCU-PROP-2024-005', name: 'Heavy-Duty Dormitory Wooden Study Desk & Chair', category: 'FURNITURE', buildingType: 'DORMITORY', buildingName: 'Block 45 - Tewodros Hall', roomNumber: 'Room 103', purchaseDate: '2021-09-01', condition: 'NEEDS_REPAIR', serialNumber: 'SN-DSK-45103', remarks: 'Table drawer handle broken, reported for maintenance', imageUrl: '/assets/images/properties/study_desk.jpg', images: ['/assets/images/properties/study_desk.jpg'] },
    { id: 'prop-6', propertyCode: 'WCU-PROP-2024-006', name: 'Industrial Water Booster Pump 5.5 HP', category: 'OTHER', buildingType: 'DORMITORY', buildingName: 'Block 45 / Block 46 Pump Station', roomNumber: 'Sub-level Plant Room', purchaseDate: '2022-04-12', condition: 'GOOD', serialNumber: 'PUMP-GRUNDFOS-55', remarks: 'Main supply pump for student dorm washrooms', imageUrl: '/assets/images/properties/water_pump.jpg', images: ['/assets/images/properties/water_pump.jpg'] },
  ];

  const complaints = [
    { id: 'maint-1', ticketNumber: 'WCU-MNT-2024-001', studentId: 'WCU/2024/0001', studentName: 'Abebe Kebede Tadesse', studentPhone: '+251 922 123456', dormitoryName: 'Block 45 - Tewodros Hall (Men)', roomNumber: 'B45-101', category: 'WATER_PLUMBING', description: 'Shower tap valve is leaking continuously and water pressure in the 1st floor corridor washroom is fluctuating.', priority: 'HIGH', status: 'IN_PROGRESS', assignedStaffId: 'user-maint-staff', assignedStaffName: 'Engineer Dawit Girma', imageUrl: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=400', repairNotes: 'Replaced rubber washer gasket and tightened flange.', createdAt: '2024-10-10 09:30 AM', dormStaffNotified: true, studentVerificationStatus: 'PENDING' },
    { id: 'maint-2', ticketNumber: 'WCU-MNT-2024-002', studentId: 'WCU/2024/0030', studentName: 'Binyam Fikre', studentPhone: '+251 911 556677', dormitoryName: 'Block 45 - Tewodros Hall (Men)', roomNumber: 'B45-103', category: 'ELECTRICITY', description: 'Fluorescent ceiling light tube and wall switch sparking when turned on. Urgent safety hazard.', priority: 'URGENT', status: 'ASSIGNED', assignedStaffId: 'user-maint-staff', assignedStaffName: 'Engineer Dawit Girma', createdAt: '2024-10-12 04:15 PM', dormStaffNotified: true, studentVerificationStatus: 'PENDING' },
    { id: 'maint-3', ticketNumber: 'WCU-MNT-2024-003', studentId: 'WCU/2024/0020', studentName: 'Samuel Alemu', studentPhone: '+251 944 332211', dormitoryName: 'Block 45 - Tewodros Hall (Men)', roomNumber: 'B45-102', category: 'DOORS_WINDOWS', description: 'Window latch bolt is stuck and cannot close securely against wind/rain.', priority: 'MEDIUM', status: 'COMPLETED', assignedStaffId: 'user-maint-staff', assignedStaffName: 'Engineer Dawit Girma', repairNotes: 'Installed new steel sliding latch and lubricated hinges.', createdAt: '2024-10-08 11:00 AM', completedAt: '2024-10-09 02:40 PM', dormStaffNotified: true, studentVerificationStatus: 'PENDING' },
  ];

  const auditLogs = [
    { id: 'log-1', timestamp: '2024-10-14 14:22:10', userId: 'user-admin', userName: 'Dr. Habtamu Belay', userRole: 'SUPER_ADMIN', action: 'OFFICIAL_ROSTER_UPLOAD', details: 'Uploaded official registrar student roster file (wcu_batch2024_admissions.xlsx) with initial verified student entries.', ipAddress: 'server' },
  ];

  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    colleges,
    departments,
    officialStudents,
    allUsers,
    dormitories,
    rooms,
    applications,
    properties,
    complaints,
    auditLogs,
    notifications: [], // Strictly real-time notifications only — no sample placeholders
    emailChangeRequests: [],
  };
}

let cachedState: SharedState | null = null;

const ORIGINAL_STAFF_USERNAMES: Record<string, string> = {
  'user-admin': 'admin@wachemo.edu.et',
  'user-dorm-mgr': 'dorm.mgr@wachemo.edu.et',
  'user-accom-off': 'accommodation@wachemo.edu.et',
  'user-prop-mgr': 'property@wachemo.edu.et',
  'user-maint-staff': 'maintenance@wachemo.edu.et',
};

export function loadSharedState(): SharedState {
  if (cachedState) return cachedState;
  try {
    if (fs.existsSync(STATE_FILE)) {
      const raw = fs.readFileSync(STATE_FILE, 'utf8');
      const parsed = JSON.parse(raw) as SharedState;
      let migrated = false;
      const migratedUsers = (Array.isArray(parsed.allUsers) ? parsed.allUsers : []).map((u: any) => {
        const origEmail = u?.id ? ORIGINAL_STAFF_USERNAMES[u.id] : undefined;
        if (origEmail) {
          const needsEmailRestore = String(u.email || '').trim().toLowerCase() !== origEmail;
          const needsVerifyEmail = !u.verificationEmail;
          if (needsEmailRestore || needsVerifyEmail) {
            migrated = true;
            return {
              ...u,
              email: origEmail,
              verificationEmail: u.verificationEmail || 'ylikneh@gmail.com',
              emailVerified: true,
            };
          }
        }
        return u;
      });
      cachedState = {
        ...buildInitialState(),
        ...parsed,
        allUsers: migratedUsers,
        notifications: Array.isArray(parsed.notifications) ? parsed.notifications : [],
        emailChangeRequests: Array.isArray(parsed.emailChangeRequests) ? parsed.emailChangeRequests : [],
      };
      if (migrated) saveSharedState(cachedState);
      return cachedState;
    }
  } catch (err) {
    console.warn('[WACHEMO-STORE] Failed reading shared_state.json, re-initializing:', err);
  }
  cachedState = buildInitialState();
  saveSharedState(cachedState);
  return cachedState;
}

export function saveSharedState(state: SharedState): SharedState {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  state.version = (state.version || 0) + 1;
  state.updatedAt = new Date().toISOString();
  const tmpFile = `${STATE_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(state, null, 2), 'utf8');
  fs.renameSync(tmpFile, STATE_FILE);
  cachedState = state;
  return state;
}

export function pushNotification(
  state: SharedState,
  notif: Omit<SystemNotification, 'id' | 'readBy' | 'createdAt'>
): SystemNotification {
  const created: SystemNotification = {
    ...notif,
    id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    readBy: [],
    createdAt: new Date().toISOString(),
  };
  state.notifications = [created, ...(state.notifications || [])].slice(0, 150);
  return created;
}

export function pushAuditLog(
  state: SharedState,
  entry: { userId?: string; userName?: string; userRole?: string; action: string; details: string; ipAddress?: string }
) {
  const log = {
    id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    timestamp: new Date().toISOString().replace('T', ' ').slice(0, 19),
    userId: entry.userId || 'system',
    userName: entry.userName || 'System',
    userRole: entry.userRole || 'SYSTEM',
    action: entry.action,
    details: entry.details,
    ipAddress: entry.ipAddress || 'lan',
  };
  state.auditLogs = [log, ...(state.auditLogs || [])].slice(0, 200);
  return log;
}

export function sanitizeUserForClient(u: any) {
  const { password, passwordHash, ...rest } = u || {};
  return rest;
}
