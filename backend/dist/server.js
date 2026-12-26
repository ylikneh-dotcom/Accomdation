"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const nodemailer_1 = __importDefault(require("nodemailer"));
const client_1 = require("@prisma/client");
const dbSeed_1 = require("./dbSeed");
const BACKEND_ENV_PATH = path_1.default.resolve(__dirname, '../.env');
dotenv_1.default.config({ path: BACKEND_ENV_PATH });
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5000;
const ML_SERVICE_URL = process.env.ML_SERVICE_URL || 'http://127.0.0.1:8000';
const prisma = new client_1.PrismaClient();
let postgresConnected = false;
let postgresError = null;
const emailTempTokens = new Map();
const sentEmailOutbox = [];
function reloadEnvFromDisk() {
    if (fs_1.default.existsSync(BACKEND_ENV_PATH)) {
        dotenv_1.default.config({ path: BACKEND_ENV_PATH, override: true });
    }
}
function isPlaceholderValue(val) {
    const lower = val.trim().toLowerCase();
    return (!lower ||
        lower.includes('your.gmail@gmail.com') ||
        lower.includes('your16charapppassword') ||
        lower.includes('your_postgres_password') ||
        lower.includes('your_password') ||
        lower === 'changeme');
}
function getEffectiveSmtpConfig() {
    reloadEnvFromDisk();
    const rawUser = (process.env.SMTP_USER || '').trim();
    const user = isPlaceholderValue(rawUser) ? '' : rawUser;
    const host = (process.env.SMTP_HOST || '').trim() || (user.toLowerCase().endsWith('@gmail.com') ? 'smtp.gmail.com' : '');
    const rawPass = (process.env.SMTP_PASS || '').trim();
    const cleanedPass = isPlaceholderValue(rawPass) ? '' : rawPass;
    const pass = host.toLowerCase().includes('gmail') ? cleanedPass.replace(/\s+/g, '') : cleanedPass;
    const port = Number(process.env.SMTP_PORT || (host.toLowerCase().includes('gmail') ? 465 : 587));
    const rawFrom = (process.env.SMTP_FROM || '').trim();
    const from = rawFrom && rawFrom.includes('@') && !isPlaceholderValue(rawFrom)
        ? rawFrom
        : user
            ? `"${rawFrom || 'Wachemo University Portal'}" <${user}>`
            : '';
    return {
        configured: Boolean(host && user && pass),
        host,
        port,
        user,
        pass,
        from,
    };
}
function persistEnvVars(updates) {
    const existing = fs_1.default.existsSync(BACKEND_ENV_PATH) ? fs_1.default.readFileSync(BACKEND_ENV_PATH, 'utf8') : '';
    const lines = existing ? existing.split(/\r?\n/) : [];
    const handled = new Set();
    const nextLines = lines.map(line => {
        const match = line.match(/^\s*([A-Za-z0-9_]+)\s*=/);
        if (match && Object.prototype.hasOwnProperty.call(updates, match[1])) {
            const key = match[1];
            handled.add(key);
            return `${key}="${updates[key]}"`;
        }
        return line;
    });
    for (const [k, v] of Object.entries(updates)) {
        if (!handled.has(k)) {
            nextLines.push(`${k}="${v}"`);
        }
        process.env[k] = v;
    }
    fs_1.default.writeFileSync(BACKEND_ENV_PATH, nextLines.filter((l, idx, arr) => idx < arr.length - 1 || l !== '').join('\n') + '\n', 'utf8');
}
function isValidEthiopianMobilePhone(phone) {
    const trimmed = String(phone || '').trim();
    // Strictly +251 9* *** **** (optional single space after +251/9*/***) OR 9******** (exact 9 digits starting with 9)
    return /^(?:\+251\s?9\d\s?\d{3}\s?\d{4}|9\d{8})$/.test(trimmed);
}
function buildTempIdHtml(recipientName, tempId, purpose) {
    const isLoginOtp = purpose === 'STUDENT_LOGIN';
    const heading = isLoginOtp
        ? 'Wachemo University Student Login Verification'
        : 'Wachemo University Account Verification';
    const lead = isLoginOtp
        ? 'Enter this <strong>6-digit verification code</strong> to complete your student login:'
        : `Your Temporary Verification ID for <strong>${purpose}</strong> is:`;
    const footerNote = isLoginOtp
        ? 'This 6-digit login code is single-use and expires in 15 minutes. If you did not attempt to sign in, ignore this email and change your password.'
        : 'Enter this Temporary ID on the Wachemo University portal to confirm your email account. It expires in 15 minutes.';
    return `<div style="font-family:Segoe UI,sans-serif;max-width:520px;margin:auto;padding:24px;border:1px solid #bae6fd;border-radius:14px;background:#ffffff;">
    <h2 style="color:#0284c7;margin:0 0 10px;">${heading}</h2>
    <p style="color:#334155;">Hello <strong>${recipientName}</strong>,</p>
    <p style="color:#334155;">${lead}</p>
    <div style="font-size:${isLoginOtp ? '32px' : '26px'};font-weight:900;letter-spacing:${isLoginOtp ? '8px' : '2px'};color:#0369a1;background:#f0f9ff;padding:16px 20px;border-radius:12px;text-align:center;border:1px dashed #38bdf8;margin:16px 0;">${tempId}</div>
    <p style="font-size:12px;color:#64748b;margin-top:14px;">${footerNote}</p>
    <hr style="border:none;border-top:1px solid #e2e8f0;margin:16px 0;" />
    <p style="font-size:11px;color:#94a3b8;margin:0;">Wachemo University Accommodation &amp; Property Management System</p>
  </div>`;
}
async function dispatchVerificationEmail(email, recipientName, tempId, purpose) {
    const smtp = getEffectiveSmtpConfig();
    const { host, user, pass, port, from } = smtp;
    if (!smtp.configured) {
        const errMsg = 'Gmail SMTP credentials are not filled in yet. Open backend/.env and set your real Gmail address in SMTP_USER and 16-character Google App Password in SMTP_PASS (or save them in Super Admin -> Settings -> Email Delivery).';
        sentEmailOutbox.unshift({
            id: `mail-${Date.now()}`,
            to: email,
            recipientName,
            purpose,
            mode: 'SMTP',
            status: 'FAILED',
            smtpError: errMsg,
            message: errMsg,
            sentAt: new Date().toISOString(),
        });
        if (sentEmailOutbox.length > 30)
            sentEmailOutbox.pop();
        return {
            delivered: false,
            smtpConfigured: false,
            mode: 'SMTP',
            smtpError: errMsg,
            message: errMsg,
        };
    }
    const isLoginOtp = purpose === 'STUDENT_LOGIN';
    const subject = isLoginOtp
        ? `[Wachemo University] Your 6-Digit Login Verification Code`
        : `[Wachemo University] Temporary Verification ID (${tempId})`;
    const text = isLoginOtp
        ? `Hello ${recipientName},\n\nYour 6-digit student login verification code is: ${tempId}\n\nThis code is single-use and expires in 15 minutes.\n\nWachemo University ICT Directorate`
        : `Hello ${recipientName},\n\nYour Temporary Verification ID for ${purpose} is: ${tempId}\n\nPlease enter this Temporary ID on the Wachemo University portal to confirm your email ownership. Expires in 15 minutes.\n\nWachemo University ICT Directorate`;
    const html = buildTempIdHtml(recipientName, tempId, purpose);
    try {
        const transporter = nodemailer_1.default.createTransport({
            host,
            port,
            secure: port === 465,
            auth: { user, pass },
            connectionTimeout: 10000,
            greetingTimeout: 10000,
        });
        await transporter.sendMail({
            from: from || `"Wachemo University Portal" <${user}>`,
            to: email,
            subject,
            text,
            html,
        });
        const rec = {
            id: `mail-${Date.now()}`,
            to: email,
            recipientName,
            purpose,
            mode: 'SMTP',
            status: 'SENT',
            message: `Temporary ID sent to ${email} via ${host}. Check your Gmail inbox (and Spam folder).`,
            sentAt: new Date().toISOString(),
        };
        sentEmailOutbox.unshift(rec);
        if (sentEmailOutbox.length > 30)
            sentEmailOutbox.pop();
        console.log(`[WACHEMO-MAIL][SMTP] Delivered Temporary ID to Gmail/email recipient ${email} (${purpose})`);
        return { delivered: true, smtpConfigured: true, mode: 'SMTP', message: rec.message };
    }
    catch (err) {
        const errMsg = `Failed to send Temporary ID to Gmail (${email}): ${err?.message || 'SMTP authentication or network error'}`;
        sentEmailOutbox.unshift({
            id: `mail-${Date.now()}`,
            to: email,
            recipientName,
            purpose,
            mode: 'SMTP',
            status: 'FAILED',
            smtpError: err?.message || 'SMTP error',
            message: errMsg,
            sentAt: new Date().toISOString(),
        });
        if (sentEmailOutbox.length > 30)
            sentEmailOutbox.pop();
        console.error('[WACHEMO-MAIL][SMTP ERROR]', errMsg);
        return {
            delivered: false,
            smtpConfigured: true,
            mode: 'SMTP',
            smtpError: err?.message || 'SMTP error',
            message: errMsg,
        };
    }
}
app.use((0, cors_1.default)());
app.use(express_1.default.json({ limit: '20mb' }));
function extractBatchYear(batch) {
    const match = String(batch || '').match(/\b(20\d{2})\b/);
    return match ? match[1] : '';
}
function alignStudentIdWithBatch(studentId, batch) {
    const cleanId = String(studentId || '').trim().toUpperCase();
    if (!cleanId || cleanId === 'PENDING-ID')
        return cleanId || 'PENDING-ID';
    const batchYear = extractBatchYear(batch);
    // Normalize WCU/YYYY/****, WCU/YYYY/***, and legacy WU/YYYY/*** to WCU/<batchYear>/****
    const match = cleanId.match(/^(?:WCU|WU)\/(\d{4})\/([A-Z0-9]{1,6})$/i);
    if (match) {
        const targetYear = batchYear || match[1];
        const seq = match[2].toUpperCase();
        const paddedSeq = seq.length < 4 ? seq.padStart(4, '0') : seq;
        return `WCU/${targetYear}/${paddedSeq}`;
    }
    return cleanId;
}
async function normalizeExistingBatchStudentIds() {
    let updatedCount = 0;
    const officialRows = await prisma.officialStudentRecord.findMany();
    for (const row of officialRows) {
        if (row.studentId && row.studentId !== 'PENDING-ID') {
            const aligned = alignStudentIdWithBatch(row.studentId, row.batch);
            if (aligned !== row.studentId) {
                await prisma.officialStudentRecord.update({
                    where: { id: row.id },
                    data: { studentId: aligned },
                }).catch(() => { });
                updatedCount += 1;
            }
        }
    }
    const studentUsers = await prisma.user.findMany({ where: { role: 'STUDENT' } });
    for (const u of studentUsers) {
        if (u.studentId && u.studentId !== 'PENDING-ID') {
            const aligned = alignStudentIdWithBatch(u.studentId, u.batch);
            if (aligned !== u.studentId) {
                await prisma.user.update({
                    where: { id: u.id },
                    data: { studentId: aligned },
                }).catch(() => { });
                updatedCount += 1;
            }
        }
    }
    const beds = await prisma.bed.findMany({ where: { status: 'OCCUPIED' } });
    for (const b of beds) {
        if (b.studentId && b.studentBatch) {
            const aligned = alignStudentIdWithBatch(b.studentId, b.studentBatch);
            if (aligned !== b.studentId) {
                await prisma.bed.update({
                    where: { id: b.id },
                    data: { studentId: aligned },
                }).catch(() => { });
                updatedCount += 1;
            }
        }
    }
    const apps = await prisma.accommodationApplication.findMany();
    for (const a of apps) {
        const alignedStuId = alignStudentIdWithBatch(a.studentId, a.batch);
        const alignedStuNum = alignStudentIdWithBatch(a.studentIdNumber, a.batch);
        if (alignedStuId !== a.studentId || alignedStuNum !== a.studentIdNumber) {
            await prisma.accommodationApplication.update({
                where: { id: a.id },
                data: { studentId: alignedStuId, studentIdNumber: alignedStuNum },
            }).catch(() => { });
            updatedCount += 1;
        }
    }
    return updatedCount;
}
async function initPostgres() {
    const dbUrl = (process.env.DATABASE_URL || '').trim();
    if (!dbUrl || isPlaceholderValue(dbUrl)) {
        postgresConnected = false;
        postgresError = 'DATABASE_URL not configured in backend/.env';
        console.warn('[WACHEMO-DB] DATABASE_URL not set; PostgreSQL queries disabled until configured.');
        return;
    }
    try {
        await prisma.$connect();
        const seeded = await (0, dbSeed_1.ensureDatabaseSeeded)(prisma);
        await normalizeExistingBatchStudentIds();
        postgresConnected = true;
        postgresError = null;
        console.log(`[WACHEMO-DB] PostgreSQL connected (${seeded ? 'initial seed created' : 'existing records loaded'}).`);
        // Trigger Python ML engine to load/retrain on live PostgreSQL tables
        void callPythonMl('/api/ml/retrain', {});
    }
    catch (err) {
        postgresConnected = false;
        postgresError = err?.message || 'Unable to connect to PostgreSQL';
        console.error('[WACHEMO-DB] Connection error:', postgresError);
    }
}
async function callPythonMl(path, body) {
    try {
        const response = await fetch(`${ML_SERVICE_URL}${path}`, {
            method: body === undefined ? 'GET' : 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: body === undefined ? undefined : JSON.stringify(body),
            signal: AbortSignal.timeout(5000),
        });
        if (!response.ok)
            return null;
        return (await response.json());
    }
    catch {
        return null;
    }
}
function formatUserForFrontend(u) {
    return {
        id: u.id,
        name: u.fullName,
        amharicName: u.amharicName || u.fullName,
        email: u.email,
        password: u.passwordHash,
        role: u.role,
        studentId: u.studentId || undefined,
        entranceId: u.entranceId || undefined,
        nationalIdFan: u.nationalIdFan || undefined,
        studentCategory: u.studentCategory || undefined,
        idCardGenerated: Boolean(u.idCardGenerated),
        idCardGeneratedAt: u.idCardGeneratedAt || undefined,
        idCardSerial: u.idCardSerial || undefined,
        collegeId: u.collegeId || undefined,
        departmentId: u.departmentId || undefined,
        departmentName: u.departmentName || undefined,
        batch: u.batch || undefined,
        semester: u.semester || undefined,
        phone: u.phone || undefined,
        avatar: u.avatarUrl || undefined,
        status: u.status || 'ACTIVE',
        emailVerified: u.emailVerified !== undefined ? Boolean(u.emailVerified) : true,
        assignedDormId: u.assignedDormId || undefined,
        assignedDormName: u.assignedDormName || undefined,
        assignedArea: u.assignedArea || undefined,
    };
}
// ==========================================
// SYSTEM HEALTH & TELEMETRY
// ==========================================
app.get('/api/health', async (_req, res) => {
    const mlHealth = await callPythonMl('/api/ml/health');
    let counts = null;
    if (postgresConnected) {
        try {
            const [students, dormitories, applications, complaints, properties] = await Promise.all([
                prisma.officialStudentRecord.count(),
                prisma.dormitory.count(),
                prisma.accommodationApplication.count(),
                prisma.maintenanceComplaint.count(),
                prisma.property.count(),
            ]);
            counts = { students, dormitories, applications, complaints, properties };
        }
        catch {
            // keep counts null
        }
    }
    res.json({
        status: postgresConnected ? 'ONLINE' : 'DB_CONFIG_REQUIRED',
        system: 'Wachemo University Accommodation & Property Management System API',
        postgresConnected,
        postgresError,
        counts,
        pythonMlOnline: Boolean(mlHealth && mlHealth.modelsLoaded),
        timestamp: new Date().toISOString(),
    });
});
// ==========================================
// BOOTSTRAP FULL STATE FROM POSTGRESQL
// ==========================================
app.get('/api/bootstrap', async (_req, res) => {
    if (!postgresConnected) {
        return res.status(503).json({ error: postgresError || 'PostgreSQL not connected' });
    }
    try {
        const [colleges, departmentsRaw, officialStudentsRaw, usersRaw, dormitories, roomsRaw, applicationsRaw, propertiesRaw, complaintsRaw, auditLogsRaw,] = await Promise.all([
            prisma.college.findMany({ orderBy: { name: 'asc' } }),
            prisma.department.findMany({ include: { college: true }, orderBy: { name: 'asc' } }),
            prisma.officialStudentRecord.findMany({ orderBy: { uploadedAt: 'desc' } }),
            prisma.user.findMany({ orderBy: { createdAt: 'asc' } }),
            prisma.dormitory.findMany({ orderBy: { blockNumber: 'asc' } }),
            prisma.room.findMany({ include: { beds: true }, orderBy: { roomNumber: 'asc' } }),
            prisma.accommodationApplication.findMany({ orderBy: { appliedDate: 'desc' } }),
            prisma.property.findMany({ orderBy: { createdAt: 'desc' } }),
            prisma.maintenanceComplaint.findMany({ orderBy: { createdAt: 'desc' } }),
            prisma.systemAuditLog.findMany({ orderBy: { timestamp: 'desc' }, take: 50 }),
        ]);
        return res.json({
            source: 'PostgreSQL',
            colleges,
            departments: departmentsRaw.map(d => ({
                id: d.id,
                collegeId: d.collegeId,
                collegeName: d.college?.name || '',
                name: d.name,
                amharicName: d.amharicName,
                code: d.code,
                isActive: d.isActive,
            })),
            officialStudents: officialStudentsRaw.map(s => ({
                id: s.id,
                studentId: s.studentId,
                entranceId: s.entranceId || undefined,
                nationalIdFan: s.nationalIdFan || undefined,
                studentCategory: s.studentCategory,
                fullName: s.fullName,
                amharicName: s.amharicName || s.fullName,
                phone: s.phone || undefined,
                collegeName: s.collegeName,
                departmentName: s.departmentName,
                batch: s.batch,
                semester: s.semester,
                gender: s.gender,
                status: s.status,
                isRegistered: s.isRegistered,
                uploadedAt: s.uploadedAt.toISOString().split('T')[0],
                notes: s.notes || undefined,
                avatar: s.avatar || undefined,
            })),
            allUsers: usersRaw.map(formatUserForFrontend),
            dormitories,
            rooms: roomsRaw.map(r => ({
                id: r.id,
                dormitoryId: r.dormitoryId,
                dormitoryName: r.dormitoryName || '',
                roomNumber: r.roomNumber,
                floorNumber: r.floorNumber,
                capacity: r.capacity,
                occupiedCount: r.occupiedCount,
                roomType: r.roomType,
                status: r.status,
                beds: r.beds.map(b => ({
                    id: b.id,
                    roomId: b.roomId,
                    bedNumber: b.bedNumber,
                    status: b.status,
                    studentId: b.studentId || undefined,
                    studentName: b.studentName || undefined,
                    studentDepartment: b.studentDepartment || undefined,
                    studentBatch: b.studentBatch || undefined,
                    assignedDate: b.assignedDate ? b.assignedDate.toISOString().split('T')[0] : undefined,
                })),
            })),
            applications: applicationsRaw.map(a => ({
                id: a.id,
                studentId: a.studentId,
                studentName: a.studentName,
                studentIdNumber: a.studentIdNumber,
                gender: a.gender,
                college: a.college,
                department: a.department,
                batch: a.batch,
                semester: a.semester,
                specialNeeds: a.specialNeeds,
                specialNeedsDescription: a.specialNeedsDescription || undefined,
                emergencyContact: a.emergencyContact,
                appliedDate: a.appliedDate.toISOString().split('T')[0],
                status: a.status,
                aiRecommendation: a.aiRoomNumber
                    ? {
                        dormitoryId: a.aiDormitoryId || 'dorm-1',
                        dormitoryName: a.aiDormitoryName || 'Block 45 - Tewodros Hall (Men)',
                        roomNumber: a.aiRoomNumber,
                        bedNumber: a.aiBedNumber || 'Bed 1 (Lower)',
                        score: a.aiScore || 92,
                        reason: a.aiReason || 'Python ML Cohort Allocation',
                    }
                    : undefined,
                allocatedDorm: a.allocatedDorm || undefined,
                allocatedRoom: a.allocatedRoom || undefined,
                allocatedBed: a.allocatedBed || undefined,
            })),
            properties: propertiesRaw.map(p => {
                let parsedImages;
                try {
                    parsedImages = p.imagesJson ? JSON.parse(p.imagesJson) : p.imageUrl ? [p.imageUrl] : undefined;
                }
                catch {
                    parsedImages = p.imageUrl ? [p.imageUrl] : undefined;
                }
                return {
                    id: p.id,
                    propertyCode: p.propertyCode,
                    name: p.name,
                    category: p.category,
                    buildingType: p.buildingType,
                    buildingName: p.buildingName,
                    roomNumber: p.roomNumber,
                    purchaseDate: p.purchaseDate.toISOString().split('T')[0],
                    condition: p.condition,
                    serialNumber: p.serialNumber || undefined,
                    assignedTo: p.assignedTo || undefined,
                    remarks: p.remarks || undefined,
                    imageUrl: p.imageUrl || undefined,
                    images: parsedImages,
                };
            }),
            complaints: complaintsRaw.map(c => ({
                id: c.id,
                ticketNumber: c.ticketNumber,
                studentId: c.studentIdNumber || c.studentId || 'SYSTEM',
                studentName: c.studentName || 'Student',
                studentPhone: c.studentPhone || '',
                dormitoryName: c.dormitoryName,
                roomNumber: c.roomNumber,
                category: c.category,
                description: c.description,
                priority: c.priority,
                status: c.status,
                assignedStaffId: c.assignedStaffId || undefined,
                assignedStaffName: c.assignedStaffName || undefined,
                imageUrl: c.imageUrl || undefined,
                repairNotes: c.repairNotes || undefined,
                repairProofUrl: c.repairProofUrl || undefined,
                createdAt: c.createdAt.toLocaleString(),
                completedAt: c.completedAt ? c.completedAt.toLocaleString() : undefined,
                adminVerificationStatus: c.adminVerificationStatus || undefined,
                adminAuditNotes: c.adminAuditNotes || undefined,
            })),
            auditLogs: auditLogsRaw.map(l => ({
                id: l.id,
                timestamp: l.timestamp.toLocaleString(),
                userId: l.userId || 'system',
                userName: l.userName || 'System',
                userRole: l.userRole || 'SYSTEM',
                action: l.action,
                details: l.details,
                ipAddress: l.ipAddress,
            })),
        });
    }
    catch (err) {
        return res.status(500).json({ error: err?.message || 'Database query error' });
    }
});
// ==========================================
// POSTGRESQL AUTH & STUDENT ROSTER ENDPOINTS
// ==========================================
app.post('/api/auth/login', async (req, res) => {
    const { identifier, password } = req.body;
    if (!identifier)
        return res.status(400).json({ success: false, error: 'Identifier is required.' });
    if (!postgresConnected)
        return res.status(503).json({ success: false, error: 'PostgreSQL offline' });
    const clean = String(identifier).trim().toLowerCase();
    const user = await prisma.user.findFirst({
        where: {
            OR: [
                { email: { equals: clean, mode: 'insensitive' } },
                { studentId: { equals: clean, mode: 'insensitive' } },
            ],
        },
    });
    if (!user)
        return res.status(401).json({ success: false, error: 'Account not found in PostgreSQL.' });
    const cleanPass = String(password || '').trim();
    if (user.passwordHash && cleanPass !== user.passwordHash) {
        return res.status(401).json({ success: false, error: 'Incorrect password.' });
    }
    return res.json({ success: true, user: formatUserForFrontend(user) });
});
// Send Temporary Verification ID strictly to Student / Staff Gmail / Email Inbox (never returned on portal)
app.post('/api/auth/send-temp-id', async (req, res) => {
    const { email, recipientName = 'Wachemo User', purpose = 'ACCOUNT_VERIFICATION' } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return res.status(400).json({ success: false, error: 'Please provide a valid Gmail or email address.' });
    }
    const isLoginOtp = purpose === 'STUDENT_LOGIN';
    const prefix = purpose === 'STAFF_INVITE' ? 'TMP-STF' : 'TMP-WCU';
    const sixDigits = String(Math.floor(100000 + Math.random() * 900000));
    const tempId = isLoginOtp ? sixDigits : `${prefix}-${sixDigits}`;
    emailTempTokens.set(cleanEmail, {
        email: cleanEmail,
        tempId,
        purpose: String(purpose),
        recipientName: String(recipientName),
        expiresAt: Date.now() + 15 * 60 * 1000,
        verified: false,
    });
    const dispatch = await dispatchVerificationEmail(cleanEmail, String(recipientName), tempId, String(purpose));
    if (!dispatch.delivered) {
        emailTempTokens.delete(cleanEmail);
        return res.status(dispatch.smtpConfigured ? 502 : 503).json({
            success: false,
            smtpConfigured: dispatch.smtpConfigured,
            error: dispatch.message,
        });
    }
    return res.json({
        success: true,
        email: cleanEmail,
        deliveryMode: 'SMTP',
        message: isLoginOtp
            ? `A 6-digit verification code has been sent to ${cleanEmail}. Check your Gmail inbox (and Spam folder).`
            : `Temporary ID sent to ${cleanEmail}. Check your Gmail inbox to get the verification code.`,
    });
});
// Admin Email / SMTP Configuration & Outbox Endpoints
app.get('/api/mail/config', (_req, res) => {
    const smtp = getEffectiveSmtpConfig();
    return res.json({
        configured: smtp.configured,
        host: smtp.host,
        port: smtp.port,
        user: smtp.user,
        from: smtp.from,
        hasPassword: Boolean(smtp.pass),
    });
});
app.post('/api/mail/config', async (req, res) => {
    const { host, port, user, pass, from } = req.body || {};
    const cleanUser = String(user || '').trim();
    const cleanHost = String(host || '').trim() || (cleanUser.toLowerCase().endsWith('@gmail.com') ? 'smtp.gmail.com' : '');
    const rawPass = String(pass || '').trim() || (process.env.SMTP_PASS || '').trim();
    const cleanPass = cleanHost.toLowerCase().includes('gmail') ? rawPass.replace(/\s+/g, '') : rawPass;
    const cleanPort = Number(port) || (cleanHost.toLowerCase().includes('gmail') ? 465 : 587);
    const cleanFrom = String(from || '').trim() || `"Wachemo University Portal" <${cleanUser}>`;
    if (!cleanHost || !cleanUser || !cleanPass) {
        return res.status(400).json({
            success: false,
            error: 'Gmail/SMTP Host, Email Address, and 16-character App Password are required.',
        });
    }
    try {
        const transporter = nodemailer_1.default.createTransport({
            host: cleanHost,
            port: cleanPort,
            secure: cleanPort === 465,
            auth: { user: cleanUser, pass: cleanPass },
            connectionTimeout: 10000,
        });
        await transporter.verify();
        persistEnvVars({
            SMTP_HOST: cleanHost,
            SMTP_PORT: String(cleanPort),
            SMTP_USER: cleanUser,
            SMTP_PASS: cleanPass,
            SMTP_FROM: cleanFrom,
        });
        return res.json({
            success: true,
            configured: true,
            message: `Gmail/SMTP connected and saved (${cleanHost}:${cleanPort} as ${cleanUser}). Temporary IDs will now send straight to Gmail inboxes!`,
        });
    }
    catch (err) {
        return res.status(400).json({
            success: false,
            error: `SMTP verification failed: ${err?.message || 'Unable to authenticate with Gmail/SMTP server'}`,
        });
    }
});
app.post('/api/mail/test', async (req, res) => {
    const { to } = req.body || {};
    const smtp = getEffectiveSmtpConfig();
    const cleanTo = String(to || smtp.user || '').trim().toLowerCase();
    if (!cleanTo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanTo)) {
        return res.status(400).json({ success: false, error: 'Please provide a valid Gmail address to test.' });
    }
    const testCode = `TMP-TST-${Math.floor(100000 + Math.random() * 900000)}`;
    const result = await dispatchVerificationEmail(cleanTo, 'Wachemo Test Recipient', testCode, 'SMTP_TEST');
    if (!result.delivered) {
        return res.status(result.smtpConfigured ? 502 : 503).json({
            success: false,
            smtpConfigured: result.smtpConfigured,
            deliveryMode: 'SMTP',
            error: result.message,
        });
    }
    return res.json({
        success: true,
        deliveryMode: 'SMTP',
        message: `Test Temporary ID email sent to ${cleanTo}. Check your Gmail inbox to view it.`,
    });
});
app.get('/api/mail/outbox', (_req, res) => {
    return res.json({ outbox: sentEmailOutbox });
});
// Verify Temporary ID submitted by user
app.post('/api/auth/verify-temp-id', (req, res) => {
    const { email, tempId } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanCode = String(tempId || '').trim().toUpperCase();
    const entry = emailTempTokens.get(cleanEmail);
    if (!entry) {
        return res.status(404).json({ success: false, error: 'No Temporary ID was requested for this email yet.' });
    }
    if (Date.now() > entry.expiresAt) {
        emailTempTokens.delete(cleanEmail);
        return res.status(410).json({ success: false, error: 'Temporary ID expired. Please request a new one.' });
    }
    if (entry.tempId.toUpperCase() !== cleanCode) {
        return res.status(400).json({ success: false, error: 'Temporary ID does not match the code sent to your email.' });
    }
    if (entry.purpose === 'STUDENT_LOGIN') {
        // Single-use 6-digit OTP for every student login
        emailTempTokens.delete(cleanEmail);
        return res.json({ success: true, verified: true, message: '6-digit login code verified!' });
    }
    entry.verified = true;
    emailTempTokens.set(cleanEmail, entry);
    return res.json({ success: true, verified: true, message: 'Email ownership verified!' });
});
// Change Email and/or Password via Email Temporary ID Verification
app.post('/api/auth/change-by-email', async (req, res) => {
    const { currentEmail, targetEmail, newEmail, newPassword, tempId } = req.body || {};
    const verifyTarget = String(targetEmail || currentEmail || '').trim().toLowerCase();
    const cleanCode = String(tempId || '').trim().toUpperCase();
    const entry = emailTempTokens.get(verifyTarget);
    if (!entry || (!entry.verified && entry.tempId.toUpperCase() !== cleanCode) || Date.now() > entry.expiresAt) {
        return res.status(400).json({ success: false, error: 'Invalid or expired Temporary ID from email.' });
    }
    entry.verified = true;
    if (postgresConnected) {
        try {
            const lookupEmail = String(currentEmail || verifyTarget).trim().toLowerCase();
            const user = await prisma.user.findFirst({
                where: { email: { equals: lookupEmail, mode: 'insensitive' } },
            });
            if (user) {
                await prisma.user.update({
                    where: { id: user.id },
                    data: {
                        ...(newEmail ? { email: String(newEmail).trim().toLowerCase() } : {}),
                        ...(newPassword ? { passwordHash: String(newPassword).trim() } : {}),
                        emailVerified: true,
                    },
                });
            }
        }
        catch (err) {
            return res.status(400).json({ success: false, error: err?.message });
        }
    }
    emailTempTokens.delete(verifyTarget);
    return res.json({
        success: true,
        message: 'Credentials updated successfully via Email Verification.',
    });
});
app.post('/api/students', async (req, res) => {
    if (!postgresConnected)
        return res.status(503).json({ error: 'PostgreSQL offline' });
    const data = req.body;
    try {
        const alignedStudentId = alignStudentIdWithBatch(data.studentId || 'PENDING-ID', data.batch);
        const created = await prisma.officialStudentRecord.create({
            data: {
                id: data.id || undefined,
                studentId: alignedStudentId,
                entranceId: data.entranceId || null,
                nationalIdFan: data.nationalIdFan || null,
                studentCategory: data.studentCategory || 'SENIOR',
                fullName: data.fullName,
                amharicName: data.amharicName || data.fullName,
                phone: data.phone || null,
                collegeName: data.collegeName,
                departmentName: data.departmentName,
                batch: data.batch,
                semester: data.semester || 'Semester 1',
                gender: data.gender === 'FEMALE' ? 'FEMALE' : 'MALE',
                status: data.status || 'VERIFIED',
                isRegistered: Boolean(data.isRegistered),
                notes: data.notes || null,
                avatar: data.avatar || null,
            },
        });
        void callPythonMl('/api/ml/retrain', {});
        return res.json({ success: true, student: created });
    }
    catch (err) {
        return res.status(400).json({ error: err?.message });
    }
});
app.post('/api/students/bulk', async (req, res) => {
    if (!postgresConnected)
        return res.status(503).json({ error: 'PostgreSQL offline' });
    const records = req.body?.records || [];
    try {
        const rows = records.map(r => ({
            id: r.id || undefined,
            studentId: alignStudentIdWithBatch(r.studentId || 'PENDING-ID', r.batch),
            entranceId: r.entranceId || null,
            nationalIdFan: r.nationalIdFan || null,
            studentCategory: r.studentCategory || 'SENIOR',
            fullName: r.fullName,
            amharicName: r.amharicName || r.fullName,
            phone: r.phone || null,
            collegeName: r.collegeName,
            departmentName: r.departmentName,
            batch: r.batch,
            semester: r.semester || 'Semester 1',
            gender: r.gender === 'FEMALE' ? 'FEMALE' : 'MALE',
            status: r.status || 'VERIFIED',
            isRegistered: Boolean(r.isRegistered),
            notes: r.notes || 'Bulk imported',
            avatar: r.avatar || null,
        }));
        const result = await prisma.officialStudentRecord.createMany({ data: rows, skipDuplicates: true });
        void callPythonMl('/api/ml/retrain', {});
        return res.json({ success: true, inserted: result.count });
    }
    catch (err) {
        return res.status(400).json({ error: err?.message });
    }
});
app.post('/api/students/align-batch-ids', async (_req, res) => {
    if (!postgresConnected) {
        return res.status(503).json({
            success: false,
            error: postgresError || 'PostgreSQL offline; configure DATABASE_URL in backend/.env',
        });
    }
    try {
        const updatedCount = await normalizeExistingBatchStudentIds();
        void callPythonMl('/api/ml/retrain', {});
        return res.json({
            success: true,
            updatedCount,
            message: `Database batch-ID alignment completed (${updatedCount} record(s) updated).`,
        });
    }
    catch (err) {
        return res.status(500).json({ success: false, error: err?.message || 'Database alignment failed' });
    }
});
app.patch('/api/students/:id', async (req, res) => {
    if (!postgresConnected)
        return res.status(503).json({ error: 'PostgreSQL offline' });
    try {
        const patchData = { ...req.body };
        if (patchData.studentId || patchData.batch) {
            const current = await prisma.officialStudentRecord.findUnique({ where: { id: String(req.params.id) } });
            const targetBatch = patchData.batch ?? current?.batch;
            const targetId = patchData.studentId ?? current?.studentId;
            if (targetId) {
                patchData.studentId = alignStudentIdWithBatch(targetId, targetBatch);
            }
        }
        const updated = await prisma.officialStudentRecord.update({
            where: { id: String(req.params.id) },
            data: patchData,
        });
        return res.json({ success: true, student: updated });
    }
    catch (err) {
        return res.status(400).json({ error: err?.message });
    }
});
app.delete('/api/students/:id', async (req, res) => {
    if (!postgresConnected)
        return res.status(503).json({ error: 'PostgreSQL offline' });
    try {
        await prisma.officialStudentRecord.delete({ where: { id: String(req.params.id) } });
        return res.json({ success: true });
    }
    catch (err) {
        return res.status(400).json({ error: err?.message });
    }
});
app.post('/api/staff', async (req, res) => {
    if (!postgresConnected)
        return res.status(503).json({ error: 'PostgreSQL offline' });
    const u = req.body;
    try {
        const created = await prisma.user.create({
            data: {
                id: u.id || undefined,
                email: u.email,
                passwordHash: u.password || 'password123',
                role: u.role,
                fullName: u.name || u.fullName,
                amharicName: u.amharicName || u.name,
                phone: u.phone || null,
                avatarUrl: u.avatar || null,
                status: u.status || 'ACTIVE',
                temporaryId: u.temporaryId || null,
                emailVerified: u.emailVerified !== undefined ? Boolean(u.emailVerified) : false,
                assignedDormName: u.assignedDormName || null,
                assignedArea: u.assignedArea || null,
            },
        });
        return res.json({ success: true, user: formatUserForFrontend(created) });
    }
    catch (err) {
        return res.status(400).json({ error: err?.message });
    }
});
app.patch('/api/staff/:id', async (req, res) => {
    if (!postgresConnected)
        return res.status(503).json({ error: 'PostgreSQL offline' });
    const u = req.body;
    try {
        const updated = await prisma.user.update({
            where: { id: String(req.params.id) },
            data: {
                ...(u.name ? { fullName: u.name } : {}),
                ...(u.amharicName ? { amharicName: u.amharicName } : {}),
                ...(u.email ? { email: u.email } : {}),
                ...(u.phone ? { phone: u.phone } : {}),
                ...(u.password ? { passwordHash: u.password } : {}),
                ...(u.role ? { role: u.role } : {}),
                ...(u.status ? { status: u.status } : {}),
                ...(u.temporaryId !== undefined ? { temporaryId: u.temporaryId } : {}),
                ...(u.emailVerified !== undefined ? { emailVerified: Boolean(u.emailVerified) } : {}),
                ...(u.assignedDormName !== undefined ? { assignedDormName: u.assignedDormName } : {}),
                ...(u.assignedArea !== undefined ? { assignedArea: u.assignedArea } : {}),
                ...(u.idCardGenerated !== undefined ? { idCardGenerated: u.idCardGenerated } : {}),
                ...(u.idCardGeneratedAt ? { idCardGeneratedAt: u.idCardGeneratedAt } : {}),
                ...(u.idCardSerial ? { idCardSerial: u.idCardSerial } : {}),
                ...(u.avatar ? { avatarUrl: u.avatar } : {}),
            },
        });
        return res.json({ success: true, user: formatUserForFrontend(updated) });
    }
    catch (err) {
        return res.status(400).json({ error: err?.message });
    }
});
app.post('/api/users/register-student', async (req, res) => {
    const { officialRecordId, newStudentId, nationalIdFan, batch, semester, phone, avatar, user } = req.body;
    if (!isValidEthiopianMobilePhone(phone)) {
        return res.status(400).json({
            success: false,
            error: 'Phone number must strictly match +251 9* *** **** or 9******** (exact 9 digits starting with 9).',
        });
    }
    if (!postgresConnected)
        return res.status(503).json({ error: 'PostgreSQL offline' });
    const alignedNewStudentId = alignStudentIdWithBatch(newStudentId, batch);
    try {
        const createdUser = await prisma.user.create({
            data: {
                id: user.id,
                email: user.email,
                passwordHash: user.password || 'password123',
                role: 'STUDENT',
                fullName: user.name,
                amharicName: user.amharicName || user.name,
                studentId: alignedNewStudentId,
                entranceId: user.entranceId || null,
                nationalIdFan: nationalIdFan || null,
                studentCategory: user.studentCategory || 'SENIOR',
                collegeId: user.collegeId || null,
                departmentId: user.departmentId || null,
                departmentName: user.departmentName || null,
                batch,
                semester,
                phone: phone || null,
                avatarUrl: avatar || null,
                status: 'ACTIVE',
                temporaryId: user.temporaryId || null,
                emailVerified: user.emailVerified !== undefined ? Boolean(user.emailVerified) : true,
            },
        });
        if (officialRecordId) {
            await prisma.officialStudentRecord.update({
                where: { id: officialRecordId },
                data: {
                    studentId: alignedNewStudentId,
                    nationalIdFan: nationalIdFan || undefined,
                    batch,
                    semester,
                    phone: phone || undefined,
                    isRegistered: true,
                    status: 'VERIFIED',
                    avatar: avatar || undefined,
                    userId: createdUser.id,
                },
            });
        }
        void callPythonMl('/api/ml/retrain', {});
        return res.json({ success: true, user: formatUserForFrontend(createdUser) });
    }
    catch (err) {
        return res.status(400).json({ error: err?.message });
    }
});
app.post('/api/applications', async (req, res) => {
    if (!postgresConnected)
        return res.status(503).json({ error: 'PostgreSQL offline' });
    const data = req.body;
    try {
        // Score room recommendation dynamically with PostgreSQL Python ML engine
        const mlRec = await callPythonMl('/api/ml/recommend-room', { student: data });
        const best = mlRec?.best || data.aiRecommendation;
        const created = await prisma.accommodationApplication.create({
            data: {
                id: data.id || undefined,
                studentId: data.studentId,
                studentName: data.studentName,
                studentIdNumber: data.studentIdNumber,
                gender: data.gender === 'FEMALE' ? 'FEMALE' : 'MALE',
                college: data.college,
                department: data.department,
                batch: data.batch,
                semester: data.semester || 'Semester 1',
                specialNeeds: Boolean(data.specialNeeds),
                specialNeedsDescription: data.specialNeedsDescription || null,
                emergencyContact: data.emergencyContact,
                status: 'AI_RECOMMENDED',
                aiDormitoryId: best?.dormitoryId || null,
                aiDormitoryName: best?.dormitoryName || null,
                aiRoomNumber: best?.roomNumber || null,
                aiBedNumber: best?.bedNumber || null,
                aiScore: best?.mlScore ? Math.round(best.mlScore) : (best?.score || 94),
                aiReason: best?.reason || 'PostgreSQL Python ML Cohort Allocation',
            },
        });
        return res.json({ success: true, application: created, recommendation: best });
    }
    catch (err) {
        return res.status(400).json({ error: err?.message });
    }
});
app.post('/api/applications/:id/allocate', async (req, res) => {
    if (!postgresConnected)
        return res.status(503).json({ error: 'PostgreSQL offline' });
    const { dormName, roomNumber, bedNumber, studentIdNumber, studentName, department, batch } = req.body;
    try {
        const updatedApp = await prisma.accommodationApplication.update({
            where: { id: String(req.params.id) },
            data: {
                status: 'ALLOCATED',
                allocatedDorm: dormName,
                allocatedRoom: roomNumber,
                allocatedBed: bedNumber,
            },
        });
        const room = await prisma.room.findUnique({ where: { roomNumber }, include: { beds: true } });
        if (room) {
            const targetBed = room.beds.find(b => b.bedNumber === bedNumber);
            if (targetBed) {
                await prisma.bed.update({
                    where: { id: targetBed.id },
                    data: {
                        status: 'OCCUPIED',
                        studentId: studentIdNumber || updatedApp.studentIdNumber,
                        studentName: studentName || updatedApp.studentName,
                        studentDepartment: department || updatedApp.department,
                        studentBatch: batch || updatedApp.batch,
                        assignedDate: new Date(),
                    },
                });
                const newOccupied = room.beds.filter(b => b.id === targetBed.id || b.status === 'OCCUPIED').length;
                await prisma.room.update({
                    where: { id: room.id },
                    data: {
                        occupiedCount: newOccupied,
                        status: newOccupied >= room.capacity ? 'FULL' : 'AVAILABLE',
                    },
                });
                await prisma.dormitory.update({
                    where: { id: room.dormitoryId },
                    data: { occupiedBeds: { increment: 1 } },
                });
            }
        }
        void callPythonMl('/api/ml/retrain', {});
        return res.json({ success: true, application: updatedApp });
    }
    catch (err) {
        return res.status(400).json({ error: err?.message });
    }
});
app.post('/api/properties', async (req, res) => {
    if (!postgresConnected)
        return res.status(503).json({ error: 'PostgreSQL offline' });
    const p = req.body;
    try {
        const created = await prisma.property.create({
            data: {
                id: p.id || undefined,
                propertyCode: p.propertyCode,
                name: p.name,
                category: p.category,
                buildingType: p.buildingType,
                buildingName: p.buildingName,
                roomNumber: p.roomNumber,
                purchaseDate: p.purchaseDate ? new Date(p.purchaseDate) : new Date(),
                condition: p.condition || 'GOOD',
                serialNumber: p.serialNumber || null,
                assignedTo: p.assignedTo || null,
                remarks: p.remarks || null,
                imageUrl: p.imageUrl || (Array.isArray(p.images) ? p.images[0] : null),
                imagesJson: Array.isArray(p.images) ? JSON.stringify(p.images) : null,
            },
        });
        return res.json({ success: true, property: created });
    }
    catch (err) {
        return res.status(400).json({ error: err?.message });
    }
});
app.post('/api/properties/:id/transfer', async (req, res) => {
    if (!postgresConnected)
        return res.status(503).json({ error: 'PostgreSQL offline' });
    const { buildingName, roomNumber } = req.body;
    try {
        const updated = await prisma.property.update({
            where: { id: String(req.params.id) },
            data: { buildingName, roomNumber },
        });
        return res.json({ success: true, property: updated });
    }
    catch (err) {
        return res.status(400).json({ error: err?.message });
    }
});
app.post('/api/complaints', async (req, res) => {
    if (!postgresConnected)
        return res.status(503).json({ error: 'PostgreSQL offline' });
    const c = req.body;
    try {
        // Use Python NLP complaint severity classifier if no priority specified
        let predictedPriority = c.priority;
        if (!predictedPriority) {
            const mlCls = await callPythonMl('/api/ml/classify-complaint', {
                description: c.description || '',
                category: c.category || '',
            });
            predictedPriority = mlCls?.predictedPriority || 'MEDIUM';
        }
        const created = await prisma.maintenanceComplaint.create({
            data: {
                id: c.id || undefined,
                ticketNumber: c.ticketNumber,
                studentIdNumber: c.studentId || null,
                studentName: c.studentName || null,
                studentPhone: c.studentPhone || null,
                dormitoryName: c.dormitoryName,
                roomNumber: c.roomNumber,
                category: c.category || 'OTHER',
                description: c.description,
                priority: predictedPriority,
                status: c.status || 'SUBMITTED',
                imageUrl: c.imageUrl || null,
            },
        });
        void callPythonMl('/api/ml/retrain', {});
        return res.json({ success: true, complaint: created });
    }
    catch (err) {
        return res.status(400).json({ error: err?.message });
    }
});
app.patch('/api/complaints/:id', async (req, res) => {
    if (!postgresConnected)
        return res.status(503).json({ error: 'PostgreSQL offline' });
    try {
        const updated = await prisma.maintenanceComplaint.update({
            where: { id: String(req.params.id) },
            data: {
                ...(req.body.status ? { status: req.body.status } : {}),
                ...(req.body.repairNotes !== undefined ? { repairNotes: req.body.repairNotes } : {}),
                ...(req.body.repairProofUrl !== undefined ? { repairProofUrl: req.body.repairProofUrl } : {}),
                ...(req.body.adminVerificationStatus !== undefined ? { adminVerificationStatus: req.body.adminVerificationStatus } : {}),
                ...(req.body.adminAuditNotes !== undefined ? { adminAuditNotes: req.body.adminAuditNotes } : {}),
            },
        });
        return res.json({ success: true, complaint: updated });
    }
    catch (err) {
        return res.status(400).json({ error: err?.message });
    }
});
// ==========================================
// PYTHON MACHINE LEARNING + POSTGRESQL ENDPOINTS
// ==========================================
app.get('/api/ai/health', async (_req, res) => {
    const mlHealth = await callPythonMl('/api/ml/health');
    if (mlHealth) {
        return res.json({ ...mlHealth, nodePostgresConnected: postgresConnected });
    }
    return res.status(503).json({
        status: 'DEGRADED',
        engine: 'Python ML microservice unreachable on port 8000',
        modelsLoaded: false,
        nodePostgresConnected: postgresConnected,
    });
});
app.post('/api/ai/retrain', async (_req, res) => {
    const mlRes = await callPythonMl('/api/ml/retrain', {});
    if (mlRes)
        return res.json(mlRes);
    return res.status(503).json({ error: 'Python ML retrain failed or service offline' });
});
app.post('/api/ai/recommend-room', async (req, res) => {
    const { student, rooms, studentId, department, batch, specialNeeds, gender, college } = req.body;
    const mlResult = await callPythonMl('/api/ml/recommend-room', {
        student: student || { studentId, department, batch, specialNeeds, gender, college },
        rooms: Array.isArray(rooms) && rooms.length > 0 ? rooms : null,
    });
    if (mlResult)
        return res.json(mlResult);
    return res.status(503).json({ error: 'Python ML recommendation service unavailable.' });
});
app.post('/api/ai/chat', async (req, res) => {
    const { message, query, language, context } = req.body;
    const promptText = String(query ?? message ?? '');
    const mlReply = await callPythonMl('/api/ml/chat', {
        query: promptText,
        language: language || 'en',
        context: context || null,
    });
    if (mlReply) {
        const replyLang = mlReply.effectiveLanguage || language || 'en';
        return res.json({
            ...mlReply,
            reply: replyLang === 'am' ? mlReply.amharicText : mlReply.text,
        });
    }
    return res.status(503).json({
        error: 'Python ML + PostgreSQL AI chat service unavailable on port 8000.',
    });
});
app.post('/api/ai/predict-maintenance', async (req, res) => {
    const { dormitories, complaints } = req.body || {};
    const mlPred = await callPythonMl('/api/ml/predict-maintenance', {
        dormitories: Array.isArray(dormitories) && dormitories.length > 0 ? dormitories : null,
        complaints: Array.isArray(complaints) && complaints.length > 0 ? complaints : null,
    });
    if (mlPred)
        return res.json(mlPred);
    return res.status(503).json({ error: 'Python ML predictive maintenance service unavailable.' });
});
app.post('/api/ai/classify-complaint', async (req, res) => {
    const { description = '', category = '' } = req.body;
    const mlClass = await callPythonMl('/api/ml/classify-complaint', { description, category });
    if (mlClass)
        return res.json(mlClass);
    return res.status(503).json({ error: 'Python ML complaint classifier unavailable.' });
});
void initPostgres().finally(() => {
    app.listen(PORT, () => {
        console.log(`[WACHEMO-BACKEND] Server listening on port ${PORT}`);
        console.log(`[WACHEMO-BACKEND] Python ML Proxy Target: ${ML_SERVICE_URL}`);
    });
});
