import React, { useState, useRef, useEffect } from 'react';
import jsQR from 'jsqr';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Room, Bed } from '../../types';
import { DashboardLayout, TaskListItem } from '../../components/layout/DashboardLayout';
import {
  getBilingual,
  getStudentName,
  getCollegeName,
  getDeptName,
  getDormName,
  formatStatus,
  formatCategory
} from '../../utils/translationUtils';
import {
  Building2,
  Layers,
  BedDouble,
  UserCheck,
  UserMinus,
  Search,
  AlertTriangle,
  CheckCircle,
  Info,
  Calendar,
  ShieldAlert,
  Camera,
  X,
  QrCode,
  ScanLine,
  User,
  Eye,
  CheckCircle2,
  SwitchCamera,
  Upload,
  Video,
  VideoOff,
  Sparkles
} from 'lucide-react';

export const DormitoryDashboard: React.FC = () => {
  const { dormitories, rooms, officialStudents, departments, complaints, submitComplaint, acknowledgeComplaintAsDorm, allUsers } = useAuth();
  const { language, t } = useLanguage();

  // Selected Dormitory
  const [selectedDormId, setSelectedDormId] = useState(dormitories[0]?.id || 'dorm-1');
  const [selectedFloor, setSelectedFloor] = useState<number>(1);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);

  // Check-In / Check-Out Station
  const [searchStudentId, setSearchStudentId] = useState('');
  const [checkInLog, setCheckInLog] = useState<Array<{ id: string; student: string; action: 'CHECK_IN' | 'CHECK_OUT'; time: string; photo?: string }>>([
    { id: '1', student: 'Abebe Kebede (WCU/2024/0001)', action: 'CHECK_IN', time: 'Today 08:30 AM', photo: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150' },
    { id: '2', student: 'Samuel Alemu (WCU/2024/0020)', action: 'CHECK_IN', time: 'Today 09:15 AM' }
  ]);
  const [checkActionMsg, setCheckActionMsg] = useState('');

  // QR Scanner Modal State
  const [showQrScannerModal, setShowQrScannerModal] = useState(false);
  const [scanMode, setScanMode] = useState<'camera' | 'manual'>('camera');
  const [qrScanInput, setQrScanInput] = useState('');
  const [scannedStudent, setScannedStudent] = useState<{
    studentId: string;
    fullName: string;
    dormitory: string;
    room: string;
    bed: string;
    academicYear: string;
    verified: boolean;
    photo?: string;
  } | null>(null);
  const [qrScanError, setQrScanError] = useState('');

  // Live Camera Scanner State
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraFacingMode, setCameraFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraPermissionError, setCameraPermissionError] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const qrImageFileInputRef = useRef<HTMLInputElement>(null);

  // Manual lookup student preview
  const [manualLookupResult, setManualLookupResult] = useState<{
    name: string;
    id: string;
    dorm: string;
    room: string;
    photo?: string;
  } | null>(null);

  // Facility damage report modal
  const [damageRoom, setDamageRoom] = useState('B45-103');
  const [damageDesc, setDamageDesc] = useState('');
  const [damageSuccess, setDamageSuccess] = useState('');
  const [damagePhotoPreview, setDamagePhotoPreview] = useState('');
  const damagePhotoInputRef = useRef<HTMLInputElement>(null);

  const handleDamagePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setDamagePhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const currentDorm = dormitories.find(d => d.id === selectedDormId) || dormitories[0];
  const dormRooms = rooms.filter(r => r.dormitoryId === selectedDormId || r.dormitoryName.includes(currentDorm?.blockNumber || ''));
  const floorRooms = dormRooms.filter(r => r.floorNumber === selectedFloor);

  // Lookup student by ID across officialStudents and allUsers
  const lookupStudent = (studentId: string) => {
    const cleanId = studentId.trim().toUpperCase();
    const official = officialStudents.find(s => s.studentId.trim().toUpperCase() === cleanId);
    if (official) {
      const user = allUsers?.find((u: any) => u.studentId?.trim().toUpperCase() === cleanId);
      return {
        name: official.fullName,
        id: official.studentId,
        dorm: (user as any)?.assignedDormName || 'Block 45 - Tewodros Hall (Men)',
        room: 'B45-101',
        photo: user?.avatar || official.avatar || undefined
      };
    }
    const user = allUsers?.find((u: any) => u.studentId?.trim().toUpperCase() === cleanId);
    if (user) {
      return {
        name: user.name,
        id: user.studentId || cleanId,
        dorm: user.assignedDormName || 'Block 45 - Tewodros Hall (Men)',
        room: 'B45-101',
        photo: user.avatar || undefined
      };
    }
    return null;
  };

  // Sound feedback on successful QR decode
  const playScanBeep = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        gain.gain.setValueAtTime(0.2, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.18);
      }
    } catch { }
  };

  // Stop camera tracks and cancel scan loop
  const stopCamera = () => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => {
        try { track.stop(); } catch { }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  };

  // Start device camera
  const startCamera = async () => {
    setCameraPermissionError('');
    stopCamera();
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera API not supported');
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: cameraFacingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.setAttribute('playsinline', 'true');
        await videoRef.current.play();
        setCameraActive(true);
        startScanningLoop();
      }
    } catch (err) {
      console.warn('Camera stream error:', err);
      setCameraActive(false);
      setCameraPermissionError(
        language === 'am'
          ? 'ካሜራ ማግኘት አልተቻለም (ፈቃድ ተከልክሏል ወይም ካሜራ አልተገኘም):: እባክዎ ፎቶ ይጫኑ ወይም በቁልፍ ይለጥፉ::'
          : 'Could not access device camera. Please grant camera permission, upload a QR code image, or paste code.'
      );
    }
  };

  // Continuous frame scanner
  const startScanningLoop = () => {
    const scanFrame = () => {
      if (
        videoRef.current &&
        videoRef.current.readyState === videoRef.current.HAVE_ENOUGH_DATA &&
        canvasRef.current
      ) {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: 'dontInvert'
          });
          if (code && code.data) {
            handleDecodedQr(code.data);
            return;
          }
        }
      }
      animFrameRef.current = requestAnimationFrame(scanFrame);
    };
    animFrameRef.current = requestAnimationFrame(scanFrame);
  };

  // Handle decoded QR payload (from camera, file, or paste)
  const handleDecodedQr = (dataStr: string) => {
    setQrScanError('');
    playScanBeep();
    stopCamera();

    try {
      let sId = '';
      let parsed: any = null;

      if (dataStr.trim().startsWith('{')) {
        parsed = JSON.parse(dataStr.trim());
        sId = parsed.studentId || '';
      } else {
        sId = dataStr.trim();
      }

      if (!sId) {
        setQrScanError(language === 'am' ? 'በQR ኮድ ውስጥ የተማሪ መታወቂያ አልተገኘም::' : 'No student ID found in QR code data.');
        return;
      }

      const verified = lookupStudent(sId);
      if (!verified) {
        setQrScanError(
          language === 'am'
            ? `ተማሪ ${sId} በይፋዊ ምዝገባ ስርዓት ውስጥ አልተገኘም:: መግቢያ ተከልክሏል::`
            : `Student ${sId} not found in official roster. Access DENIED.`
        );
        return;
      }

      setScannedStudent({
        studentId: verified.id,
        fullName: verified.name,
        dormitory: parsed?.dormitory || verified.dorm,
        room: parsed?.room || verified.room,
        bed: parsed?.bed || 'Bed 1 (Lower)',
        academicYear: parsed?.academicYear || '2026/27 (2019 E.C.)',
        verified: true,
        photo: verified.photo
      });
    } catch {
      setQrScanError(language === 'am' ? 'ትክክለኛ የQR ኮድ መረጃ ማንበብ አልተሳካም::' : 'Failed to parse QR code content.');
    }
  };

  // Scan QR code from uploaded image file
  const handleQrImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const imgData = ctx.getImageData(0, 0, img.width, img.height);
          const code = jsQR(imgData.data, imgData.width, imgData.height);
          if (code && code.data) {
            handleDecodedQr(code.data);
          } else {
            setQrScanError(language === 'am' ? 'በተጫነው ፎቶ ላይ የQR ኮድ አልተገኘም::' : 'No valid QR code detected in the uploaded image.');
          }
        }
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Close QR scanner modal and clean up
  const handleCloseQrModal = () => {
    stopCamera();
    setShowQrScannerModal(false);
    setScannedStudent(null);
    setQrScanError('');
    setQrScanInput('');
  };

  // Manage camera lifecycle
  useEffect(() => {
    if (showQrScannerModal && scanMode === 'camera' && !scannedStudent) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [showQrScannerModal, scanMode, cameraFacingMode, scannedStudent]);

  // Handle manual student ID input change with live lookup
  const handleSearchIdChange = (val: string) => {
    setSearchStudentId(val);
    if (val.trim().length >= 8) {
      const result = lookupStudent(val.trim());
      setManualLookupResult(result);
    } else {
      setManualLookupResult(null);
    }
  };

  // Handle Check In
  const handleCheckIn = () => {
    if (!searchStudentId.trim()) return;
    const found = lookupStudent(searchStudentId.trim());
    const displayName = found ? `${found.name} (${found.id})` : searchStudentId;
    const item = {
      id: String(Date.now()),
      student: displayName,
      action: 'CHECK_IN' as const,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      photo: found?.photo
    };
    setCheckInLog(prev => [item, ...prev]);
    setCheckActionMsg(
      language === 'am'
        ? `የተማሪ መግቢያ ተመዝግቧል፡ ${displayName}`
        : `Checked in student: ${displayName}`
    );
    setSearchStudentId('');
    setManualLookupResult(null);
  };

  // Handle Check Out
  const handleCheckOut = () => {
    if (!searchStudentId.trim()) return;
    const found = lookupStudent(searchStudentId.trim());
    const displayName = found ? `${found.name} (${found.id})` : searchStudentId;
    const item = {
      id: String(Date.now()),
      student: displayName,
      action: 'CHECK_OUT' as const,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      photo: found?.photo
    };
    setCheckInLog(prev => [item, ...prev]);
    setCheckActionMsg(
      language === 'am'
        ? `የተማሪ መውጫ ተመዝግቧል፡ ${displayName}`
        : `Checked out student: ${displayName}`
    );
    setSearchStudentId('');
    setManualLookupResult(null);
  };

  // Confirm QR Check-In
  const handleQrCheckIn = () => {
    if (!scannedStudent) return;
    const displayName = `${scannedStudent.fullName} (${scannedStudent.studentId})`;
    const item = {
      id: String(Date.now()),
      student: displayName,
      action: 'CHECK_IN' as const,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      photo: scannedStudent.photo
    };
    setCheckInLog(prev => [item, ...prev]);
    setCheckActionMsg(
      language === 'am'
        ? `✔ የQR ካሜራ መግቢያ ተመዝግቧል፡ ${displayName}`
        : `✔ QR Camera Check-In verified: ${displayName}`
    );
    handleCloseQrModal();
  };

  // Handle Damage Report
  const handleDamageSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!damageDesc.trim()) return;

    submitComplaint({
      studentId: 'PROCTOR-01',
      studentName: 'Proctor Tariku (Dorm Manager)',
      studentPhone: '+251 912 345678',
      dormitoryName: currentDorm?.name || 'Block 45',
      roomNumber: damageRoom,
      category: 'DOORS_WINDOWS',
      description: damageDesc,
      priority: 'HIGH',
      imageUrl: damagePhotoPreview || undefined
    });

    setDamageSuccess(
      language === 'am'
        ? 'የብልሽት መረጃው ለዩኒቨርሲቲው ጥገና ቡድን በተሳካ ሁኔታ ተልኳል::'
        : 'Damage issue logged to university maintenance work order queue.'
    );
    setDamageDesc('');
    setDamagePhotoPreview('');
    setTimeout(() => setDamageSuccess(''), 3500);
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

  const dormTaskLists: TaskListItem[] = [
    {
      id: 'matrix',
      label: 'Room & Bed Matrix',
      amharicLabel: 'የክፍሎችና አልጋዎች ማትሪክስ',
      icon: Building2,
      badge: `${currentDorm?.totalRooms || 48} Rooms`,
      hasChevron: true
    },
    {
      id: 'checkin',
      label: 'Check-In Station',
      amharicLabel: 'የተማሪዎች መግቢያ ጣቢያ',
      icon: UserCheck,
      hasChevron: true
    },
    {
      id: 'damage',
      label: 'Damage Reports',
      amharicLabel: 'የህንፃ ብልሽት ሪፖርት',
      icon: AlertTriangle,
      badge: 'Report',
      badgeColor: 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
    }
  ];

  const [activeTab, setActiveTab] = useState<'matrix' | 'checkin' | 'damage'>('matrix');

  return (
    <DashboardLayout
      activeTab={activeTab}
      onTabChange={(tab) => setActiveTab(tab as any)}
      taskLists={dormTaskLists}
      bannerImage="/assets/images/dormitory_blocks.jpg"
    >
      <div className="space-y-6 animate-in fade-in">
        {/* Dorm Header */}
        <div className="rounded-3xl overflow-hidden border-2 border-sky-300/90 dark:border-sky-500/40 bg-gradient-to-r from-sky-50 via-white to-sky-100/80 dark:from-[#071129] dark:via-[#0D1E42] dark:to-[#071636] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-md relative">
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-sky-400 via-sky-500 to-blue-500" />
          <div className="flex items-center space-x-4">
            <div className="p-3.5 bg-gradient-to-br from-sky-500 to-blue-600 rounded-2xl text-white shadow-lg shadow-sky-500/25">
              <Building2 className="w-8 h-8" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                  {getDormName(language, currentDorm?.name || '', dormitories)}
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300 border border-sky-300 dark:border-sky-500/40">
                  {currentDorm?.blockNumber}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 font-medium">
                {language === 'am' ? 'የተመደበው ፕሮክተር፡' : 'Proctor Assigned:'}{' '}
                <span className="font-bold text-slate-900 dark:text-white">
                  {language === 'am' ? 'ፕሮክተር ታሪኩ መንግስቱ' : currentDorm?.managerName}
                </span>{' '}
                • {language === 'am' ? 'ፎቆች፡' : 'Floors:'} {currentDorm?.totalFloors} •{' '}
                {language === 'am' ? 'ጠቅላላ አልጋዎች፡' : 'Capacity:'} {currentDorm?.totalBeds} {language === 'am' ? 'አልጋዎች' : 'Beds'}
              </p>
            </div>
          </div>

          {/* Dorm Selector */}
          <div className="flex flex-wrap items-center gap-2">
            {dormitories.map(d => (
              <button
                key={d.id}
                onClick={() => {
                  setSelectedDormId(d.id);
                  setSelectedFloor(1);
                  setSelectedRoom(null);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${selectedDormId === d.id
                  ? 'bg-gradient-to-r from-sky-500 to-blue-600 border-sky-500 text-white shadow-md shadow-sky-500/25 scale-[1.02]'
                  : 'bg-white/90 dark:bg-slate-800/80 border-sky-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-sky-50 dark:hover:bg-slate-700'
                  }`}
              >
                {language === 'am' ? d.blockNumber.replace('Block', 'ብሎክ') : d.blockNumber}
              </button>
            ))}
          </div>
        </div>

        {/* Tab 1: Room & Bed Matrix */}
        {activeTab === 'matrix' && (
          <div className="space-y-5 animate-in fade-in">
            {/* Floor Selector & Legend */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between bg-gradient-to-r from-indigo-50/70 via-white to-cyan-50/50 dark:from-slate-900 dark:to-slate-900/90 p-4 rounded-2xl border-2 border-indigo-200/80 dark:border-indigo-500/30 shadow-sm gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  {language === 'am' ? 'ፎቅ ምረጥ፡' : 'Select Floor:'}
                </span>
                {[1, 2, 3, 4].slice(0, currentDorm?.totalFloors || 4).map(f => (
                  <button
                    key={f}
                    onClick={() => {
                      setSelectedFloor(f);
                      setSelectedRoom(null);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${selectedFloor === f
                      ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-md shadow-cyan-500/20'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'
                      }`}
                  >
                    {language === 'am' ? `ፎቅ ${f}` : `Floor ${f}`}
                  </button>
                ))}
              </div>

              {/* Legend */}
              <div className="flex items-center space-x-4 text-xs font-mono">
                <span className="flex items-center space-x-1.5">
                  <span className="w-3 h-3 rounded-full bg-emerald-500 shadow-sm"></span>
                  <span className="text-slate-600 dark:text-slate-300 font-semibold">{language === 'am' ? 'ክፍት' : 'Available'}</span>
                </span>
                <span className="flex items-center space-x-1.5">
                  <span className="w-3 h-3 rounded-full bg-cyan-500 shadow-sm"></span>
                  <span className="text-slate-600 dark:text-slate-300 font-semibold">{language === 'am' ? 'የተያዘ' : 'Occupied'}</span>
                </span>
                <span className="flex items-center space-x-1.5">
                  <span className="w-3 h-3 rounded-full bg-amber-500 shadow-sm"></span>
                  <span className="text-slate-600 dark:text-slate-300 font-semibold">{language === 'am' ? 'ጥገና' : 'Maintenance'}</span>
                </span>
              </div>
            </div>

            {/* Rooms Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {floorRooms.length === 0 ? (
                <div className="col-span-full p-12 text-center bg-white dark:bg-slate-900/50 rounded-2xl border border-slate-200 dark:border-slate-800 text-slate-500 text-xs">
                  {language === 'am' ? `በፎቅ ${selectedFloor} ላይ የተዋቀረ ክፍል የለም::` : `No rooms currently configured on Floor ${selectedFloor}.`}
                </div>
              ) : (
                floorRooms.map(room => (
                  <div
                    key={room.id}
                    onClick={() => setSelectedRoom(room)}
                    className={`p-4 rounded-2xl border-2 cursor-pointer transition-all duration-200 relative overflow-hidden ${selectedRoom?.id === room.id
                      ? 'bg-gradient-to-br from-indigo-50/80 to-cyan-50/70 dark:from-indigo-950/60 dark:to-slate-900 border-cyan-500 shadow-lg ring-2 ring-cyan-500/20'
                      : 'bg-white dark:bg-slate-900/80 border-slate-200/90 dark:border-slate-800 hover:border-cyan-400 dark:hover:border-cyan-500/50 shadow-sm hover:shadow-md'
                      }`}
                  >
                    <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${room.status === 'FULL' ? 'from-rose-500 to-red-500' : 'from-emerald-500 to-cyan-500'
                      }`} />
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-mono font-black text-sm text-slate-900 dark:text-white">{room.roomNumber}</span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${room.status === 'FULL'
                        ? 'bg-red-100 dark:bg-red-950 text-red-800 dark:text-red-400 border border-red-200 dark:border-red-800'
                        : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                        }`}>
                        {room.occupiedCount} / {room.capacity} {language === 'am' ? 'አልጋዎች' : 'Beds'}
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 mt-3">
                      {room.beds.map((b, idx) => (
                        <div
                          key={b.id}
                          className={`p-1.5 rounded-lg text-center text-[10px] font-mono border font-bold ${b.status === 'OCCUPIED'
                            ? 'bg-cyan-100 dark:bg-cyan-950/80 border-cyan-300 dark:border-cyan-500/40 text-cyan-800 dark:text-cyan-300'
                            : b.status === 'MAINTENANCE'
                              ? 'bg-amber-100 dark:bg-amber-950/80 border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-300'
                              : 'bg-emerald-100 dark:bg-emerald-950/80 border-emerald-300 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-300'
                            }`}
                          title={b.studentName ? `${formatBedName(b.bedNumber)}: ${getStudentName(language, b.studentName, officialStudents)}` : `${formatBedName(b.bedNumber)}: ${language === 'am' ? 'ክፍት' : 'Available'}`}
                        >
                          B{idx + 1}
                        </div>
                      ))}
                    </div>

                    <div className="mt-3 text-[10px] text-slate-500 dark:text-slate-400 flex justify-between font-medium">
                      <span>{room.roomType}</span>
                      <span>{language === 'am' ? `ፎቅ ${room.floorNumber}` : `Floor ${room.floorNumber}`}</span>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Inspect Selected Room Detail */}
            {selectedRoom && (
              <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-cyan-500/30 space-y-4 shadow-lg animate-in fade-in">
                <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center space-x-2">
                    <BedDouble className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
                    <span>{language === 'am' ? `የክፍል ዝርዝር ምርመራ፡ ${selectedRoom.roomNumber}` : `Room Detailed Inspection: ${selectedRoom.roomNumber}`}</span>
                  </h4>
                  <button onClick={() => setSelectedRoom(null)} className="text-slate-400 hover:text-slate-700 dark:hover:text-white text-sm cursor-pointer p-1">✕</button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  {selectedRoom.beds.map(bed => (
                    <div key={bed.id} className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-col justify-between text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-slate-900 dark:text-white">{formatBedName(bed.bedNumber)}</span>
                        <span className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full ${bed.status === 'OCCUPIED' ? 'bg-cyan-100 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-400' : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-400'
                          }`}>
                          {formatStatus(language, bed.status)}
                        </span>
                      </div>
                      {bed.studentName ? (
                        <div className="text-[11px] text-slate-700 dark:text-slate-300">
                          <div className="font-bold text-slate-900 dark:text-white">{getStudentName(language, bed.studentName, officialStudents)}</div>
                          <div className="text-[10px] text-slate-500 font-mono mt-0.5">{bed.studentId}</div>
                          <div className="text-[10px] text-blue-600 dark:text-cyan-400 mt-0.5">{getDeptName(language, bed.studentDepartment || '', departments)}</div>
                        </div>
                      ) : (
                        <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold italic">
                          {language === 'am' ? 'ለአዲስ ምደባ ክፍት ነው' : 'Available for placement'}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Check-In / Out Station with Live Camera QR Scanner */}
        {activeTab === 'checkin' && (
          <div className="space-y-6 animate-in fade-in max-w-4xl mx-auto">
            <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-slate-900/90 border-2 border-sky-200/90 dark:border-sky-500/30 shadow-lg space-y-5 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-sky-400 via-sky-500 to-blue-500" />
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-md">
                  <UserCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    {language === 'am' ? 'የተማሪዎች መግቢያና መውጫ ጣቢያ' : 'Student Gate Check-In / Check-Out Station'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {language === 'am' ? 'በመታወቂያ ቁጥር ወይም በቀጥታ QR ካሜራ በር ቁጥጥር ያድርጉ' : 'Verify dormitory entry via official WCU ID or Live Camera QR Scanner'}
                  </p>
                </div>
              </div>

              {checkActionMsg && (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-500 rounded-xl text-emerald-800 dark:text-emerald-300 text-xs font-semibold flex items-center space-x-2 animate-in fade-in">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  <span>{checkActionMsg}</span>
                </div>
              )}

              {/* Manual Entry Section */}
              <div className="space-y-3">
                <label className="block text-slate-800 dark:text-slate-200 font-bold text-xs">
                  {language === 'am' ? 'የተማሪ መታወቂያ አስገባ ወይም በካሜራ ቃኝ (Scan)' : 'Enter or Scan Official Student ID (WCU/batch/****)'}
                </label>
                <div className="flex gap-3">
                  <input
                    type="text"
                    placeholder="e.g. WCU/2024/0001"
                    value={searchStudentId}
                    onChange={(e) => handleSearchIdChange(e.target.value)}
                    className="flex-1 px-4 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono text-sm focus:outline-none focus:border-cyan-500"
                  />
                  <button
                    type="button"
                    onClick={handleCheckIn}
                    className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs flex items-center space-x-2 transition shadow-sm cursor-pointer"
                  >
                    <UserCheck className="w-4 h-4" />
                    <span>{language === 'am' ? 'መግቢያ (Check In)' : 'Check In'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleCheckOut}
                    className="px-5 py-2.5 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold rounded-xl text-xs flex items-center space-x-2 transition cursor-pointer"
                  >
                    <UserMinus className="w-4 h-4" />
                    <span>{language === 'am' ? 'መውጫ (Check Out)' : 'Check Out'}</span>
                  </button>
                </div>

                {/* Real-time Student Lookup Preview */}
                {manualLookupResult && (
                  <div className="p-3 bg-cyan-50 dark:bg-cyan-950/40 border border-cyan-300 dark:border-cyan-500/40 rounded-xl flex items-center space-x-3 animate-in fade-in">
                    {manualLookupResult.photo ? (
                      <img src={manualLookupResult.photo} alt="Student" className="w-12 h-12 rounded-full object-cover border-2 border-cyan-500 shrink-0" />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-cyan-100 dark:bg-cyan-900 border-2 border-cyan-500 flex items-center justify-center shrink-0">
                        <User className="w-6 h-6 text-cyan-700 dark:text-cyan-300" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-slate-900 dark:text-white">{manualLookupResult.name}</div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-300 font-mono">
                        {manualLookupResult.id} • {manualLookupResult.dorm} • {language === 'am' ? 'ክፍል' : 'Room'} {manualLookupResult.room}
                      </div>
                    </div>
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                  </div>
                )}
              </div>

              {/* Live Camera Scanner Button */}
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setShowQrScannerModal(true);
                    setScanMode('camera');
                  }}
                  className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-sky-500 via-sky-600 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-extrabold text-sm flex items-center justify-center space-x-3 transition shadow-lg shadow-sky-500/25 cursor-pointer hover:scale-[1.01] active:scale-95 border border-sky-300/40"
                >
                  <Camera className="w-5 h-5" />
                  <span>{language === 'am' ? 'ካሜራ ክፈትና የQR ኮድ ቃኝ (Open Camera QR Gate Pass Scanner)' : 'Open Camera QR Gate Pass Scanner'}</span>
                  <ScanLine className="w-5 h-5 animate-pulse" />
                </button>
              </div>

              {/* Daily Gate Log Table */}
              <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
                <div className="text-xs font-mono font-bold text-slate-500 uppercase tracking-wider mb-3">
                  {language === 'am' ? 'የዛሬው የበር እንቅስቃሴ መዝገብ' : "Today's Verified Gate Log"}
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                  {checkInLog.map(log => (
                    <div key={log.id} className="p-3 bg-white dark:bg-slate-950 flex items-center justify-between text-xs">
                      <div className="flex items-center space-x-3">
                        {log.photo ? (
                          <img src={log.photo} alt="" className="w-9 h-9 rounded-full object-cover border border-cyan-400 shrink-0" />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 flex items-center justify-center shrink-0">
                            <User className="w-4 h-4 text-slate-500" />
                          </div>
                        )}
                        <div>
                          <div className="text-slate-900 dark:text-white font-bold text-sm">{log.student}</div>
                          <div className="text-[11px] text-slate-500 font-mono">{log.time}</div>
                        </div>
                      </div>
                      <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold font-mono ${log.action === 'CHECK_IN' ? 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-400 border border-emerald-300 dark:border-emerald-700' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700'
                        }`}>
                        {log.action === 'CHECK_IN' ? (language === 'am' ? 'ገባ (Checked In)' : 'CHECKED IN') : (language === 'am' ? 'ወጣ (Checked Out)' : 'CHECKED OUT')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Damage Reports */}
        {activeTab === 'damage' && (
          <div className="space-y-6 animate-in fade-in max-w-4xl mx-auto">
            <div className="p-6 sm:p-7 rounded-3xl bg-white dark:bg-slate-900/90 border-2 border-sky-200/90 dark:border-sky-500/30 shadow-lg space-y-4 relative overflow-hidden">
              <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-sky-400 via-sky-500 to-blue-500" />
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-md">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white">
                    {language === 'am' ? 'የህንጻ ብልሽት ሪፖርት ማድረጊያ' : 'Report Building Damage & Facility Work Order'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {language === 'am' ? 'በዶርም ክፍሎች ወይም ኮሪደሮች የተከሰቱ ብልሽቶችን ለጥገና ክፍል ይላኩ' : 'Log residential block infrastructure defects directly to Engineering Maintenance'}
                  </p>
                </div>
              </div>

              {damageSuccess && (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950 border border-emerald-300 text-emerald-800 dark:text-emerald-300 text-xs font-semibold rounded-xl flex items-center space-x-2 animate-in fade-in">
                  <CheckCircle className="w-4 h-4 text-emerald-600" />
                  <span>{damageSuccess}</span>
                </div>
              )}

              <form onSubmit={handleDamageSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                    {language === 'am' ? 'የክፍል ወይም የአካባቢ ቦታ (Room/Area) *' : 'Specific Room or Building Area *'}
                  </label>
                  <input
                    type="text"
                    placeholder={language === 'am' ? 'ለምሳሌ፡ B45-201 ወይም 2ኛ ፎቅ ኮሪደር...' : 'e.g. B45-201 or 2nd Floor Corridor'}
                    value={damageRoom}
                    onChange={(e) => setDamageRoom(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-700 dark:text-slate-300 font-bold mb-1">
                    {language === 'am' ? 'የብልሽቱ ዝርዝር መግለጫ *' : 'Damage Description & Maintenance Need *'}
                  </label>
                  <textarea
                    rows={3}
                    placeholder={language === 'am' ? 'የተበላሸውን እቃ ወይም የመሰረተ ልማት ችግር በዝርዝር ይግለጹ...' : 'Describe broken furniture, plumbing leak, electrical socket failure, or lock malfunction...'}
                    value={damageDesc}
                    onChange={(e) => setDamageDesc(e.target.value)}
                    className="w-full p-3 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white"
                    required
                  />
                </div>

                {/* Optional Defect Photo Attachment */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-slate-700 dark:text-slate-300 font-bold">
                      {language === 'am' ? 'የብልሽቱ ፎቶ ያያይዙ' : 'Attach Damage Photo'}
                    </label>
                    <span className="text-[10px] text-amber-700 dark:text-amber-400 font-semibold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800">
                      {language === 'am' ? 'አማራጭ - አስፈላጊ ሆኖ ሲገኝ' : 'Optional - When Helpful'}
                    </span>
                  </div>

                  <input
                    type="file"
                    ref={damagePhotoInputRef}
                    onChange={handleDamagePhotoUpload}
                    accept="image/png, image/jpeg, image/jpg, image/webp"
                    className="hidden"
                  />

                  {damagePhotoPreview ? (
                    <div className="relative rounded-xl overflow-hidden border border-amber-400 dark:border-amber-500/50 bg-slate-50 dark:bg-slate-950 p-2.5 flex items-center space-x-3 shadow-sm">
                      <img
                        src={damagePhotoPreview}
                        alt="Defect Preview"
                        className="w-14 h-14 rounded-lg object-cover border border-slate-300 dark:border-slate-700 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                          {language === 'am' ? 'የተያያዘ የብልሽት ፎቶ' : 'Damage Photo Attached'}
                        </p>
                        <p className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
                          {language === 'am' ? '✔ ለጥገና ቡድን ይላካል' : '✔ Attached for facility technician'}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDamagePhotoPreview('')}
                        className="p-1.5 rounded-lg bg-red-100 hover:bg-red-200 dark:bg-red-950/80 dark:hover:bg-red-900 text-red-600 dark:text-red-300 text-xs font-bold transition cursor-pointer"
                        title={language === 'am' ? 'ፎቶ አስወግድ' : 'Remove Photo'}
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => damagePhotoInputRef.current?.click()}
                      className="w-full py-2.5 px-3 rounded-xl border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-amber-500 dark:hover:border-amber-400 bg-slate-50 dark:bg-slate-950/50 text-slate-600 dark:text-slate-300 flex items-center justify-center space-x-2 transition cursor-pointer group"
                    >
                      <Camera className="w-4 h-4 text-slate-400 group-hover:text-amber-500 transition-colors" />
                      <span className="text-xs font-medium group-hover:text-amber-600 dark:group-hover:text-amber-400">
                        {language === 'am' ? 'የተበላሸውን እቃ/ቦታ ፎቶ ያያይዙ (አማራጭ)' : 'Attach defect photo (Optional - when helpful)'}
                      </span>
                    </button>
                  )}
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-gradient-to-r from-sky-500 via-sky-600 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-extrabold rounded-xl transition cursor-pointer shadow-lg shadow-sky-500/25 text-xs hover:scale-[1.01] active:scale-95"
                >
                  {language === 'am' ? '🔧 የብልሽት የስራ ትዕዛዝ አስገባ' : '🔧 Submit Facility Work Order'}
                </button>
              </form>
            </div>

          {/* Incoming Student Maintenance Requests — Real-Time Dormitory Staff Queue */}
        <div className="rounded-3xl bg-white dark:bg-slate-900/90 border-2 border-sky-200 dark:border-sky-500/30 p-6 shadow-md space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white">
                {language === 'am' ? 'ከተማሪዎች የመጡ የጥገና ጥያቄዎች (ቀጥታ)' : 'Incoming Student Maintenance Requests (Live)'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {language === 'am' ? 'የተማሪዎችን ጥያቄ ይመልከቱ፣ ያረጋግጡና ለጥገና ባለሙያ ማስታወሻ ያክሉ' : 'Review student requests, acknowledge receipt, and monitor technician & student verification updates'}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 font-mono text-xs font-bold">
              {complaints.length}
            </span>
          </div>

          <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
            {complaints.length === 0 ? (
              <p className="text-xs text-slate-400 text-center py-6">
                {language === 'am' ? 'ምንም የጥገና ጥያቄ የለም::' : 'No maintenance requests yet.'}
              </p>
            ) : (
              complaints.map(c => (
                <div key={c.id} className="p-3.5 rounded-2xl bg-sky-50/40 dark:bg-slate-950 border border-sky-200 dark:border-slate-800 text-xs space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sky-700 dark:text-sky-400">{c.ticketNumber}</span>
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${c.priority === 'URGENT' ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300' :
                        c.priority === 'HIGH' ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' :
                          'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}>
                        {c.priority}
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold text-[10px]">
                      {c.status}
                    </span>
                  </div>
                  <p className="font-bold text-slate-900 dark:text-white">
                    {c.studentName} • {c.dormitoryName} ({c.roomNumber})
                  </p>
                  <p className="text-slate-700 dark:text-slate-300">{c.description}</p>
                  {c.repairNotes && (
                    <p className="text-[11px] text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/30 p-2 rounded-lg">
                      <strong>{language === 'am' ? 'የጥገና ማስታወሻ፡ ' : 'Tech Note: '}</strong>{c.repairNotes}
                    </p>
                  )}
                  {c.studentVerificationStatus === 'VERIFIED' && (
                    <span className="inline-block px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold">
                      {language === 'am' ? '✓ በተማሪ ተረጋግጧል' : '✓ Verified by Student'}
                    </span>
                  )}
                  {c.studentVerificationStatus === 'REOPENED' && (
                    <span className="inline-block px-2 py-0.5 rounded bg-red-600 text-white text-[10px] font-bold">
                      {language === 'am' ? '↻ በተማሪ ተመልሷል' : '↻ Reopened by Student'}
                    </span>
                  )}
                  <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                    {c.dormStaffAcknowledged ? (
                      <span className="text-[11px] text-sky-700 dark:text-sky-300 font-semibold">
                        ✓ {language === 'am' ? 'በዶርም ኃላፊ ተረጋግጧል' : 'Acknowledged by'} {c.dormStaffName}
                        {c.dormStaffNote ? ` — "${c.dormStaffNote}"` : ''}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          const note = window.prompt(
                            language === 'am' ? 'ለጥገና ባለሙያና ለተማሪ ማስታወሻ ያክሉ (አማራጭ)፡' : 'Add proctor note for maintenance & student (optional):'
                          ) || 'Inspected by Dormitory Staff — escalated to maintenance.';
                          acknowledgeComplaintAsDorm(c.id, note);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-bold cursor-pointer"
                      >
                        {language === 'am' ? '✓ ጥያቄውን ተቀበልና አሳውቅ' : '✓ Acknowledge & Notify Team'}
                      </button>
                    )}
                    <span className="text-[10px] text-slate-400">{c.createdAt}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
          </div>
        )}
      </div>

      {/* ======================================================= */}
      {/* ADVANCED LIVE CAMERA & QR SCANNER MODAL                */}
      {/* ======================================================= */}
      {showQrScannerModal && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-in fade-in"
          onClick={handleCloseQrModal}
        >
          <div
            className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl overflow-hidden border border-indigo-300 dark:border-cyan-500/40 shadow-2xl animate-in zoom-in-95 max-h-[92vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-4 bg-gradient-to-r from-blue-700 via-indigo-600 to-cyan-600 text-white flex items-center justify-between shrink-0 shadow-md">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-white/10 rounded-xl backdrop-blur-sm border border-white/20">
                  <Camera className="w-5 h-5 text-cyan-200" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-extrabold flex items-center space-x-2">
                    <span>{language === 'am' ? 'የተማሪዎች የቀጥታ ካሜራ QR ቃኝ' : 'Live Camera Student QR Scanner'}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-cyan-400/20 text-cyan-200 border border-cyan-400/40">
                      LIVE
                    </span>
                  </h3>
                  <p className="text-[11px] text-cyan-100">
                    {language === 'am' ? 'የተማሪውን ዲጂታል መታወቂያ ካሜራው ላይ አሳይተው ያረጋግጡ' : 'Point camera at student QR code to verify gate pass'}
                  </p>
                </div>
              </div>
              <button
                onClick={handleCloseQrModal}
                className="p-2 rounded-xl hover:bg-white/20 transition cursor-pointer text-white"
                title={language === 'am' ? 'ዝጋ' : 'Close'}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mode Switcher Tabs */}
            <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 p-2 gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setScanMode('camera')}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition cursor-pointer ${scanMode === 'camera'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                  }`}
              >
                <Camera className="w-4 h-4" />
                <span>{language === 'am' ? 'የቀጥታ ካሜራ (Live Camera)' : 'Live Camera'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  setScanMode('manual');
                }}
                className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center space-x-2 transition cursor-pointer ${scanMode === 'manual'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100'
                  }`}
              >
                <QrCode className="w-4 h-4" />
                <span>{language === 'am' ? 'በጽሑፍ / በምስል (Paste / File)' : 'Paste / Image File'}</span>
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              {/* Hidden Canvas for QR decoding */}
              <canvas ref={canvasRef} className="hidden" />

              {/* Mode 1: Live Camera View */}
              {scanMode === 'camera' && !scannedStudent && (
                <div className="space-y-3">
                  <div className="relative w-full aspect-video bg-black rounded-2xl overflow-hidden border-2 border-indigo-400 dark:border-cyan-500 shadow-xl flex items-center justify-center">
                    <video
                      ref={videoRef}
                      playsInline
                      autoPlay
                      muted
                      className="w-full h-full object-cover"
                    />

                    {/* Camera Scanner Viewfinder Reticle Overlay */}
                    {cameraActive && (
                      <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                        <div className="relative w-56 h-56 border-2 border-cyan-400/80 rounded-2xl shadow-[0_0_20px_rgba(0,240,255,0.4)]">
                          {/* Corner Markers */}
                          <span className="absolute -top-1 -left-1 w-6 h-6 border-t-4 border-l-4 border-emerald-400 rounded-tl" />
                          <span className="absolute -top-1 -right-1 w-6 h-6 border-t-4 border-r-4 border-emerald-400 rounded-tr" />
                          <span className="absolute -bottom-1 -left-1 w-6 h-6 border-b-4 border-l-4 border-emerald-400 rounded-bl" />
                          <span className="absolute -bottom-1 -right-1 w-6 h-6 border-b-4 border-r-4 border-emerald-400 rounded-br" />

                          {/* Sweeping Laser Line Animation */}
                          <div className="w-full h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent animate-pulse absolute top-1/2 -translate-y-1/2 shadow-[0_0_8px_#00F0FF]" />

                          <div className="absolute -bottom-7 left-0 right-0 text-center">
                            <span className="text-[10px] font-mono font-bold text-white bg-black/70 px-2 py-0.5 rounded-full backdrop-blur-sm">
                              {language === 'am' ? 'የQR ኮዱን በዚህ ሳጥን ውስጥ ያሳዩ' : 'Align QR code within frame'}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Camera Permission / Availability Error Banner */}
                    {cameraPermissionError && (
                      <div className="absolute inset-0 bg-slate-950/90 p-6 flex flex-col items-center justify-center text-center space-y-3 text-white">
                        <VideoOff className="w-10 h-10 text-amber-400" />
                        <p className="text-xs text-slate-200 max-w-sm">{cameraPermissionError}</p>
                        <div className="flex flex-wrap gap-2 pt-2">
                          <button
                            type="button"
                            onClick={startCamera}
                            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-xl text-xs font-bold text-white transition cursor-pointer"
                          >
                            {language === 'am' ? 'እንደገና ሞክር' : 'Retry Camera'}
                          </button>
                          <button
                            type="button"
                            onClick={() => qrImageFileInputRef.current?.click()}
                            className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded-xl text-xs font-bold text-white transition cursor-pointer"
                          >
                            {language === 'am' ? 'የQR ፎቶ ጫን' : 'Upload QR Image'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Camera Controls Bar */}
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setCameraFacingMode(prev => prev === 'environment' ? 'user' : 'environment')}
                      className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center space-x-1.5 transition cursor-pointer"
                      title={language === 'am' ? 'ካሜራ ቀይር (የፊት/የኋላ)' : 'Switch Front/Back Camera'}
                    >
                      <SwitchCamera className="w-4 h-4 text-indigo-500" />
                      <span>{cameraFacingMode === 'environment' ? (language === 'am' ? 'የፊት ካሜራ' : 'Front Cam') : (language === 'am' ? 'የኋላ ካሜራ' : 'Back Cam')}</span>
                    </button>

                    <input
                      type="file"
                      ref={qrImageFileInputRef}
                      onChange={handleQrImageUpload}
                      accept="image/*"
                      className="hidden"
                    />

                    <button
                      type="button"
                      onClick={() => qrImageFileInputRef.current?.click()}
                      className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-bold flex items-center space-x-1.5 transition cursor-pointer"
                    >
                      <Upload className="w-4 h-4 text-cyan-500" />
                      <span>{language === 'am' ? 'ፎቶ ምረጥ' : 'Upload Image'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        handleDecodedQr(JSON.stringify({
                          studentId: 'WCU/2024/0001',
                          fullName: 'Abebe Kebede Tadesse',
                          dormitory: 'Block 45 - Tewodros Hall (Men)',
                          room: 'B45-101',
                          bed: 'Bed 1 (Lower)',
                          academicYear: '2026/27 (2019 E.C.)',
                          verified: true
                        }));
                      }}
                      className="px-3 py-2 rounded-xl bg-cyan-50 dark:bg-cyan-950 text-cyan-800 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800 text-xs font-bold hover:bg-cyan-100 transition cursor-pointer"
                    >
                      <span>🔬 {language === 'am' ? 'ፈጣን ሙከራ (Abebe)' : 'Quick Test: Abebe'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Mode 2: Manual / Paste / File View */}
              {scanMode === 'manual' && !scannedStudent && (
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                      {language === 'am' ? 'የQR ኮድ መረጃ ይለጥፉ ወይም የተማሪ መታወቂያ ያስገቡ' : 'Paste QR Code Payload or Enter Official Student ID'}
                    </label>
                    <textarea
                      rows={3}
                      value={qrScanInput}
                      onChange={(e) => setQrScanInput(e.target.value)}
                      placeholder='WCU/2024/0001 or {"studentId":"WCU/2024/0001","fullName":"Abebe Kebede"}'
                      className="w-full p-3 bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white font-mono text-xs focus:outline-none focus:border-cyan-500"
                    />
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => handleDecodedQr(qrScanInput)}
                      className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs flex items-center justify-center space-x-2 transition cursor-pointer shadow-sm"
                    >
                      <ScanLine className="w-4 h-4" />
                      <span>{language === 'am' ? 'መረጃውን አረጋግጥ' : 'Verify QR Payload'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => qrImageFileInputRef.current?.click()}
                      className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-xl text-xs flex items-center space-x-1.5 transition cursor-pointer"
                    >
                      <Upload className="w-4 h-4 text-cyan-500" />
                      <span>{language === 'am' ? 'ምስል ጫን' : 'Load QR Image'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Error Message */}
              {qrScanError && (
                <div className="p-3 bg-red-50 dark:bg-red-950/60 border border-red-300 dark:border-red-500/40 rounded-xl text-red-800 dark:text-red-300 text-xs font-semibold flex items-center space-x-2 animate-in fade-in">
                  <AlertTriangle className="w-4 h-4 text-red-500 shrink-0" />
                  <span>{qrScanError}</span>
                </div>
              )}

              {/* Verified Student Card */}
              {scannedStudent && (
                <div className="p-4 bg-emerald-50 dark:bg-emerald-950/40 border-2 border-emerald-400 dark:border-emerald-500/50 rounded-2xl space-y-4 animate-in fade-in">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2 text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                      <span className="text-sm font-extrabold">{language === 'am' ? '✔ ይፋዊ ተማሪ ተረጋግጧል' : '✔ Official Student Verified'}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-200 dark:bg-emerald-900 text-emerald-900 dark:text-emerald-200">
                      GATE PASS OK
                    </span>
                  </div>

                  <div className="flex items-center space-x-4 bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-800/60 shadow-sm">
                    {scannedStudent.photo ? (
                      <img src={scannedStudent.photo} alt="Student" className="w-16 h-16 rounded-2xl object-cover border-2 border-emerald-500 shadow-md shrink-0" />
                    ) : (
                      <div className="w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-900 border-2 border-emerald-400 flex items-center justify-center shrink-0">
                        <User className="w-8 h-8 text-emerald-600 dark:text-emerald-300" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0 space-y-0.5">
                      <div className="text-base font-black text-slate-900 dark:text-white truncate">{scannedStudent.fullName}</div>
                      <div className="text-xs font-mono font-bold text-cyan-700 dark:text-cyan-400">{scannedStudent.studentId}</div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-300 font-medium truncate">
                        {scannedStudent.dormitory} • {language === 'am' ? 'ክፍል' : 'Room'} {scannedStudent.room}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        {language === 'am' ? 'አልጋ' : 'Bed'}: {scannedStudent.bed} • {scannedStudent.academicYear}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleQrCheckIn}
                      className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold rounded-xl text-sm flex items-center justify-center space-x-2 transition shadow-lg shadow-emerald-500/25 cursor-pointer"
                    >
                      <UserCheck className="w-5 h-5" />
                      <span>{language === 'am' ? 'መግቢያውን አረጋግጥ (Confirm Gate Check-In)' : 'Confirm Gate Check-In'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setScannedStudent(null);
                        if (scanMode === 'camera') startCamera();
                      }}
                      className="px-4 py-3 bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 text-slate-700 dark:text-slate-300 font-bold rounded-xl text-xs transition cursor-pointer"
                    >
                      {language === 'am' ? 'ቀጣይ ቃኝ' : 'Scan Next'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
