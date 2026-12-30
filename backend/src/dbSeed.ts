import { PrismaClient } from '@prisma/client';

/**
 * Seeds PostgreSQL with initial Wachemo University colleges, departments,
 * official student records, users, dormitories, rooms, beds, properties,
 * maintenance complaints, and audit logs if the database is empty.
 */
export async function ensureDatabaseSeeded(prisma: PrismaClient): Promise<boolean> {
  const collegeCount = await prisma.college.count();
  if (collegeCount > 0) {
    return false;
  }

  // 1. Colleges
  const collegesData = [
    {
      id: 'col-1',
      name: 'College of Engineering and Technology',
      amharicName: 'ኢንጂነሪንግ እና ቴክኖሎጂ ኮሌጅ',
      code: 'ENGTECH',
      description: 'Faculty of Engineering, Computing, and Advanced Technologies',
      isActive: true
    },
    {
      id: 'col-2',
      name: 'College of Natural and Computational Sciences',
      amharicName: 'የተፈጥሮና ኮምፒውቴሽናል ሳይንስ ኮሌጅ',
      code: 'CNCS',
      description: 'Faculty of Pure and Applied Sciences',
      isActive: true
    },
    {
      id: 'col-3',
      name: 'College of Medicine and Health Sciences',
      amharicName: 'የህክምናና ጤና ሳይንስ ኮሌጅ',
      code: 'CMHS',
      description: 'Comprehensive Health, Clinical Medicine and Nursing School',
      isActive: true
    },
    {
      id: 'col-4',
      name: 'College of Business and Economics',
      amharicName: 'ቢዝነስና ኢኮኖሚክስ ኮሌጅ',
      code: 'CBE',
      description: 'School of Commerce, Management and Financial Studies',
      isActive: true
    },
    {
      id: 'col-5',
      name: 'College of Agricultural Sciences',
      amharicName: 'የግብርና ሳይንስ ኮሌጅ',
      code: 'AGRI',
      description: 'Faculty of Plant Sciences, Animal Production and Rural Economics',
      isActive: true
    }
  ];
  await prisma.college.createMany({ data: collegesData, skipDuplicates: true });

  // 2. Departments
  const departmentsData = [
    { id: 'dept-1', collegeId: 'col-1', name: 'Software Engineering', amharicName: 'ሶፍትዌር ኢንጂነሪንግ', code: 'SE', isActive: true },
    { id: 'dept-2', collegeId: 'col-1', name: 'Electrical & Computer Engineering', amharicName: 'ኤሌክትሪካልና ኮምፒውተር ኢንጂነሪንግ', code: 'ECE', isActive: true },
    { id: 'dept-3', collegeId: 'col-1', name: 'Mechanical Engineering', amharicName: 'ሜካኒካል ኢንጂነሪንግ', code: 'ME', isActive: true },
    { id: 'dept-4', collegeId: 'col-1', name: 'Civil Engineering', amharicName: 'ሲቪል ኢንጂነሪንግ', code: 'CE', isActive: true },
    { id: 'dept-5', collegeId: 'col-2', name: 'Computer Science', amharicName: 'ኮምፒውተር ሳይንስ', code: 'CS', isActive: true },
    { id: 'dept-6', collegeId: 'col-2', name: 'Mathematics', amharicName: 'ሂሳብ', code: 'MATH', isActive: true },
    { id: 'dept-7', collegeId: 'col-2', name: 'Statistics', amharicName: 'ስታቲስቲክስ', code: 'STAT', isActive: true },
    { id: 'dept-8', collegeId: 'col-3', name: 'Medicine (MD)', amharicName: 'ህክምና', code: 'MED', isActive: true },
    { id: 'dept-9', collegeId: 'col-3', name: 'Public Health', amharicName: 'የህዝብ ጤና', code: 'PH', isActive: true },
    { id: 'dept-10', collegeId: 'col-3', name: 'Nursing', amharicName: 'ነርሲንግ', code: 'NURS', isActive: true },
    { id: 'dept-11', collegeId: 'col-4', name: 'Accounting and Finance', amharicName: 'አካውንቲንግና ፋይናንስ', code: 'ACC', isActive: true },
    { id: 'dept-12', collegeId: 'col-4', name: 'Management', amharicName: 'ማኔጅመንት', code: 'MGMT', isActive: true },
    { id: 'dept-13', collegeId: 'col-4', name: 'Economics', amharicName: 'ኢኮኖሚክስ', code: 'ECON', isActive: true },
    { id: 'dept-14', collegeId: 'col-5', name: 'Plant Science', amharicName: 'ዕፅዋት ሳይንስ', code: 'PLNT', isActive: true },
    { id: 'dept-15', collegeId: 'col-5', name: 'Animal Science', amharicName: 'እንስሳት ሳይንስ', code: 'ANML', isActive: true }
  ];
  await prisma.department.createMany({ data: departmentsData, skipDuplicates: true });

  // 3. Users
  await prisma.user.createMany({
    data: [
      {
        id: 'user-admin',
        email: 'admin@wachemo.edu.et',
        verificationEmail: 'ylikneh@gmail.com',
        passwordHash: 'password123',
        role: 'SUPER_ADMIN',
        fullName: 'Dr. Habtamu Belay',
        amharicName: 'ዶ/ር ሀብታሙ በላይ',
        studentId: 'ADMIN-001',
        phone: '+251 911 000001',
        avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
        status: 'ACTIVE'
      },
      {
        id: 'user-student',
        email: 'abebe.wcu@wachemo.edu.et',
        passwordHash: 'password123',
        role: 'STUDENT',
        fullName: 'Abebe Kebede Tadesse',
        amharicName: 'አበበ ከበደ ታደሰ',
        studentId: 'WCU/2024/0001',
        studentCategory: 'SENIOR',
        collegeId: 'col-1',
        departmentId: 'dept-1',
        departmentName: 'Software Engineering',
        batch: 'Batch 2024',
        semester: 'Semester 1',
        phone: '+251 922 123456',
        avatarUrl: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150',
        status: 'ACTIVE'
      },
      {
        id: 'user-dorm-mgr',
        email: 'dorm.mgr@wachemo.edu.et',
        verificationEmail: 'ylikneh@gmail.com',
        passwordHash: 'password123',
        role: 'DORMITORY_MANAGER',
        fullName: 'Proctor Tariku Mengistu',
        amharicName: 'ፕሮክተር ታሪኩ መንግስቱ',
        studentId: 'STAFF-DORM-01',
        phone: '+251 912 345678',
        assignedDormId: 'dorm-1',
        assignedDormName: 'Block 45 - Tewodros Hall (Men)',
        avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
        status: 'ACTIVE'
      },
      {
        id: 'user-accom-off',
        email: 'accommodation@wachemo.edu.et',
        verificationEmail: 'ylikneh@gmail.com',
        passwordHash: 'password123',
        role: 'ACCOMMODATION_OFFICER',
        fullName: 'W/ro Genet Assefa',
        amharicName: 'ወ/ሮ ገነት አሰፋ',
        studentId: 'STAFF-ACCOM-01',
        phone: '+251 913 456789',
        assignedArea: 'Main Placement Directorate',
        avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150',
        status: 'ACTIVE'
      },
      {
        id: 'user-prop-mgr',
        email: 'property@wachemo.edu.et',
        verificationEmail: 'ylikneh@gmail.com',
        passwordHash: 'password123',
        role: 'PROPERTY_MANAGER',
        fullName: 'Ato Solomon Tesfaye',
        amharicName: 'አቶ ሰለሞን ተስፋዬ',
        studentId: 'STAFF-PROP-01',
        phone: '+251 914 567890',
        assignedArea: 'Campus Central Inventory Store',
        avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150',
        status: 'ACTIVE'
      },
      {
        id: 'user-maint-staff',
        email: 'maintenance@wachemo.edu.et',
        verificationEmail: 'ylikneh@gmail.com',
        passwordHash: 'password123',
        role: 'MAINTENANCE_STAFF',
        fullName: 'Engineer Dawit Girma',
        amharicName: 'ኢንጂነር ዳዊት ግርማ',
        studentId: 'STAFF-MAINT-01',
        phone: '+251 915 678901',
        assignedArea: 'Electrical & Plumbing Section',
        avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=150',
        status: 'ACTIVE'
      }
    ],
    skipDuplicates: true
  });

  // 4. Official Student Roster
  await prisma.officialStudentRecord.createMany({
    data: [
      { id: 'rec-1', studentId: 'WCU/2024/0001', studentCategory: 'SENIOR', fullName: 'Abebe Kebede Tadesse', amharicName: 'አበበ ከበደ ታደሰ', collegeName: 'College of Engineering and Technology', departmentName: 'Software Engineering', batch: 'Batch 2024', semester: 'Semester 1', gender: 'MALE', status: 'VERIFIED', isRegistered: true, userId: 'user-student', notes: 'Official registrar intake roster' },
      { id: 'rec-2', studentId: 'WCU/2024/0002', studentCategory: 'SENIOR', fullName: 'Tigist Haile Mengistu', amharicName: 'ትዕግስት ኃይሌ መንግስቱ', collegeName: 'College of Natural and Computational Sciences', departmentName: 'Computer Science', batch: 'Batch 2024', semester: 'Semester 1', gender: 'FEMALE', status: 'VERIFIED', isRegistered: false, notes: 'Eligible for online registration' },
      { id: 'rec-3', studentId: 'WCU/2023/0003', studentCategory: 'SENIOR', fullName: 'Daniel Getachew Bekele', amharicName: 'ዳንኤል ጌታቸው በቀለ', collegeName: 'College of Business and Economics', departmentName: 'Accounting and Finance', batch: 'Batch 2023', semester: 'Semester 2', gender: 'MALE', status: 'VERIFIED', isRegistered: false, notes: 'Eligible for online registration' },
      { id: 'rec-4', studentId: 'WCU/2024/0004', studentCategory: 'SENIOR', fullName: 'Meron Alemayehu Zewde', amharicName: 'ሜሮን አለማየሁ ዘውዴ', collegeName: 'College of Medicine and Health Sciences', departmentName: 'Public Health', batch: 'Batch 2024', semester: 'Semester 1', gender: 'FEMALE', status: 'VERIFIED', isRegistered: false, notes: 'Eligible for online registration' },
      { id: 'rec-5', studentId: 'WCU/2022/0005', studentCategory: 'SENIOR', fullName: 'Yonas Berhanu Tefera', amharicName: 'ዮናስ ብርሃኑ ተፈራ', collegeName: 'College of Engineering and Technology', departmentName: 'Electrical & Computer Engineering', batch: 'Batch 2022', semester: 'Semester 1', gender: 'MALE', status: 'VERIFIED', isRegistered: false, notes: 'Eligible for online registration' },
      { id: 'rec-6', studentId: 'WCU/2024/0006', studentCategory: 'SENIOR', fullName: 'Selamawit Desta Kassa', amharicName: 'ሰላማዊት ደስታ ካሳ', collegeName: 'College of Agricultural Sciences', departmentName: 'Plant Science', batch: 'Batch 2024', semester: 'Semester 1', gender: 'FEMALE', status: 'VERIFIED', isRegistered: false, notes: 'Eligible for online registration' },
      { id: 'rec-7', studentId: 'WCU/2023/0007', studentCategory: 'SENIOR', fullName: 'Biruk Wolde Gidey', amharicName: 'ብሩክ ወልዴ ጊደይ', collegeName: 'College of Engineering and Technology', departmentName: 'Civil Engineering', batch: 'Batch 2023', semester: 'Semester 1', gender: 'MALE', status: 'FLAGGED', isRegistered: false, notes: 'Pending verification review - name spelling mismatch' },
      { id: 'rec-fresh-1', studentId: 'PENDING-ID', entranceId: 'ENT/2026/1001', studentCategory: 'FRESHMAN', fullName: 'Hanna Girma Tsegaye', amharicName: 'ሃና ግርማ ፀጋዬ', collegeName: 'College of Natural and Computational Sciences', departmentName: 'Freshman Natural Sciences', batch: 'Batch 2026', semester: 'Semester 1', gender: 'FEMALE', status: 'VERIFIED', isRegistered: false, notes: 'Freshman intake' },
      { id: 'rec-fresh-2', studentId: 'PENDING-ID', entranceId: 'ENT/2026/1002', studentCategory: 'FRESHMAN', fullName: 'Samuel Bekele Tesfaye', amharicName: 'ሳሙኤል በቀለ ተስፋዬ', collegeName: 'College of Engineering and Technology', departmentName: 'Freshman Pre-Engineering', batch: 'Batch 2026', semester: 'Semester 1', gender: 'MALE', status: 'VERIFIED', isRegistered: false, notes: 'Freshman intake' },
      { id: 'rec-rem-1', studentId: 'PENDING-ID', entranceId: 'REM/2026/2001', studentCategory: 'REMEDIAL', fullName: 'Bontu Tadesse Alemu', amharicName: 'ቦንቱ ታደሰ አለሙ', collegeName: 'College of Natural and Computational Sciences', departmentName: 'Remedial Natural Sciences Program', batch: 'Batch 2026', semester: 'Semester 1', gender: 'FEMALE', status: 'VERIFIED', isRegistered: false, notes: 'Remedial intake' },
      { id: 'rec-rem-2', studentId: 'PENDING-ID', entranceId: 'REM/2026/2002', studentCategory: 'REMEDIAL', fullName: 'Dawit Hailu Lemma', amharicName: 'ዳዊት ኃይሉ ለማ', collegeName: 'College of Business and Economics', departmentName: 'Remedial Social Sciences Program', batch: 'Batch 2026', semester: 'Semester 1', gender: 'MALE', status: 'VERIFIED', isRegistered: false, notes: 'Remedial intake' }
    ],
    skipDuplicates: true
  });

  // 5. Dormitories
  await prisma.dormitory.createMany({
    data: [
      { id: 'dorm-1', name: 'Block 45 - Tewodros Hall (Men)', amharicName: 'ብሎክ 45 - ቴዎድሮስ አዳራሽ (ወንድ)', blockNumber: 'Block 45', genderType: 'MALE', totalFloors: 4, totalRooms: 48, totalBeds: 192, occupiedBeds: 148, managerId: 'user-dorm-mgr', managerName: 'Tariku Mengistu', image: '/assets/images/dormitory_blocks.jpg', isActive: true },
      { id: 'dorm-2', name: 'Block 46 - Taytu Hall (Women)', amharicName: 'ብሎክ 46 - ጣይቱ አዳራሽ (ሴት)', blockNumber: 'Block 46', genderType: 'FEMALE', totalFloors: 4, totalRooms: 48, totalBeds: 192, occupiedBeds: 160, managerId: 'user-dorm-mgr', managerName: 'Tariku Mengistu', image: '/assets/images/dormitory_blocks.jpg', isActive: true },
      { id: 'dorm-3', name: 'Block 47 - Postgraduate & Special Needs Block', amharicName: 'ብሎክ 47 - ድኅረ ምረቃና ልዩ ፍላጎት ብሎክ', blockNumber: 'Block 47', genderType: 'MIXED', totalFloors: 3, totalRooms: 36, totalBeds: 108, occupiedBeds: 62, managerId: 'user-dorm-mgr', managerName: 'Tariku Mengistu', image: '/assets/images/dormitory_blocks.jpg', isActive: true }
    ],
    skipDuplicates: true
  });

  // 6. Rooms & Beds
  const roomsToSeed = [
    {
      id: 'room-101', dormitoryId: 'dorm-1', dormitoryName: 'Block 45 - Tewodros Hall (Men)', roomNumber: 'B45-101', floorNumber: 1, capacity: 4, occupiedCount: 4, roomType: 'STANDARD', status: 'FULL',
      beds: [
        { id: 'b-101-1', bedNumber: 'Bed 1 (Lower)', status: 'OCCUPIED' as const, studentId: 'WCU/2024/0001', studentName: 'Abebe Kebede Tadesse', studentDepartment: 'Software Engineering', studentBatch: '2024' },
        { id: 'b-101-2', bedNumber: 'Bed 2 (Upper)', status: 'OCCUPIED' as const, studentId: 'WCU/2024/0011', studentName: 'Chala Demissie', studentDepartment: 'Software Engineering', studentBatch: '2024' },
        { id: 'b-101-3', bedNumber: 'Bed 3 (Lower)', status: 'OCCUPIED' as const, studentId: 'WCU/2024/0012', studentName: 'Kidus Yohannes', studentDepartment: 'Computer Science', studentBatch: '2024' },
        { id: 'b-101-4', bedNumber: 'Bed 4 (Upper)', status: 'OCCUPIED' as const, studentId: 'WCU/2024/0013', studentName: 'Henok Tilahun', studentDepartment: 'Software Engineering', studentBatch: '2024' }
      ]
    },
    {
      id: 'room-102', dormitoryId: 'dorm-1', dormitoryName: 'Block 45 - Tewodros Hall (Men)', roomNumber: 'B45-102', floorNumber: 1, capacity: 4, occupiedCount: 2, roomType: 'ACCESSIBLE', status: 'AVAILABLE',
      beds: [
        { id: 'b-102-1', bedNumber: 'Bed 1 (Lower)', status: 'OCCUPIED' as const, studentId: 'WCU/2024/0020', studentName: 'Samuel Alemu', studentDepartment: 'Civil Engineering', studentBatch: '2024' },
        { id: 'b-102-2', bedNumber: 'Bed 2 (Upper)', status: 'AVAILABLE' as const },
        { id: 'b-102-3', bedNumber: 'Bed 3 (Lower)', status: 'OCCUPIED' as const, studentId: 'WCU/2024/0021', studentName: 'Mulugeta Kassa', studentDepartment: 'Mechanical Engineering', studentBatch: '2024' },
        { id: 'b-102-4', bedNumber: 'Bed 4 (Upper)', status: 'AVAILABLE' as const }
      ]
    },
    {
      id: 'room-103', dormitoryId: 'dorm-1', dormitoryName: 'Block 45 - Tewodros Hall (Men)', roomNumber: 'B45-103', floorNumber: 1, capacity: 4, occupiedCount: 1, roomType: 'STANDARD', status: 'AVAILABLE',
      beds: [
        { id: 'b-103-1', bedNumber: 'Bed 1 (Lower)', status: 'OCCUPIED' as const, studentId: 'WCU/2024/0030', studentName: 'Binyam Fikre', studentDepartment: 'Electrical & Computer Engineering', studentBatch: '2024' },
        { id: 'b-103-2', bedNumber: 'Bed 2 (Upper)', status: 'AVAILABLE' as const },
        { id: 'b-103-3', bedNumber: 'Bed 3 (Lower)', status: 'AVAILABLE' as const },
        { id: 'b-103-4', bedNumber: 'Bed 4 (Upper)', status: 'MAINTENANCE' as const }
      ]
    },
    {
      id: 'room-201', dormitoryId: 'dorm-1', dormitoryName: 'Block 45 - Tewodros Hall (Men)', roomNumber: 'B45-201', floorNumber: 2, capacity: 4, occupiedCount: 3, roomType: 'STANDARD', status: 'AVAILABLE',
      beds: [
        { id: 'b-201-1', bedNumber: 'Bed 1 (Lower)', status: 'OCCUPIED' as const, studentId: 'WCU/2023/0110', studentName: 'Nigus Haile', studentDepartment: 'Economics', studentBatch: '2023' },
        { id: 'b-201-2', bedNumber: 'Bed 2 (Upper)', status: 'OCCUPIED' as const, studentId: 'WCU/2023/0111', studentName: 'Eyob Solomon', studentDepartment: 'Management', studentBatch: '2023' },
        { id: 'b-201-3', bedNumber: 'Bed 3 (Lower)', status: 'OCCUPIED' as const, studentId: 'WCU/2023/0112', studentName: 'Natnael Girma', studentDepartment: 'Economics', studentBatch: '2023' },
        { id: 'b-201-4', bedNumber: 'Bed 4 (Upper)', status: 'AVAILABLE' as const }
      ]
    },
    {
      id: 'room-202', dormitoryId: 'dorm-1', dormitoryName: 'Block 45 - Tewodros Hall (Men)', roomNumber: 'B45-202', floorNumber: 2, capacity: 4, occupiedCount: 0, roomType: 'STANDARD', status: 'AVAILABLE',
      beds: [
        { id: 'b-202-1', bedNumber: 'Bed 1 (Lower)', status: 'AVAILABLE' as const },
        { id: 'b-202-2', bedNumber: 'Bed 2 (Upper)', status: 'AVAILABLE' as const },
        { id: 'b-202-3', bedNumber: 'Bed 3 (Lower)', status: 'AVAILABLE' as const },
        { id: 'b-202-4', bedNumber: 'Bed 4 (Upper)', status: 'AVAILABLE' as const }
      ]
    },
    {
      id: 'room-46-101', dormitoryId: 'dorm-2', dormitoryName: 'Block 46 - Taytu Hall (Women)', roomNumber: 'B46-101', floorNumber: 1, capacity: 4, occupiedCount: 2, roomType: 'ACCESSIBLE', status: 'AVAILABLE',
      beds: [
        { id: 'b-46-101-1', bedNumber: 'Bed 1 (Lower)', status: 'OCCUPIED' as const, studentId: 'WCU/2024/0002', studentName: 'Tigist Haile Mengistu', studentDepartment: 'Medicine (MD)', studentBatch: '2024' },
        { id: 'b-46-101-2', bedNumber: 'Bed 2 (Upper)', status: 'OCCUPIED' as const, studentId: 'WCU/2024/0041', studentName: 'Hanna Bekele Tadesse', studentDepartment: 'Nursing', studentBatch: '2024' },
        { id: 'b-46-101-3', bedNumber: 'Bed 3 (Lower)', status: 'AVAILABLE' as const },
        { id: 'b-46-101-4', bedNumber: 'Bed 4 (Upper)', status: 'AVAILABLE' as const }
      ]
    },
    {
      id: 'room-46-102', dormitoryId: 'dorm-2', dormitoryName: 'Block 46 - Taytu Hall (Women)', roomNumber: 'B46-102', floorNumber: 1, capacity: 4, occupiedCount: 1, roomType: 'STANDARD', status: 'AVAILABLE',
      beds: [
        { id: 'b-46-102-1', bedNumber: 'Bed 1 (Lower)', status: 'OCCUPIED' as const, studentId: 'WCU/2024/0004', studentName: 'Meron Tadesse Ayele', studentDepartment: 'Software Engineering', studentBatch: '2024' },
        { id: 'b-46-102-2', bedNumber: 'Bed 2 (Upper)', status: 'AVAILABLE' as const },
        { id: 'b-46-102-3', bedNumber: 'Bed 3 (Lower)', status: 'AVAILABLE' as const },
        { id: 'b-46-102-4', bedNumber: 'Bed 4 (Upper)', status: 'AVAILABLE' as const }
      ]
    },
    {
      id: 'room-46-201', dormitoryId: 'dorm-2', dormitoryName: 'Block 46 - Taytu Hall (Women)', roomNumber: 'B46-201', floorNumber: 2, capacity: 4, occupiedCount: 0, roomType: 'STANDARD', status: 'AVAILABLE',
      beds: [
        { id: 'b-46-201-1', bedNumber: 'Bed 1 (Lower)', status: 'AVAILABLE' as const },
        { id: 'b-46-201-2', bedNumber: 'Bed 2 (Upper)', status: 'AVAILABLE' as const },
        { id: 'b-46-201-3', bedNumber: 'Bed 3 (Lower)', status: 'AVAILABLE' as const },
        { id: 'b-46-201-4', bedNumber: 'Bed 4 (Upper)', status: 'AVAILABLE' as const }
      ]
    }
  ];

  for (const r of roomsToSeed) {
    const { beds, ...roomData } = r;
    await prisma.room.upsert({
      where: { id: roomData.id },
      update: {},
      create: {
        ...roomData,
        beds: {
          create: beds
        }
      }
    });
  }

  // 7. Accommodation Applications
  await prisma.accommodationApplication.createMany({
    data: [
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
        status: 'ALLOCATED',
        aiDormitoryId: 'dorm-1',
        aiDormitoryName: 'Block 45 - Tewodros Hall (Men)',
        aiRoomNumber: 'B45-101',
        aiBedNumber: 'Bed 1 (Lower)',
        aiScore: 98,
        aiReason: 'Step 1 (Same Dept & Same Batch): Matched with Software Engineering batchmates in B45-101.',
        allocatedDorm: 'Block 45 - Tewodros Hall (Men)',
        allocatedRoom: 'B45-101',
        allocatedBed: 'Bed 1 (Lower)',
        userId: 'user-student'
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
        status: 'AI_RECOMMENDED',
        aiDormitoryId: 'dorm-1',
        aiDormitoryName: 'Block 45 - Tewodros Hall (Men)',
        aiRoomNumber: 'B45-201',
        aiBedNumber: 'Bed 4 (Upper)',
        aiScore: 86,
        aiReason: 'Step 3 (Same College): Room B45-201 houses Business & Economics Batch 2023 students.'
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
        status: 'PENDING',
        aiDormitoryId: 'dorm-1',
        aiDormitoryName: 'Block 45 - Tewodros Hall (Men)',
        aiRoomNumber: 'B45-102',
        aiBedNumber: 'Bed 2 (Upper)',
        aiScore: 99,
        aiReason: 'Special Case Override: Accessible Ground Floor room B45-102 prioritized.'
      }
    ],
    skipDuplicates: true
  });

  // 8. Properties with Images
  await prisma.property.createMany({
    data: [
      { id: 'prop-1', propertyCode: 'WCU-PROP-2024-001', name: 'Heavy Duty Steel Double Bunk Bed Frame', category: 'DORM_BED', buildingType: 'DORMITORY', buildingName: 'Block 45 - Tewodros Hall', roomNumber: 'Room 101', purchaseDate: new Date('2023-08-15'), condition: 'EXCELLENT', serialNumber: 'SN-BBF-001', assignedTo: 'Block 45 Proctor', remarks: '4 bunk beds verified in Room 101', imageUrl: '/assets/images/properties/bunk_bed.jpg', imagesJson: JSON.stringify(['/assets/images/properties/bunk_bed.jpg']) },
      { id: 'prop-2', propertyCode: 'WCU-PROP-2024-002', name: 'High-Density Orthopedic Dorm Mattress (4-inch)', category: 'FURNITURE', buildingType: 'DORMITORY', buildingName: 'Block 45 - Tewodros Hall', roomNumber: 'Room 101 Bed 1', purchaseDate: new Date('2023-08-15'), condition: 'GOOD', serialNumber: 'SN-MAT-1011', assignedTo: 'Abebe Kebede (WCU/2024/0001)', imageUrl: '/assets/images/properties/dorm_mattress.jpg', imagesJson: JSON.stringify(['/assets/images/properties/dorm_mattress.jpg']) },
      { id: 'prop-3', propertyCode: 'WCU-PROP-2024-003', name: 'Dell OptiPlex 7090 Desktop Computer', category: 'ELECTRONICS', buildingType: 'ACADEMIC_BLOCK', buildingName: 'Engineering Complex A', roomNumber: 'Lab 204 (Software Lab)', purchaseDate: new Date('2022-11-20'), condition: 'EXCELLENT', serialNumber: 'DL-7090-WCU-0442', assignedTo: 'Software Eng Dept Lab Coordinator', imageUrl: '/assets/images/properties/desktop_pc.jpg', imagesJson: JSON.stringify(['/assets/images/properties/desktop_pc.jpg']) },
      { id: 'prop-4', propertyCode: 'WCU-PROP-2024-004', name: 'Binocular Compound Laboratory Microscope', category: 'LABORATORY', buildingType: 'LABORATORY', buildingName: 'Health Sciences Hall', roomNumber: 'Medical Lab 1', purchaseDate: new Date('2023-02-10'), condition: 'GOOD', serialNumber: 'MIC-OLYMP-88', assignedTo: 'Head of Medical Laboratory Sciences', imageUrl: '/assets/images/properties/microscope.jpg', imagesJson: JSON.stringify(['/assets/images/properties/microscope.jpg']) },
      { id: 'prop-5', propertyCode: 'WCU-PROP-2024-005', name: 'Heavy-Duty Dormitory Wooden Study Desk & Chair', category: 'FURNITURE', buildingType: 'DORMITORY', buildingName: 'Block 45 - Tewodros Hall', roomNumber: 'Room 103', purchaseDate: new Date('2021-09-01'), condition: 'NEEDS_REPAIR', serialNumber: 'SN-DSK-45103', remarks: 'Table drawer handle broken, reported for maintenance', imageUrl: '/assets/images/properties/study_desk.jpg', imagesJson: JSON.stringify(['/assets/images/properties/study_desk.jpg']) },
      { id: 'prop-6', propertyCode: 'WCU-PROP-2024-006', name: 'Industrial Water Booster Pump 5.5 HP', category: 'OTHER', buildingType: 'DORMITORY', buildingName: 'Block 45 / Block 46 Pump Station', roomNumber: 'Sub-level Plant Room', purchaseDate: new Date('2022-04-12'), condition: 'GOOD', serialNumber: 'PUMP-GRUNDFOS-55', remarks: 'Main supply pump for student dorm washrooms', imageUrl: '/assets/images/properties/water_pump.jpg', imagesJson: JSON.stringify(['/assets/images/properties/water_pump.jpg']) }
    ],
    skipDuplicates: true
  });

  // 9. Maintenance Complaints
  await prisma.maintenanceComplaint.createMany({
    data: [
      { id: 'maint-1', ticketNumber: 'WCU-MNT-2024-001', studentIdNumber: 'WCU/2024/0001', studentId: 'user-student', studentName: 'Abebe Kebede Tadesse', studentPhone: '+251 922 123456', dormitoryName: 'Block 45 - Tewodros Hall (Men)', roomNumber: 'B45-101', category: 'WATER_PLUMBING', description: 'Shower tap valve is leaking continuously and water pressure in the 1st floor corridor washroom is fluctuating.', priority: 'HIGH', status: 'IN_PROGRESS', assignedStaffId: 'user-maint-staff', assignedStaffName: 'Engineer Dawit Girma', imageUrl: 'https://images.unsplash.com/photo-1584622650111-993a426fbf0a?w=400', repairNotes: 'Replaced rubber washer gasket and tightened flange.' },
      { id: 'maint-2', ticketNumber: 'WCU-MNT-2024-002', studentIdNumber: 'WCU/2024/0030', studentName: 'Binyam Fikre', studentPhone: '+251 911 556677', dormitoryName: 'Block 45 - Tewodros Hall (Men)', roomNumber: 'B45-103', category: 'ELECTRICITY', description: 'Fluorescent ceiling light tube and wall switch sparking when turned on. Urgent safety hazard.', priority: 'URGENT', status: 'ASSIGNED', assignedStaffId: 'user-maint-staff', assignedStaffName: 'Engineer Dawit Girma' },
      { id: 'maint-3', ticketNumber: 'WCU-MNT-2024-003', studentIdNumber: 'WCU/2024/0020', studentName: 'Samuel Alemu', studentPhone: '+251 944 332211', dormitoryName: 'Block 45 - Tewodros Hall (Men)', roomNumber: 'B45-102', category: 'DOORS_WINDOWS', description: 'Window latch bolt is stuck and cannot close securely against wind/rain.', priority: 'MEDIUM', status: 'COMPLETED', assignedStaffId: 'user-maint-staff', assignedStaffName: 'Engineer Dawit Girma', repairNotes: 'Installed new steel sliding latch and lubricated hinges.' },
      { id: 'maint-4', ticketNumber: 'WCU-MNT-2026-004', studentIdNumber: 'WCU/2024/0002', studentName: 'Tigist Haile Mengistu', studentPhone: '+251 911 887766', dormitoryName: 'Block 46 - Taytu Hall (Women)', roomNumber: 'B46-101', category: 'SANITATION_TOILET', description: 'Floor 1 washroom drainage flow slowing down; preventive cleaning needed.', priority: 'MEDIUM', status: 'SUBMITTED' }
    ],
    skipDuplicates: true
  });

  // 10. Audit Log
  await prisma.systemAuditLog.createMany({
    data: [
      { id: 'log-1', userId: 'user-admin', userName: 'Dr. Habtamu Belay', userRole: 'SUPER_ADMIN', action: 'POSTGRESQL_DATABASE_SEEDED', details: 'Initialized live PostgreSQL database tables for Wachemo University ML & Accommodation System.', ipAddress: '127.0.0.1' }
    ],
    skipDuplicates: true
  });

  return true;
}
