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
const sharedStore_1 = require("./sharedStore");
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
// ==========================================
// REAL-TIME SSE BROADCAST POOL (ALL DEVICES)
// ==========================================
const sseClients = new Set();
function broadcastRealtime(scope, notification) {
    const state = (0, sharedStore_1.loadSharedState)();
    const payload = JSON.stringify({
        type: 'state_updated',
        scope,
        version: state.version,
        updatedAt: state.updatedAt,
        notification: notification || null,
    });
    for (const client of sseClients) {
        try {
            client.write(`event: state_updated\ndata: ${payload}\n\n`);
        }
        catch {
            sseClients.delete(client);
        }
    }
}
setInterval(() => {
    for (const client of sseClients) {
        try {
            client.write(': ping\n\n');
        }
        catch {
            sseClients.delete(client);
        }
    }
}, 20000);
const STAFF_ROLES = [
    'DORMITORY_MANAGER',
    'ACCOMMODATION_OFFICER',
    'PROPERTY_MANAGER',
    'MAINTENANCE_STAFF',
];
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
app.use((0, cors_1.default)({ origin: true, credentials: true }));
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
    const props = await prisma.property.findMany();
    for (const p of props) {
        const nextCode = p.propertyCode ? p.propertyCode.replace(/^WU-/i, 'WCU-') : p.propertyCode;
        const nextSerial = p.serialNumber ? p.serialNumber.replace(/-WU-/gi, '-WCU-') : p.serialNumber;
        if (nextCode !== p.propertyCode || nextSerial !== p.serialNumber) {
            await prisma.property.update({
                where: { id: p.id },
                data: { propertyCode: nextCode, serialNumber: nextSerial },
            }).catch(() => { });
            updatedCount += 1;
        }
    }
    const tickets = await prisma.maintenanceComplaint.findMany();
    for (const t of tickets) {
        const nextTicket = t.ticketNumber ? t.ticketNumber.replace(/^WU-/i, 'WCU-') : t.ticketNumber;
        const nextStuIdNum = t.studentIdNumber ? alignStudentIdWithBatch(t.studentIdNumber) : t.studentIdNumber;
        if (nextTicket !== t.ticketNumber || nextStuIdNum !== t.studentIdNumber) {
            await prisma.maintenanceComplaint.update({
                where: { id: t.id },
                data: { ticketNumber: nextTicket, studentIdNumber: nextStuIdNum },
            }).catch(() => { });
            updatedCount += 1;
        }
    }
    const legacyUsers = await prisma.user.findMany({ where: { email: 'abebe.wu@wachemo.edu.et' } });
    for (const lu of legacyUsers) {
        await prisma.user.update({
            where: { id: lu.id },
            data: { email: 'abebe.wcu@wachemo.edu.et' },
        }).catch(() => { });
        updatedCount += 1;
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
        verificationEmail: u.verificationEmail || undefined,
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
    const shared = (0, sharedStore_1.loadSharedState)();
    res.json({
        status: postgresConnected ? 'ONLINE' : 'SHARED_STORE_ONLINE',
        system: 'Wachemo University Accommodation & Property Management System API',
        postgresConnected,
        postgresError,
        sharedStoreVersion: shared.version,
        sharedStoreCounts: {
            students: shared.officialStudents.length,
            users: shared.allUsers.length,
            dormitories: shared.dormitories.length,
            applications: shared.applications.length,
            complaints: shared.complaints.length,
            properties: shared.properties.length,
            notifications: shared.notifications.length,
        },
        counts,
        pythonMlOnline: Boolean(mlHealth && mlHealth.modelsLoaded),
        timestamp: new Date().toISOString(),
    });
});
// Real-time Server-Sent Events stream for all phones & PCs
app.get('/api/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();
    const state = (0, sharedStore_1.loadSharedState)();
    res.write(`event: connected\ndata: ${JSON.stringify({ version: state.version, updatedAt: state.updatedAt })}\n\n`);
    sseClients.add(res);
    req.on('close', () => {
        sseClients.delete(res);
    });
});
// ==========================================
// BOOTSTRAP FULL STATE (POSTGRESQL OR SHARED SERVER STORE)
// ==========================================
app.get('/api/bootstrap', async (_req, res) => {
    const shared = (0, sharedStore_1.loadSharedState)();
    if (!postgresConnected) {
        return res.json({
            source: 'SHARED_STORE',
            version: shared.version,
            updatedAt: shared.updatedAt,
            colleges: shared.colleges,
            departments: shared.departments,
            officialStudents: shared.officialStudents,
            allUsers: shared.allUsers.map(sharedStore_1.sanitizeUserForClient),
            dormitories: shared.dormitories,
            rooms: shared.rooms,
            applications: shared.applications,
            properties: shared.properties,
            complaints: shared.complaints,
            auditLogs: shared.auditLogs,
            notifications: shared.notifications,
            emailChangeRequests: shared.emailChangeRequests,
        });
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
            notifications: shared.notifications,
            emailChangeRequests: shared.emailChangeRequests,
            version: shared.version,
        });
    }
    catch (err) {
        return res.status(500).json({ error: err?.message || 'Database query error' });
    }
});
// ==========================================
// AUTH & SHARED CROSS-DEVICE LOGIN
// ==========================================
app.post('/api/auth/login', async (req, res) => {
    const { identifier, password } = req.body;
    if (!identifier)
        return res.status(400).json({ success: false, error: 'Identifier is required.' });
    const clean = String(identifier).trim().toLowerCase();
    const alignedId = alignStudentIdWithBatch(clean).toLowerCase();
    const cleanPass = String(password || '').trim();
    if (postgresConnected) {
        const users = await prisma.user.findMany({
            where: {
                OR: [
                    { email: { equals: clean, mode: 'insensitive' } },
                    { studentId: { equals: clean, mode: 'insensitive' } },
                    { studentId: { equals: alignedId, mode: 'insensitive' } },
                ],
            },
        });
        if (users.length === 1) {
            const user = users[0];
            if (user.passwordHash && cleanPass !== user.passwordHash) {
                return res.status(401).json({ success: false, error: 'Incorrect password.' });
            }
            return res.json({ success: true, user: formatUserForFrontend(user) });
        }
        if (users.length > 1) {
            const matchingPass = users.filter(u => !u.passwordHash || cleanPass === u.passwordHash);
            if (matchingPass.length === 0) {
                return res.status(401).json({ success: false, error: 'Incorrect password.' });
            }
            if (matchingPass.length === 1) {
                return res.json({ success: true, user: formatUserForFrontend(matchingPass[0]) });
            }
            return res.json({
                success: false,
                requiresAccountChoice: true,
                matchingAccounts: matchingPass.map(formatUserForFrontend).map(sharedStore_1.sanitizeUserForClient),
                message: 'Multiple staff/admin accounts share this email. Select which account you want to sign into.',
            });
        }
    }
    const shared = (0, sharedStore_1.loadSharedState)();
    const matches = shared.allUsers.filter((u) => (u.email && String(u.email).trim().toLowerCase() === clean) ||
        (u.studentId && (String(u.studentId).trim().toLowerCase() === clean ||
            String(u.studentId).trim().toLowerCase() === alignedId)) ||
        (u.entranceId && String(u.entranceId).trim().toLowerCase() === clean));
    if (matches.length === 0) {
        return res.status(401).json({ success: false, error: 'Account not found on the server.' });
    }
    const passMatches = matches.filter((u) => cleanPass === (u.password || u.passwordHash || 'password123'));
    if (passMatches.length === 0) {
        return res.status(401).json({ success: false, error: 'Incorrect password.' });
    }
    if (passMatches.length > 1) {
        return res.json({
            success: false,
            requiresAccountChoice: true,
            matchingAccounts: passMatches.map(sharedStore_1.sanitizeUserForClient),
            message: 'Multiple staff/admin accounts use ylikneh@gmail.com. Select the role you want to sign into — a 6-digit code will be sent to ylikneh@gmail.com.',
        });
    }
    return res.json({ success: true, user: (0, sharedStore_1.sanitizeUserForClient)(passMatches[0]) });
});
// Send Temporary Verification ID strictly to Student / Staff Gmail / Email Inbox (never returned on portal)
app.post('/api/auth/send-temp-id', async (req, res) => {
    const { email, recipientName = 'Wachemo User', purpose = 'ACCOUNT_VERIFICATION' } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return res.status(400).json({ success: false, error: 'Please provide a valid Gmail or email address.' });
    }
    const isLoginOtp = purpose === 'STUDENT_LOGIN' || purpose === 'STAFF_LOGIN';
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
    if (entry.purpose === 'STUDENT_LOGIN' || entry.purpose === 'STAFF_LOGIN') {
        // Single-use 6-digit OTP for every student, staff & admin login
        emailTempTokens.delete(cleanEmail);
        return res.json({ success: true, verified: true, message: '6-digit login code verified!' });
    }
    entry.verified = true;
    emailTempTokens.set(cleanEmail, entry);
    return res.json({ success: true, verified: true, message: 'Email ownership verified!' });
});
// Change Email and/or Password via Email Temporary ID Verification
// Staff email changes require Super Admin approval before taking effect
app.post('/api/auth/change-by-email', async (req, res) => {
    const { userId, currentEmail, targetEmail, newEmail, newPassword, tempId } = req.body || {};
    const verifyTarget = String(targetEmail || currentEmail || '').trim().toLowerCase();
    const lookupEmail = String(currentEmail || verifyTarget).trim().toLowerCase();
    const cleanNewEmail = newEmail ? String(newEmail).trim().toLowerCase() : '';
    const cleanCode = String(tempId || '').trim().toUpperCase();
    const entry = emailTempTokens.get(verifyTarget);
    if (!entry || (!entry.verified && entry.tempId.toUpperCase() !== cleanCode) || Date.now() > entry.expiresAt) {
        return res.status(400).json({ success: false, error: 'Invalid or expired Temporary ID from email.' });
    }
    entry.verified = true;
    const shared = (0, sharedStore_1.loadSharedState)();
    const userIdx = userId
        ? shared.allUsers.findIndex((u) => u.id === String(userId))
        : shared.allUsers.findIndex((u) => String(u.email || '').trim().toLowerCase() === lookupEmail);
    const targetUser = userIdx >= 0 ? shared.allUsers[userIdx] : null;
    const isStaffEmailChange = targetUser &&
        STAFF_ROLES.includes(targetUser.role) &&
        cleanNewEmail &&
        cleanNewEmail !== lookupEmail;
    if (isStaffEmailChange) {
        // If password also changed, apply password immediately
        if (newPassword) {
            shared.allUsers[userIdx].password = String(newPassword).trim();
        }
        const reqObj = {
            id: `ecr-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            userId: targetUser.id,
            userName: targetUser.name || targetUser.fullName,
            userRole: targetUser.role,
            currentEmail: lookupEmail,
            requestedEmail: cleanNewEmail,
            status: 'PENDING',
            requestedAt: new Date().toISOString(),
        };
        shared.emailChangeRequests = [reqObj, ...(shared.emailChangeRequests || [])];
        const notif = (0, sharedStore_1.pushNotification)(shared, {
            title: `Staff Email Change Approval Needed`,
            amharicTitle: `የሰራተኛ ኢሜይል መቀየር ማረጋገጫ ያስፈልጋል`,
            message: `${reqObj.userName} (${reqObj.userRole}) requested to change email from ${lookupEmail} to ${cleanNewEmail}. Approve in Staff & Admin tab.`,
            amharicMessage: `${reqObj.userName} ኢሜይላቸውን ከ ${lookupEmail} ወደ ${cleanNewEmail} ለመቀየር ጠይቀዋል:: በአስተዳዳሪ ማረጋገጫ ይጠብቃል::`,
            type: 'WARNING',
            category: 'EMAIL_SECURITY',
            targetRoles: ['SUPER_ADMIN'],
            relatedId: reqObj.id,
            relatedTab: 'staff',
        });
        (0, sharedStore_1.pushAuditLog)(shared, {
            userId: targetUser.id,
            userName: reqObj.userName,
            userRole: reqObj.userRole,
            action: 'STAFF_EMAIL_CHANGE_REQUESTED',
            details: `Requested email change ${lookupEmail} -> ${cleanNewEmail} (pending Super Admin approval).`,
        });
        (0, sharedStore_1.saveSharedState)(shared);
        broadcastRealtime('email_change_requests', notif);
        if (postgresConnected && newPassword) {
            await prisma.user.update({ where: { id: targetUser.id }, data: { passwordHash: String(newPassword).trim() } }).catch(() => { });
        }
        emailTempTokens.delete(verifyTarget);
        return res.json({
            success: true,
            pendingAdminApproval: true,
            request: reqObj,
            message: 'Your email ownership was verified! Because this is a staff account, your email change has been submitted to Super Admin for final approval.',
        });
    }
    // Non-staff or Admin or Password-only: apply immediately
    if (userIdx >= 0) {
        if (cleanNewEmail)
            shared.allUsers[userIdx].email = cleanNewEmail;
        if (newPassword)
            shared.allUsers[userIdx].password = String(newPassword).trim();
        shared.allUsers[userIdx].emailVerified = true;
        const notif = (0, sharedStore_1.pushNotification)(shared, {
            title: 'Account Security Updated',
            amharicTitle: 'የመለያ ደህንነት ተሻሽሏል',
            message: `Your email/password settings were updated via Gmail verification.`,
            amharicMessage: `የኢሜይል/የይለፍ ቃል መረጃዎ በGmail ማረጋገጫ ተሻሽሏል::`,
            type: 'SUCCESS',
            category: 'EMAIL_SECURITY',
            targetRoles: [shared.allUsers[userIdx].role],
            targetUserIds: [shared.allUsers[userIdx].id],
        });
        (0, sharedStore_1.saveSharedState)(shared);
        broadcastRealtime('allUsers', notif);
    }
    if (postgresConnected) {
        try {
            const user = await prisma.user.findFirst({
                where: { email: { equals: lookupEmail, mode: 'insensitive' } },
            });
            if (user) {
                await prisma.user.update({
                    where: { id: user.id },
                    data: {
                        ...(cleanNewEmail ? { email: cleanNewEmail } : {}),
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
        pendingAdminApproval: false,
        message: 'Credentials updated successfully via Email Verification.',
    });
});
// Staff Activation Endpoint (after first-time Temporary ID verification)
app.post('/api/auth/activate-staff', async (req, res) => {
    const { userId, newEmail, newPassword } = req.body || {};
    if (!userId)
        return res.status(400).json({ success: false, error: 'userId required' });
    const shared = (0, sharedStore_1.loadSharedState)();
    const idx = shared.allUsers.findIndex((u) => u.id === userId);
    if (idx === -1)
        return res.status(404).json({ success: false, error: 'Staff user not found' });
    const user = shared.allUsers[idx];
    const oldEmail = user.email;
    const cleanNewEmail = newEmail ? String(newEmail).trim().toLowerCase() : '';
    let pendingRequest = null;
    if (cleanNewEmail && cleanNewEmail !== String(oldEmail).toLowerCase()) {
        // Staff changing email during activation -> create pending Admin approval
        pendingRequest = {
            id: `ecr-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
            userId: user.id,
            userName: user.name,
            userRole: user.role,
            currentEmail: oldEmail,
            requestedEmail: cleanNewEmail,
            status: 'PENDING',
            requestedAt: new Date().toISOString(),
        };
        shared.emailChangeRequests = [pendingRequest, ...(shared.emailChangeRequests || [])];
    }
    if (newPassword)
        user.password = String(newPassword).trim();
    user.emailVerified = true;
    user.status = 'ACTIVE';
    shared.allUsers[idx] = user;
    const notif = (0, sharedStore_1.pushNotification)(shared, {
        title: pendingRequest ? 'Staff Activated & Email Change Pending' : 'Staff Email Verified & Activated',
        amharicTitle: pendingRequest ? 'ሰራተኛ ገብቷል፣ የኢሜይል ለውጥ ማረጋገጫ ይጠብቃል' : 'የሰራተኛ ኢሜይል ተረጋግጧል',
        message: pendingRequest
            ? `${user.name} activated their account and requested email change to ${cleanNewEmail}.`
            : `${user.name} (${user.email}) verified their email and activated their portal account.`,
        amharicMessage: pendingRequest
            ? `${user.name} መለያቸውን አግብረዋል፣ ኢሜይል ወደ ${cleanNewEmail} መቀየር ማረጋገጫ ይጠብቃል::`
            : `${user.name} (${user.email}) ኢሜይላቸውን አረጋግጠው መለያቸውን አግብረዋል::`,
        type: pendingRequest ? 'WARNING' : 'SUCCESS',
        category: 'EMAIL_SECURITY',
        targetRoles: ['SUPER_ADMIN'],
        relatedTab: 'staff',
    });
    (0, sharedStore_1.saveSharedState)(shared);
    broadcastRealtime('allUsers', notif);
    if (postgresConnected) {
        await prisma.user.update({
            where: { id: userId },
            data: {
                emailVerified: true,
                status: 'ACTIVE',
                ...(newPassword ? { passwordHash: String(newPassword).trim() } : {}),
            },
        }).catch(() => { });
    }
    return res.json({
        success: true,
        user: (0, sharedStore_1.sanitizeUserForClient)(user),
        pendingRequest,
    });
});
// Super Admin Email Change Approval Endpoints
app.get('/api/email-change-requests', (_req, res) => {
    const shared = (0, sharedStore_1.loadSharedState)();
    return res.json({ requests: shared.emailChangeRequests || [] });
});
app.post('/api/email-change-requests/:id/review', async (req, res) => {
    const { decision, adminNotes, reviewedBy } = req.body || {};
    const shared = (0, sharedStore_1.loadSharedState)();
    const idx = (shared.emailChangeRequests || []).findIndex(r => r.id === String(req.params.id));
    if (idx === -1)
        return res.status(404).json({ success: false, error: 'Email change request not found.' });
    const reqItem = shared.emailChangeRequests[idx];
    const approved = String(decision).toUpperCase() === 'APPROVE';
    reqItem.status = approved ? 'APPROVED' : 'REJECTED';
    reqItem.reviewedBy = reviewedBy || 'Super Admin';
    reqItem.reviewedAt = new Date().toISOString();
    reqItem.adminNotes = adminNotes || '';
    shared.emailChangeRequests[idx] = reqItem;
    if (approved) {
        const uIdx = shared.allUsers.findIndex((u) => u.id === reqItem.userId);
        if (uIdx >= 0) {
            // Update verification email while preserving original staff login username
            shared.allUsers[uIdx].verificationEmail = reqItem.requestedEmail;
            shared.allUsers[uIdx].emailVerified = true;
        }
        if (postgresConnected) {
            await prisma.user.update({
                where: { id: reqItem.userId },
                data: { verificationEmail: reqItem.requestedEmail, emailVerified: true },
            }).catch(() => { });
        }
    }
    const notif = (0, sharedStore_1.pushNotification)(shared, {
        title: approved ? 'Email Change Approved by Admin' : 'Email Change Request Rejected',
        amharicTitle: approved ? 'የኢሜይል ለውጥ በአስተዳዳሪ ጸድቋል' : 'የኢሜይል ለውጥ ጥያቄ ውድቅ ተደርጓል',
        message: approved
            ? `Your email has been updated to ${reqItem.requestedEmail}. Use it for future 6-digit OTP logins.`
            : `Your request to change email to ${reqItem.requestedEmail} was rejected.${adminNotes ? ' Note: ' + adminNotes : ''}`,
        amharicMessage: approved
            ? `ኢሜይልዎ ወደ ${reqItem.requestedEmail} ተቀይሯል:: ለቀጣይ መግቢያ ባለ 6 አሃዝ ኮድ በዚህ ኢሜይል ይመጣል::`
            : `ወደ ${reqItem.requestedEmail} የመቀየር ጥያቄዎ ውድቅ ተደርጓል::`,
        type: approved ? 'SUCCESS' : 'WARNING',
        category: 'EMAIL_SECURITY',
        targetRoles: [reqItem.userRole],
        targetUserIds: [reqItem.userId],
    });
    (0, sharedStore_1.pushAuditLog)(shared, {
        userName: reqItem.reviewedBy,
        userRole: 'SUPER_ADMIN',
        action: approved ? 'STAFF_EMAIL_CHANGE_APPROVED' : 'STAFF_EMAIL_CHANGE_REJECTED',
        details: `${reqItem.userName}: ${reqItem.currentEmail} -> ${reqItem.requestedEmail} (${reqItem.status})`,
    });
    (0, sharedStore_1.saveSharedState)(shared);
    broadcastRealtime('email_change_requests', notif);
    return res.json({ success: true, request: reqItem });
});
// ==========================================
// REAL-TIME NOTIFICATIONS ENDPOINTS
// ==========================================
app.get('/api/notifications', (_req, res) => {
    const shared = (0, sharedStore_1.loadSharedState)();
    return res.json({ notifications: shared.notifications || [], version: shared.version });
});
app.post('/api/notifications', (req, res) => {
    const shared = (0, sharedStore_1.loadSharedState)();
    const notif = (0, sharedStore_1.pushNotification)(shared, req.body);
    (0, sharedStore_1.saveSharedState)(shared);
    broadcastRealtime('notifications', notif);
    return res.json({ success: true, notification: notif });
});
app.patch('/api/notifications/:id/read', (req, res) => {
    const { userId } = req.body || {};
    const shared = (0, sharedStore_1.loadSharedState)();
    const item = (shared.notifications || []).find(n => n.id === String(req.params.id));
    if (item && userId && !item.readBy.includes(String(userId))) {
        item.readBy.push(String(userId));
        (0, sharedStore_1.saveSharedState)(shared);
        broadcastRealtime('notifications');
    }
    return res.json({ success: true });
});
app.post('/api/notifications/mark-all-read', (req, res) => {
    const { userId, role } = req.body || {};
    const shared = (0, sharedStore_1.loadSharedState)();
    if (userId) {
        for (const n of shared.notifications || []) {
            const roleMatch = !role || n.targetRoles.includes(role);
            const userMatch = !n.targetUserIds || n.targetUserIds.length === 0 || n.targetUserIds.includes(userId);
            if (roleMatch && userMatch && !n.readBy.includes(String(userId))) {
                n.readBy.push(String(userId));
            }
        }
        (0, sharedStore_1.saveSharedState)(shared);
        broadcastRealtime('notifications');
    }
    return res.json({ success: true });
});
app.post('/api/students', async (req, res) => {
    const data = req.body;
    const alignedStudentId = alignStudentIdWithBatch(data.studentId || 'PENDING-ID', data.batch);
    const record = {
        id: data.id || `rec-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        studentId: alignedStudentId,
        entranceId: data.entranceId || undefined,
        nationalIdFan: data.nationalIdFan || undefined,
        studentCategory: data.studentCategory || 'SENIOR',
        fullName: data.fullName,
        amharicName: data.amharicName || data.fullName,
        phone: data.phone || undefined,
        collegeName: data.collegeName,
        departmentName: data.departmentName,
        batch: data.batch,
        semester: data.semester || 'Semester 1',
        gender: data.gender === 'FEMALE' ? 'FEMALE' : 'MALE',
        status: data.status || 'VERIFIED',
        isRegistered: Boolean(data.isRegistered),
        uploadedAt: data.uploadedAt || new Date().toISOString().split('T')[0],
        notes: data.notes || undefined,
        avatar: data.avatar || undefined,
    };
    const shared = (0, sharedStore_1.loadSharedState)();
    shared.officialStudents = [record, ...shared.officialStudents.filter((s) => s.id !== record.id)];
    const notif = (0, sharedStore_1.pushNotification)(shared, {
        title: 'New Official Student Record Added',
        amharicTitle: 'አዲስ የተማሪ መረጃ ተጨምሯል',
        message: `${record.fullName} (${record.studentId}) added to official roster.`,
        amharicMessage: `${record.fullName} (${record.studentId}) ወደ ዋናው ዝርዝር ተጨምሯል::`,
        type: 'INFO',
        category: 'ROSTER',
        targetRoles: ['SUPER_ADMIN', 'ACCOMMODATION_OFFICER'],
        relatedTab: 'roster',
    });
    (0, sharedStore_1.saveSharedState)(shared);
    broadcastRealtime('officialStudents', notif);
    if (postgresConnected) {
        try {
            await prisma.officialStudentRecord.create({
                data: {
                    id: record.id,
                    studentId: record.studentId,
                    entranceId: record.entranceId || null,
                    nationalIdFan: record.nationalIdFan || null,
                    studentCategory: record.studentCategory,
                    fullName: record.fullName,
                    amharicName: record.amharicName,
                    phone: record.phone || null,
                    collegeName: record.collegeName,
                    departmentName: record.departmentName,
                    batch: record.batch,
                    semester: record.semester,
                    gender: record.gender === 'FEMALE' ? 'FEMALE' : 'MALE',
                    status: record.status,
                    isRegistered: record.isRegistered,
                    notes: record.notes || null,
                    avatar: record.avatar || null,
                },
            });
            void callPythonMl('/api/ml/retrain', {});
        }
        catch {
            // Shared store already saved
        }
    }
    return res.json({ success: true, student: record });
});
app.post('/api/students/bulk', async (req, res) => {
    const records = req.body?.records || [];
    const normalizedRows = records.map((r, i) => ({
        id: r.id || `rec-${Date.now()}-${i}`,
        studentId: alignStudentIdWithBatch(r.studentId || 'PENDING-ID', r.batch),
        entranceId: r.entranceId || undefined,
        nationalIdFan: r.nationalIdFan || undefined,
        studentCategory: r.studentCategory || 'SENIOR',
        fullName: r.fullName,
        amharicName: r.amharicName || r.fullName,
        phone: r.phone || undefined,
        collegeName: r.collegeName,
        departmentName: r.departmentName,
        batch: r.batch,
        semester: r.semester || 'Semester 1',
        gender: r.gender === 'FEMALE' ? 'FEMALE' : 'MALE',
        status: r.status || 'VERIFIED',
        isRegistered: Boolean(r.isRegistered),
        uploadedAt: r.uploadedAt || new Date().toISOString().split('T')[0],
        notes: r.notes || 'Bulk imported',
        avatar: r.avatar || undefined,
    }));
    const shared = (0, sharedStore_1.loadSharedState)();
    const existingKeys = new Set(shared.officialStudents.map((s) => s.studentId && s.studentId !== 'PENDING-ID' ? `ID:${s.studentId.toUpperCase()}` : `ENT:${(s.entranceId || s.id).toUpperCase()}`));
    const toInsert = normalizedRows.filter(r => {
        const k = r.studentId && r.studentId !== 'PENDING-ID' ? `ID:${r.studentId.toUpperCase()}` : `ENT:${(r.entranceId || r.id).toUpperCase()}`;
        if (existingKeys.has(k))
            return false;
        existingKeys.add(k);
        return true;
    });
    shared.officialStudents = [...toInsert, ...shared.officialStudents];
    const notif = (0, sharedStore_1.pushNotification)(shared, {
        title: 'Bulk Student Roster Uploaded',
        amharicTitle: 'የተማሪዎች ዝርዝር በፋይል ተጭኗል',
        message: `${toInsert.length} student record(s) imported and synced live across all devices.`,
        amharicMessage: `${toInsert.length} የተማሪ መረጃዎች ተጭነው በሁሉም መሣሪያዎች ተዘምነዋል::`,
        type: 'SUCCESS',
        category: 'ROSTER',
        targetRoles: ['SUPER_ADMIN', 'ACCOMMODATION_OFFICER', 'DORMITORY_MANAGER'],
        relatedTab: 'roster',
    });
    (0, sharedStore_1.saveSharedState)(shared);
    broadcastRealtime('officialStudents', notif);
    if (postgresConnected && toInsert.length > 0) {
        try {
            await prisma.officialStudentRecord.createMany({
                data: toInsert.map(r => ({
                    ...r,
                    entranceId: r.entranceId || null,
                    nationalIdFan: r.nationalIdFan || null,
                    phone: r.phone || null,
                    notes: r.notes || 'Bulk imported',
                    avatar: r.avatar || null,
                    gender: r.gender === 'FEMALE' ? 'FEMALE' : 'MALE',
                    status: r.status || 'VERIFIED',
                })),
                skipDuplicates: true,
            });
            void callPythonMl('/api/ml/retrain', {});
        }
        catch {
            // Shared store already saved
        }
    }
    return res.json({ success: true, inserted: toInsert.length });
});
app.post('/api/students/align-batch-ids', async (_req, res) => {
    const shared = (0, sharedStore_1.loadSharedState)();
    let updatedCount = 0;
    shared.officialStudents = shared.officialStudents.map((s) => {
        const aligned = alignStudentIdWithBatch(s.studentId, s.batch);
        if (aligned !== s.studentId) {
            updatedCount += 1;
            return { ...s, studentId: aligned };
        }
        return s;
    });
    shared.allUsers = shared.allUsers.map((u) => {
        if (u.role === 'STUDENT' && u.studentId && u.batch) {
            const aligned = alignStudentIdWithBatch(u.studentId, u.batch);
            if (aligned !== u.studentId) {
                updatedCount += 1;
                return { ...u, studentId: aligned };
            }
        }
        return u;
    });
    shared.rooms = shared.rooms.map((r) => ({
        ...r,
        beds: (r.beds || []).map((b) => {
            if (b.studentId && b.studentBatch) {
                const aligned = alignStudentIdWithBatch(b.studentId, b.studentBatch);
                if (aligned !== b.studentId) {
                    updatedCount += 1;
                    return { ...b, studentId: aligned };
                }
            }
            return b;
        }),
    }));
    (0, sharedStore_1.saveSharedState)(shared);
    broadcastRealtime('officialStudents');
    if (postgresConnected) {
        try {
            updatedCount += await normalizeExistingBatchStudentIds();
            void callPythonMl('/api/ml/retrain', {});
        }
        catch {
            // Shared store already aligned
        }
    }
    return res.json({
        success: true,
        updatedCount,
        message: `Batch-ID alignment completed (${updatedCount} record(s) updated across all devices).`,
    });
});
app.patch('/api/students/:id', async (req, res) => {
    const targetIdParam = String(req.params.id);
    const patchData = { ...req.body };
    const shared = (0, sharedStore_1.loadSharedState)();
    const sIdx = shared.officialStudents.findIndex((s) => s.id === targetIdParam);
    let updatedRecord = null;
    if (sIdx >= 0) {
        const cur = shared.officialStudents[sIdx];
        const targetBatch = patchData.batch ?? cur.batch;
        const rawStuId = patchData.studentId ?? cur.studentId;
        if (rawStuId)
            patchData.studentId = alignStudentIdWithBatch(rawStuId, targetBatch);
        updatedRecord = { ...cur, ...patchData };
        shared.officialStudents[sIdx] = updatedRecord;
        (0, sharedStore_1.saveSharedState)(shared);
        broadcastRealtime('officialStudents');
    }
    if (postgresConnected) {
        try {
            await prisma.officialStudentRecord.update({
                where: { id: targetIdParam },
                data: patchData,
            });
        }
        catch {
            // Shared store already updated
        }
    }
    return res.json({ success: true, student: updatedRecord || patchData });
});
app.delete('/api/students/:id', async (req, res) => {
    const targetIdParam = String(req.params.id);
    const shared = (0, sharedStore_1.loadSharedState)();
    shared.officialStudents = shared.officialStudents.filter((s) => s.id !== targetIdParam);
    (0, sharedStore_1.saveSharedState)(shared);
    broadcastRealtime('officialStudents');
    if (postgresConnected) {
        await prisma.officialStudentRecord.delete({ where: { id: targetIdParam } }).catch(() => { });
    }
    return res.json({ success: true });
});
app.post('/api/staff', async (req, res) => {
    const u = req.body;
    const userObj = {
        id: u.id || `user-staff-${Date.now()}`,
        name: u.name || u.fullName,
        amharicName: u.amharicName || u.name || u.fullName,
        email: String(u.email || '').trim().toLowerCase(),
        password: u.password || 'password123',
        role: u.role,
        studentId: u.studentId || `STAFF-${Date.now().toString().slice(-4)}`,
        phone: u.phone || undefined,
        avatar: u.avatar || undefined,
        status: u.status || 'ACTIVE',
        emailVerified: u.emailVerified !== undefined ? Boolean(u.emailVerified) : false,
        assignedDormId: u.assignedDormId || undefined,
        assignedDormName: u.assignedDormName || undefined,
        assignedArea: u.assignedArea || undefined,
    };
    const shared = (0, sharedStore_1.loadSharedState)();
    shared.allUsers = [...shared.allUsers.filter((x) => x.id !== userObj.id), userObj];
    const notif = (0, sharedStore_1.pushNotification)(shared, {
        title: 'New Staff Account Created',
        amharicTitle: 'አዲስ የሰራተኛ መለያ ተፈጥሯል',
        message: `${userObj.name} (${userObj.role}) added with email ${userObj.email}.`,
        amharicMessage: `${userObj.name} (${userObj.role}) በኢሜይል ${userObj.email} ተመዝግቧል::`,
        type: 'INFO',
        category: 'EMAIL_SECURITY',
        targetRoles: ['SUPER_ADMIN'],
        relatedTab: 'staff',
    });
    (0, sharedStore_1.saveSharedState)(shared);
    broadcastRealtime('allUsers', notif);
    if (postgresConnected) {
        await prisma.user.create({
            data: {
                id: userObj.id,
                email: userObj.email,
                passwordHash: userObj.password,
                role: userObj.role,
                fullName: userObj.name,
                amharicName: userObj.amharicName,
                phone: userObj.phone || null,
                avatarUrl: userObj.avatar || null,
                status: userObj.status,
                emailVerified: userObj.emailVerified,
                assignedDormName: userObj.assignedDormName || null,
                assignedArea: userObj.assignedArea || null,
            },
        }).catch(() => { });
    }
    return res.json({ success: true, user: (0, sharedStore_1.sanitizeUserForClient)(userObj) });
});
app.patch('/api/staff/:id', async (req, res) => {
    const targetIdParam = String(req.params.id);
    const u = req.body;
    const shared = (0, sharedStore_1.loadSharedState)();
    const idx = shared.allUsers.findIndex((x) => x.id === targetIdParam);
    let updatedObj = null;
    if (idx >= 0) {
        updatedObj = {
            ...shared.allUsers[idx],
            ...u,
            ...(u.email ? { email: String(u.email).trim().toLowerCase() } : {}),
        };
        shared.allUsers[idx] = updatedObj;
        (0, sharedStore_1.saveSharedState)(shared);
        broadcastRealtime('allUsers');
    }
    if (postgresConnected) {
        await prisma.user.update({
            where: { id: targetIdParam },
            data: {
                ...(u.name ? { fullName: u.name } : {}),
                ...(u.amharicName ? { amharicName: u.amharicName } : {}),
                ...(u.email ? { email: String(u.email).trim().toLowerCase() } : {}),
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
        }).catch(() => { });
    }
    return res.json({ success: true, user: updatedObj ? (0, sharedStore_1.sanitizeUserForClient)(updatedObj) : u });
});
app.delete('/api/staff/:id', async (req, res) => {
    const targetIdParam = String(req.params.id);
    const shared = (0, sharedStore_1.loadSharedState)();
    shared.allUsers = shared.allUsers.filter((x) => x.id !== targetIdParam);
    (0, sharedStore_1.saveSharedState)(shared);
    broadcastRealtime('allUsers');
    if (postgresConnected) {
        await prisma.user.delete({ where: { id: targetIdParam } }).catch(() => { });
    }
    return res.json({ success: true });
});
app.post('/api/users/register-student', async (req, res) => {
    const { officialRecordId, newStudentId, nationalIdFan, batch, semester, phone, avatar, user } = req.body;
    if (!isValidEthiopianMobilePhone(phone)) {
        return res.status(400).json({
            success: false,
            error: 'Phone number must strictly match +251 9* *** **** or 9******** (exact 9 digits starting with 9).',
        });
    }
    const alignedNewStudentId = alignStudentIdWithBatch(newStudentId, batch);
    const userObj = {
        ...user,
        id: user.id || `user-stu-${Date.now()}`,
        email: String(user.email || '').trim().toLowerCase(),
        password: user.password || 'password123',
        role: 'STUDENT',
        studentId: alignedNewStudentId,
        nationalIdFan: nationalIdFan || undefined,
        batch,
        semester,
        phone,
        avatar: avatar || user.avatar || undefined,
        status: 'ACTIVE',
        emailVerified: user.emailVerified !== undefined ? Boolean(user.emailVerified) : true,
    };
    const shared = (0, sharedStore_1.loadSharedState)();
    // Prevent duplicate registrations across devices
    if (shared.allUsers.some((u) => u.email && String(u.email).toLowerCase() === userObj.email)) {
        return res.status(409).json({ success: false, error: `Email ${userObj.email} is already registered.` });
    }
    if (alignedNewStudentId && alignedNewStudentId !== 'PENDING-ID' && shared.allUsers.some((u) => u.studentId && String(u.studentId).toUpperCase() === alignedNewStudentId)) {
        return res.status(409).json({ success: false, error: `Student ID ${alignedNewStudentId} is already registered.` });
    }
    shared.allUsers = [...shared.allUsers, userObj];
    if (officialRecordId) {
        shared.officialStudents = shared.officialStudents.map((s) => s.id === officialRecordId
            ? {
                ...s,
                studentId: alignedNewStudentId,
                nationalIdFan: nationalIdFan || s.nationalIdFan,
                batch,
                semester,
                phone,
                isRegistered: true,
                status: 'VERIFIED',
                avatar: avatar || s.avatar,
            }
            : s);
    }
    const notif = (0, sharedStore_1.pushNotification)(shared, {
        title: 'New Student Registered',
        amharicTitle: 'አዲስ ተማሪ ተመዝግቧል',
        message: `${userObj.name} (${alignedNewStudentId}) completed registration and email verification.`,
        amharicMessage: `${userObj.name} (${alignedNewStudentId}) ምዝገባውን እና የኢሜይል ማረጋገጫውን አጠናቋል::`,
        type: 'SUCCESS',
        category: 'REGISTRATION',
        targetRoles: ['SUPER_ADMIN', 'ACCOMMODATION_OFFICER'],
        relatedTab: 'roster',
    });
    (0, sharedStore_1.pushAuditLog)(shared, {
        userId: userObj.id,
        userName: userObj.name,
        userRole: 'STUDENT',
        action: 'STUDENT_REGISTERED',
        details: `Registered ${userObj.name} (${alignedNewStudentId}, ${userObj.email}) synced to server.`,
    });
    (0, sharedStore_1.saveSharedState)(shared);
    broadcastRealtime('allUsers', notif);
    if (postgresConnected) {
        try {
            await prisma.user.create({
                data: {
                    id: userObj.id,
                    email: userObj.email,
                    passwordHash: userObj.password,
                    role: 'STUDENT',
                    fullName: userObj.name,
                    amharicName: userObj.amharicName || userObj.name,
                    studentId: alignedNewStudentId,
                    entranceId: userObj.entranceId || null,
                    nationalIdFan: nationalIdFan || null,
                    studentCategory: userObj.studentCategory || 'SENIOR',
                    collegeId: userObj.collegeId || null,
                    departmentId: userObj.departmentId || null,
                    departmentName: userObj.departmentName || null,
                    batch,
                    semester,
                    phone: phone || null,
                    avatarUrl: avatar || null,
                    status: 'ACTIVE',
                    emailVerified: userObj.emailVerified,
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
                        userId: userObj.id,
                    },
                }).catch(() => { });
            }
            void callPythonMl('/api/ml/retrain', {});
        }
        catch {
            // Shared store already saved
        }
    }
    return res.json({ success: true, user: (0, sharedStore_1.sanitizeUserForClient)(userObj) });
});
app.post('/api/applications', async (req, res) => {
    const data = req.body;
    const appObj = {
        ...data,
        id: data.id || `app-${Date.now()}`,
        appliedDate: data.appliedDate || new Date().toISOString().split('T')[0],
        status: data.status || 'PENDING',
    };
    const shared = (0, sharedStore_1.loadSharedState)();
    shared.applications = [appObj, ...shared.applications.filter((a) => a.id !== appObj.id)];
    const notif = (0, sharedStore_1.pushNotification)(shared, {
        title: 'New Accommodation Application',
        amharicTitle: 'አዲስ የማደሪያ ማመልከቻ',
        message: `${appObj.studentName} (${appObj.studentIdNumber}) submitted a dormitory application.`,
        amharicMessage: `${appObj.studentName} (${appObj.studentIdNumber}) የማደሪያ ማመልከቻ አስገብቷል::`,
        type: 'INFO',
        category: 'ALLOCATION',
        targetRoles: ['ACCOMMODATION_OFFICER', 'SUPER_ADMIN'],
        relatedTab: 'applications',
    });
    (0, sharedStore_1.saveSharedState)(shared);
    broadcastRealtime('applications', notif);
    if (postgresConnected) {
        try {
            const mlRec = await callPythonMl('/api/ml/recommend-room', { student: data });
            const best = mlRec?.best || data.aiRecommendation;
            await prisma.accommodationApplication.create({
                data: {
                    id: appObj.id,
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
        }
        catch {
            // Shared store already saved
        }
    }
    return res.json({ success: true, application: appObj });
});
app.post('/api/applications/:id/allocate', async (req, res) => {
    const { dormName, roomNumber, bedNumber, studentIdNumber, studentName, department, batch } = req.body;
    const appId = String(req.params.id);
    const shared = (0, sharedStore_1.loadSharedState)();
    const aIdx = shared.applications.findIndex((a) => a.id === appId);
    if (aIdx >= 0) {
        shared.applications[aIdx] = {
            ...shared.applications[aIdx],
            status: 'ALLOCATED',
            allocatedDorm: dormName,
            allocatedRoom: roomNumber,
            allocatedBed: bedNumber,
        };
    }
    shared.rooms = shared.rooms.map((r) => {
        if (r.roomNumber !== roomNumber)
            return r;
        const updatedBeds = (r.beds || []).map((b) => b.bedNumber === bedNumber
            ? {
                ...b,
                status: 'OCCUPIED',
                studentId: studentIdNumber,
                studentName,
                studentDepartment: department,
                studentBatch: batch,
                assignedDate: new Date().toISOString().split('T')[0],
            }
            : b);
        const occupiedCount = updatedBeds.filter((b) => b.status === 'OCCUPIED').length;
        return { ...r, beds: updatedBeds, occupiedCount, status: occupiedCount >= r.capacity ? 'FULL' : 'AVAILABLE' };
    });
    const targetStu = shared.allUsers.find((u) => u.studentId === studentIdNumber);
    const notif = (0, sharedStore_1.pushNotification)(shared, {
        title: 'Dormitory Bed Allocated',
        amharicTitle: 'የማደሪያ ክፍልና አልጋ ተመድቧል',
        message: `${studentName} assigned to ${dormName}, Room ${roomNumber} (${bedNumber}).`,
        amharicMessage: `${studentName} በ${dormName}፣ ክፍል ${roomNumber} (${bedNumber}) ተመድቧል::`,
        type: 'SUCCESS',
        category: 'ALLOCATION',
        targetRoles: ['STUDENT', 'DORMITORY_MANAGER', 'SUPER_ADMIN'],
        targetUserIds: targetStu ? [targetStu.id] : undefined,
        relatedTab: 'profile_dorm',
    });
    (0, sharedStore_1.saveSharedState)(shared);
    broadcastRealtime('applications', notif);
    if (postgresConnected) {
        try {
            const updatedApp = await prisma.accommodationApplication.update({
                where: { id: appId },
                data: { status: 'ALLOCATED', allocatedDorm: dormName, allocatedRoom: roomNumber, allocatedBed: bedNumber },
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
                    await prisma.room.update({ where: { id: room.id }, data: { occupiedCount: newOccupied, status: newOccupied >= room.capacity ? 'FULL' : 'AVAILABLE' } });
                    await prisma.dormitory.update({ where: { id: room.dormitoryId }, data: { occupiedBeds: { increment: 1 } } });
                }
            }
            void callPythonMl('/api/ml/retrain', {});
        }
        catch {
            // Shared store already updated
        }
    }
    return res.json({ success: true });
});
app.post('/api/properties', async (req, res) => {
    const p = req.body;
    const propObj = {
        ...p,
        id: p.id || `prop-${Date.now()}`,
        purchaseDate: p.purchaseDate || new Date().toISOString().split('T')[0],
    };
    const shared = (0, sharedStore_1.loadSharedState)();
    shared.properties = [propObj, ...shared.properties.filter((x) => x.id !== propObj.id)];
    const notif = (0, sharedStore_1.pushNotification)(shared, {
        title: 'New Property Registered',
        amharicTitle: 'አዲስ ንብረት ተመዝግቧል',
        message: `${propObj.name} (${propObj.propertyCode}) added to ${propObj.buildingName}.`,
        amharicMessage: `${propObj.name} (${propObj.propertyCode}) በ${propObj.buildingName} ተመዝግቧል::`,
        type: 'INFO',
        category: 'PROPERTY',
        targetRoles: ['PROPERTY_MANAGER', 'SUPER_ADMIN'],
        relatedTab: 'inventory',
    });
    (0, sharedStore_1.saveSharedState)(shared);
    broadcastRealtime('properties', notif);
    if (postgresConnected) {
        await prisma.property.create({
            data: {
                id: propObj.id,
                propertyCode: propObj.propertyCode,
                name: propObj.name,
                category: propObj.category,
                buildingType: propObj.buildingType,
                buildingName: propObj.buildingName,
                roomNumber: propObj.roomNumber,
                purchaseDate: propObj.purchaseDate ? new Date(propObj.purchaseDate) : new Date(),
                condition: propObj.condition || 'GOOD',
                serialNumber: propObj.serialNumber || null,
                assignedTo: propObj.assignedTo || null,
                remarks: propObj.remarks || null,
                imageUrl: propObj.imageUrl || (Array.isArray(propObj.images) ? propObj.images[0] : null),
                imagesJson: Array.isArray(propObj.images) ? JSON.stringify(propObj.images) : null,
            },
        }).catch(() => { });
    }
    return res.json({ success: true, property: propObj });
});
app.patch('/api/properties/:id', async (req, res) => {
    const id = String(req.params.id);
    const shared = (0, sharedStore_1.loadSharedState)();
    const idx = shared.properties.findIndex((x) => x.id === id);
    if (idx >= 0) {
        shared.properties[idx] = { ...shared.properties[idx], ...req.body };
        (0, sharedStore_1.saveSharedState)(shared);
        broadcastRealtime('properties');
    }
    if (postgresConnected) {
        await prisma.property.update({ where: { id }, data: req.body }).catch(() => { });
    }
    return res.json({ success: true });
});
app.post('/api/properties/:id/transfer', async (req, res) => {
    const id = String(req.params.id);
    const { buildingName, roomNumber } = req.body;
    const shared = (0, sharedStore_1.loadSharedState)();
    const idx = shared.properties.findIndex((x) => x.id === id);
    if (idx >= 0) {
        shared.properties[idx] = { ...shared.properties[idx], buildingName, roomNumber };
        const notif = (0, sharedStore_1.pushNotification)(shared, {
            title: 'Property Transferred',
            amharicTitle: 'ንብረት ተዛውሯል',
            message: `${shared.properties[idx].name} transferred to ${buildingName} (${roomNumber}).`,
            amharicMessage: `${shared.properties[idx].name} ወደ ${buildingName} (${roomNumber}) ተዛውሯል::`,
            type: 'INFO',
            category: 'PROPERTY',
            targetRoles: ['PROPERTY_MANAGER', 'DORMITORY_MANAGER', 'SUPER_ADMIN'],
        });
        (0, sharedStore_1.saveSharedState)(shared);
        broadcastRealtime('properties', notif);
    }
    if (postgresConnected) {
        await prisma.property.update({ where: { id }, data: { buildingName, roomNumber } }).catch(() => { });
    }
    return res.json({ success: true });
});
// Maintenance Complaints — Dispatches to Dormitory Staff, Maintenance Staff & Super Admin in REAL TIME!
app.post('/api/complaints', async (req, res) => {
    const c = req.body;
    let predictedPriority = c.priority;
    if (!predictedPriority) {
        const mlCls = await callPythonMl('/api/ml/classify-complaint', {
            description: c.description || '',
            category: c.category || '',
        });
        predictedPriority = mlCls?.predictedPriority || 'MEDIUM';
    }
    const shared = (0, sharedStore_1.loadSharedState)();
    const complaintObj = {
        ...c,
        id: c.id || `maint-${Date.now()}`,
        ticketNumber: c.ticketNumber || `WCU-MNT-${new Date().getFullYear()}-${String(shared.complaints.length + 1).padStart(3, '0')}`,
        priority: predictedPriority,
        status: c.status || 'SUBMITTED',
        createdAt: c.createdAt || new Date().toLocaleString(),
        dormStaffNotified: true,
        studentVerificationStatus: 'PENDING',
        adminVerificationStatus: 'PENDING_AUDIT',
    };
    shared.complaints = [complaintObj, ...shared.complaints.filter((x) => x.id !== complaintObj.id)];
    const isUrgent = complaintObj.priority === 'URGENT' || complaintObj.priority === 'HIGH';
    const notif = (0, sharedStore_1.pushNotification)(shared, {
        title: isUrgent ? `Urgent Maintenance: ${complaintObj.roomNumber}` : `New Maintenance Request: ${complaintObj.roomNumber}`,
        amharicTitle: isUrgent ? `አስቸኳይ የጥገና ጥያቄ: ${complaintObj.roomNumber}` : `አዲስ የጥገና ጥያቄ: ${complaintObj.roomNumber}`,
        message: `${complaintObj.studentName} (${complaintObj.dormitoryName} • ${complaintObj.roomNumber}) reported ${complaintObj.category}: ${complaintObj.description}`,
        amharicMessage: `${complaintObj.studentName} (${complaintObj.dormitoryName} • ${complaintObj.roomNumber}) የጥገና ጥያቄ አቅርቧል::`,
        type: isUrgent ? 'URGENT' : 'WARNING',
        category: 'MAINTENANCE',
        // Sent simultaneously to Dormitory Staff, Maintenance Staff, AND Super Admin!
        targetRoles: ['DORMITORY_MANAGER', 'MAINTENANCE_STAFF', 'SUPER_ADMIN'],
        relatedId: complaintObj.id,
        relatedTab: 'maintenance_audit',
    });
    (0, sharedStore_1.pushAuditLog)(shared, {
        userName: complaintObj.studentName,
        userRole: 'STUDENT',
        action: 'MAINTENANCE_SUBMITTED',
        details: `${complaintObj.ticketNumber} (${complaintObj.dormitoryName} ${complaintObj.roomNumber}) dispatched to Dormitory Staff, Maintenance Staff & Super Admin.`,
    });
    (0, sharedStore_1.saveSharedState)(shared);
    broadcastRealtime('complaints', notif);
    if (postgresConnected) {
        await prisma.maintenanceComplaint.create({
            data: {
                id: complaintObj.id,
                ticketNumber: complaintObj.ticketNumber,
                studentIdNumber: complaintObj.studentId || null,
                studentName: complaintObj.studentName || null,
                studentPhone: complaintObj.studentPhone || null,
                dormitoryName: complaintObj.dormitoryName,
                roomNumber: complaintObj.roomNumber,
                category: complaintObj.category || 'OTHER',
                description: complaintObj.description,
                priority: complaintObj.priority,
                status: complaintObj.status,
                imageUrl: complaintObj.imageUrl || null,
            },
        }).catch(() => { });
        void callPythonMl('/api/ml/retrain', {});
    }
    return res.json({ success: true, complaint: complaintObj });
});
app.patch('/api/complaints/:id', async (req, res) => {
    const id = String(req.params.id);
    const patch = req.body || {};
    const shared = (0, sharedStore_1.loadSharedState)();
    const idx = shared.complaints.findIndex((x) => x.id === id);
    let updatedObj = null;
    let notif;
    if (idx >= 0) {
        const prev = shared.complaints[idx];
        updatedObj = {
            ...prev,
            ...patch,
            ...(patch.status === 'COMPLETED' && !prev.completedAt ? { completedAt: new Date().toLocaleString() } : {}),
        };
        shared.complaints[idx] = updatedObj;
        const studentUser = shared.allUsers.find((u) => u.studentId === prev.studentId || u.name === prev.studentName);
        if (patch.studentVerificationStatus === 'VERIFIED') {
            updatedObj.studentVerifiedAt = new Date().toLocaleString();
            updatedObj.status = 'VERIFIED';
            notif = (0, sharedStore_1.pushNotification)(shared, {
                title: `Student Verified Fix: ${prev.ticketNumber}`,
                amharicTitle: `ተማሪ ጥገናውን አረጋግጧል: ${prev.ticketNumber}`,
                message: `${prev.studentName} confirmed maintenance work in ${prev.roomNumber} is completed satisfactorily.`,
                amharicMessage: `${prev.studentName} በ${prev.roomNumber} የተደረገውን ጥገና አረጋግጧል::`,
                type: 'SUCCESS',
                category: 'MAINTENANCE',
                targetRoles: ['SUPER_ADMIN', 'DORMITORY_MANAGER', 'MAINTENANCE_STAFF'],
                relatedId: id,
                relatedTab: 'maintenance_audit',
            });
        }
        else if (patch.studentVerificationStatus === 'REOPENED') {
            updatedObj.studentVerifiedAt = new Date().toLocaleString();
            updatedObj.status = 'IN_PROGRESS';
            notif = (0, sharedStore_1.pushNotification)(shared, {
                title: `Maintenance Reopened by Student: ${prev.ticketNumber}`,
                amharicTitle: `የጥገና ጥያቄ በተማሪ ተመልሷል: ${prev.ticketNumber}`,
                message: `${prev.studentName} reported the issue in ${prev.roomNumber} is NOT fixed yet${patch.studentVerificationNote ? ': ' + patch.studentVerificationNote : '.'}`,
                amharicMessage: `${prev.studentName} በ${prev.roomNumber} ያለው ችግር አልተፈታም ብሏል::`,
                type: 'URGENT',
                category: 'MAINTENANCE',
                targetRoles: ['SUPER_ADMIN', 'DORMITORY_MANAGER', 'MAINTENANCE_STAFF'],
                relatedId: id,
                relatedTab: 'maintenance_audit',
            });
        }
        else if (patch.dormStaffAcknowledged && !prev.dormStaffAcknowledged) {
            updatedObj.dormStaffAcknowledgedAt = new Date().toLocaleString();
            notif = (0, sharedStore_1.pushNotification)(shared, {
                title: `Dorm Staff Acknowledged: ${prev.ticketNumber}`,
                amharicTitle: `የዶርም ኃላፊ አይቶታል: ${prev.ticketNumber}`,
                message: `${patch.dormStaffName || 'Dormitory Staff'} acknowledged ${prev.roomNumber} request${patch.dormStaffNote ? ': ' + patch.dormStaffNote : '.'}`,
                amharicMessage: `የዶርም ኃላፊ የ${prev.roomNumber} ጥያቄን ተመልክቶ አረጋግጧል::`,
                type: 'INFO',
                category: 'MAINTENANCE',
                targetRoles: ['MAINTENANCE_STAFF', 'SUPER_ADMIN', 'STUDENT'],
                targetUserIds: studentUser ? [studentUser.id] : undefined,
                relatedId: id,
                relatedTab: 'maintenance_audit',
            });
        }
        else if (patch.status && patch.status !== prev.status) {
            const completed = patch.status === 'COMPLETED';
            notif = (0, sharedStore_1.pushNotification)(shared, {
                title: completed ? `Repair Completed — Verify Now: ${prev.ticketNumber}` : `Maintenance Update: ${prev.ticketNumber}`,
                amharicTitle: completed ? `ጥገና ተጠናቋል — ያረጋግጡ: ${prev.ticketNumber}` : `የጥገና ዝመና: ${prev.ticketNumber}`,
                message: completed
                    ? `Maintenance Staff marked ${prev.roomNumber} as COMPLETED. Student verification requested.${patch.repairNotes ? ' Note: ' + patch.repairNotes : ''}`
                    : `Ticket ${prev.ticketNumber} (${prev.roomNumber}) moved to ${patch.status}.`,
                amharicMessage: completed
                    ? `የ${prev.roomNumber} ጥገና ተጠናቋል:: እባክዎ ተማሪው ያረጋግጡ::`
                    : `የጥገና ቲኬት ${prev.ticketNumber} ሁኔታ ወደ ${patch.status} ተቀይሯል::`,
                type: completed ? 'SUCCESS' : 'INFO',
                category: 'MAINTENANCE',
                targetRoles: ['SUPER_ADMIN', 'DORMITORY_MANAGER', 'STUDENT'],
                targetUserIds: studentUser ? [studentUser.id] : undefined,
                relatedId: id,
                relatedTab: 'complaints',
            });
        }
        else if (patch.adminVerificationStatus && patch.adminVerificationStatus !== prev.adminVerificationStatus) {
            notif = (0, sharedStore_1.pushNotification)(shared, {
                title: `Admin Audit: ${prev.ticketNumber} (${patch.adminVerificationStatus})`,
                amharicTitle: `የአስተዳዳሪ ኦዲት: ${prev.ticketNumber}`,
                message: `Super Admin marked ${prev.ticketNumber} as ${patch.adminVerificationStatus}.`,
                amharicMessage: `ዋና አስተዳዳሪ ${prev.ticketNumber}ን ኦዲት አድርጓል::`,
                type: patch.adminVerificationStatus === 'DISCREPANCY_FLAGGED' ? 'URGENT' : 'SUCCESS',
                category: 'MAINTENANCE',
                targetRoles: ['MAINTENANCE_STAFF', 'DORMITORY_MANAGER', 'STUDENT'],
                targetUserIds: studentUser ? [studentUser.id] : undefined,
                relatedId: id,
            });
        }
        (0, sharedStore_1.saveSharedState)(shared);
        broadcastRealtime('complaints', notif);
    }
    if (postgresConnected) {
        await prisma.maintenanceComplaint.update({
            where: { id },
            data: {
                ...(patch.status ? { status: patch.status } : {}),
                ...(patch.repairNotes !== undefined ? { repairNotes: patch.repairNotes } : {}),
                ...(patch.repairProofUrl !== undefined ? { repairProofUrl: patch.repairProofUrl } : {}),
                ...(patch.adminVerificationStatus !== undefined ? { adminVerificationStatus: patch.adminVerificationStatus } : {}),
                ...(patch.adminAuditNotes !== undefined ? { adminAuditNotes: patch.adminAuditNotes } : {}),
            },
        }).catch(() => { });
    }
    return res.json({ success: true, complaint: updatedObj });
});
// Shared cross-device sync endpoints for colleges, departments, dorms, rooms & audit logs
app.post('/api/sync/collection', (req, res) => {
    const { collection, items } = req.body || {};
    const allowed = ['colleges', 'departments', 'dormitories', 'rooms', 'applications', 'properties', 'officialStudents', 'complaints', 'auditLogs'];
    if (!allowed.includes(String(collection)) || !Array.isArray(items)) {
        return res.status(400).json({ success: false, error: 'Invalid collection or items array' });
    }
    const shared = (0, sharedStore_1.loadSharedState)();
    shared[collection] = items;
    (0, sharedStore_1.saveSharedState)(shared);
    broadcastRealtime(String(collection));
    return res.json({ success: true, version: shared.version });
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
    (0, sharedStore_1.loadSharedState)();
    app.listen(Number(PORT), '0.0.0.0', () => {
        console.log(`[WACHEMO-BACKEND] Server listening on 0.0.0.0:${PORT} (LAN accessible)`);
        console.log(`[WACHEMO-BACKEND] Shared Store: backend/data/shared_state.json`);
        console.log(`[WACHEMO-BACKEND] Python ML Proxy Target: ${ML_SERVICE_URL}`);
    });
});
