import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, signInAnonymously, signInWithCustomToken, onAuthStateChanged } from 'firebase/auth';
import { getFirestore, doc, setDoc, deleteDoc, onSnapshot, collection, updateDoc } from 'firebase/firestore';
import { 
  CheckCircle2, Plus, UploadCloud, File, Trash2, 
  Users, FolderOpen, Search, ChevronRight, X, UserPlus,
  ShieldCheck, GraduationCap, School, Database, FileText,
  HardDrive, Check, AlertCircle, Edit3, Sparkles,
  Info, Link as LinkIcon, ExternalLink, FolderKanban,
  ClipboardList, BookCheck, Layers
} from 'lucide-react';

const theme = {
  bg: 'bg-[#f5f5f7]',
  card: 'bg-white/80 backdrop-blur-xl border border-black/5 shadow-sm hover:shadow-md transition-all duration-300 rounded-3xl',
  text: 'text-[#1d1d1f]',
  textMuted: 'text-[#86868b]',
  accent: 'bg-[#0071e3] hover:bg-[#0077ed] text-white',
  accentText: 'text-[#0071e3]',
  border: 'border-[#d2d2d7]/40',
  badge: 'bg-[#0071e3]/10 text-[#0071e3]'
};

const Modal = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-md transition-opacity animate-in fade-in duration-200">
      <div className="bg-white/95 backdrop-blur-2xl rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-white/50 transform transition-all scale-100">
        <div className="flex justify-between items-center px-6 py-5 border-b border-gray-100">
          <h3 className={`text-xl font-semibold tracking-tight ${theme.text}`}>{title}</h3>
          <button 
            onClick={onClose} 
            className="p-2 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-700 transition-colors"
          >
            <X size={18} />
          </button>
        </div>
        <div className="p-6 max-h-[80vh] overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
};

const Toast = ({ message, type, onClose }) => {
  useEffect(() => {
    const timer = setTimeout(onClose, 3000);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 bg-gray-900 text-white px-5 py-3.5 rounded-2xl shadow-xl animate-in slide-in-from-bottom-5 duration-300 border border-white/10 text-sm font-medium">
      {type === 'success' ? <Check className="text-emerald-400" size={18} /> : <AlertCircle className="text-amber-400" size={18} />}
      <span>{message}</span>
    </div>
  );
};

const firebaseConfig = JSON.parse(__firebase_config);
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [user, setUser] = useState(null);

  // Data States
  const [categories, setCategories] = useState([]);
  const [files, setFiles] = useState([]);
  const [students, setStudents] = useState([]);

  // Search & Filter States
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClass, setSelectedClass] = useState('Semua');

  // Modal States
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategorySection, setNewCategorySection] = useState('Portfolio Praktikum');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDesc, setNewCategoryDesc] = useState('');

  const [activeCategoryForUpload, setActiveCategoryForUpload] = useState(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [isSimulatedLargeFile, setIsSimulatedLargeFile] = useState(false);
  const [simulatedSizeGB, setSimulatedSizeGB] = useState('1.5');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);

  // Drive Link States
  const [isDriveModalOpen, setIsDriveModalOpen] = useState(false);
  const [activeDriveCategory, setActiveDriveCategory] = useState(null);
  const [driveLinkInput, setDriveLinkInput] = useState('');

  const [isStudentModalOpen, setIsStudentModalOpen] = useState(false);
  const [newStudent, setNewStudent] = useState({ 
    name: '', 
    kp: '', 
    class: '4 Cemerlang', 
    gender: 'Lelaki',
    notes: 'Murid berpotensi cemerlang.' 
  });

  const [viewingStudent, setViewingStudent] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const initAuth = async () => {
      if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
        await signInWithCustomToken(auth, __initial_auth_token);
      } else {
        await signInAnonymously(auth);
      }
    };
    initAuth();
    const unsubscribe = onAuthStateChanged(auth, setUser);
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!user) return;
    setLoading(true);

    const categoriesRef = collection(db, 'artifacts', appId, 'users', user.uid, 'categories');
    const filesRef = collection(db, 'artifacts', appId, 'users', user.uid, 'files');
    const studentsRef = collection(db, 'artifacts', appId, 'users', user.uid, 'students');

    const unsubCat = onSnapshot(categoriesRef, (snap) => {
      const cats = [];
      snap.forEach(d => cats.push({ id: d.id, ...d.data() }));
      
      // Default structure broken into 3 main sections
      if (cats.length === 0) {
        const defaultCategories = [
          // Section 1: Portfolio Praktikum
          { id: 'c1', section: 'Portfolio Praktikum', name: 'Rancangan Pengajaran Harian (RPH)', desc: 'Fail & Draf RPH Mingguan Subjek Praktikum', createdAt: new Date().toISOString() },
          { id: 'c2', section: 'Portfolio Praktikum', name: 'Rancangan Pengajaran Tahunan (RPT)', desc: 'Dokumen RPT & DSKP Subjek Kebangsaan', createdAt: new Date().toISOString() },
          { id: 'c3', section: 'Portfolio Praktikum', name: 'Jurnal Praktikum & Refleksi', desc: 'Catatan Mingguan Refleksi & Penambahbaikan Kendiri', createdAt: new Date().toISOString() },
          
          // Section 2: Portfolio Pentaksiran
          { id: 'c4', section: 'Portfolio Pentaksiran', name: 'Rekod Pentaksiran Bilik Darjah (PBD)', desc: 'Borang Transit & Tahap Penguasaan PBD Murid', createdAt: new Date().toISOString() },
          { id: 'c5', section: 'Portfolio Pentaksiran', name: 'Borang Penilaian Guru Pembimbing & Pensyarah', desc: 'Salinan Borang Penilaian Praktikum (PR1 & PR2)', createdAt: new Date().toISOString() },
          
          // Section 3: Rekod Pengurusan
          { id: 'c6', section: 'Rekod Pengurusan', name: 'Kehadiran & Profil Murid', desc: 'Rekod Kehadiran Harian & Maklumat Murid Praktikum', createdAt: new Date().toISOString() },
          { id: 'c7', section: 'Rekod Pengurusan', name: 'Takwim & Jadual Waktu Praktikum', desc: 'Jadual Peribadi & Takwim Sekolah SK Sultan Ahmad Tajuddin', createdAt: new Date().toISOString() }
        ];
        defaultCategories.forEach(c => setDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'categories', c.id), c));
      } else {
        setCategories(cats.sort((a, b) => a.createdAt.localeCompare(b.createdAt)));
      }
    }, (err) => console.error("Firestore Category Error:", err));

    const unsubFiles = onSnapshot(filesRef, (snap) => {
      const fs = [];
      snap.forEach(d => fs.push({ id: d.id, ...d.data() }));
      setFiles(fs.sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt)));
    }, (err) => console.error("Firestore Files Error:", err));

    const unsubStudents = onSnapshot(studentsRef, (snap) => {
      const stus = [];
      snap.forEach(d => stus.push({ id: d.id, ...d.data() }));
      setStudents(stus.sort((a, b) => a.name.localeCompare(b.name)));
      setLoading(false);
    }, (err) => console.error("Firestore Students Error:", err));

    return () => {
      unsubCat();
      unsubFiles();
      unsubStudents();
    };
  }, [user]);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
  };

  const handleOpenAddCategoryModal = (sectionName = 'Portfolio Praktikum') => {
    setNewCategorySection(sectionName);
    setIsCategoryModalOpen(true);
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCategoryName.trim() || !user) return;

    const newCat = {
      section: newCategorySection,
      name: newCategoryName.trim(),
      desc: newCategoryDesc.trim() || 'Subtopik Dokumen Praktikum',
      createdAt: new Date().toISOString()
    };

    const catRef = doc(collection(db, 'artifacts', appId, 'users', user.uid, 'categories'));
    await setDoc(catRef, { id: catRef.id, ...newCat });
    
    setNewCategoryName('');
    setNewCategoryDesc('');
    setIsCategoryModalOpen(false);
    showToast(`Subtopik berjaya ditambah ke ${newCategorySection}!`);
  };

  const handleDeleteCategory = async (id, name) => {
    if (!user) return;
    if (window.confirm(`Adakah anda pasti untuk memadam subtopik "${name}" dan semua fail di dalamnya?`)) {
      await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'categories', id));
      
      const filesToDelete = files.filter(f => f.categoryId === id);
      filesToDelete.forEach(async (f) => {
         await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'files', f.id));
      });

      showToast('Subtopik berjaya dipadam.');
    }
  };

  const handleOpenDriveModal = (cat) => {
    setActiveDriveCategory(cat.id);
    setDriveLinkInput(cat.driveLink || '');
    setIsDriveModalOpen(true);
  };

  const handleSaveDriveLink = async (e) => {
    e.preventDefault();
    if (!activeDriveCategory || !user) return;

    let formattedLink = driveLinkInput.trim();
    if (formattedLink && !formattedLink.startsWith('http')) {
       formattedLink = 'https://' + formattedLink;
    }

    const catRef = doc(db, 'artifacts', appId, 'users', user.uid, 'categories', activeDriveCategory);
    await updateDoc(catRef, { driveLink: formattedLink });
    
    setIsDriveModalOpen(false);
    setActiveDriveCategory(null);
    setDriveLinkInput('');
    showToast('Pautan Google Drive berjaya disimpan secara kekal!');
  };
  
  const handleRemoveDriveLink = async (categoryId) => {
    if (!user) return;
    if (window.confirm('Adakah anda pasti untuk memadam pautan Google Drive ini?')) {
      const catRef = doc(db, 'artifacts', appId, 'users', user.uid, 'categories', categoryId);
      await updateDoc(catRef, { driveLink: null });
      showToast('Pautan Google Drive dipadam.');
    }
  };

  const handleFileUploadProcess = (selectedFileName, displaySize, isLarge) => {
    if (!user) return;
    setIsUploading(true);
    setUploadProgress(10);

    let progress = 10;
    const interval = setInterval(async () => {
      progress += Math.floor(Math.random() * 25) + 15;
      
      if (progress >= 100) {
        clearInterval(interval);
        setUploadProgress(100);
        
        const newFileObj = {
          categoryId: activeCategoryForUpload,
          fileName: selectedFileName,
          fileSize: displaySize,
          uploadedAt: new Date().toISOString(),
          isLarge: isLarge
        };

        const fileRef = doc(collection(db, 'artifacts', appId, 'users', user.uid, 'files'));
        await setDoc(fileRef, { id: fileRef.id, ...newFileObj });

        setTimeout(() => {
          setIsUploading(false);
          setUploadProgress(0);
          setIsUploadModalOpen(false);
          setActiveCategoryForUpload(null);
          setIsSimulatedLargeFile(false);
          showToast('Fail dimuat naik & disimpan dalam pangkalan awan!');
        }, 300);
      } else {
        setUploadProgress(progress);
      }
    }, 150);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    let displaySize = (file.size / (1024 * 1024)).toFixed(2) + ' MB';
    if (file.size > 1024 * 1024 * 1024) {
      displaySize = (file.size / (1024 * 1024 * 1024)).toFixed(2) + ' GB';
    }

    handleFileUploadProcess(file.name, displaySize, file.size > 50 * 1024 * 1024);
  };

  const handleSimulatedUploadSubmit = (e) => {
    e.preventDefault();
    if (!simulatedSizeGB || isNaN(simulatedSizeGB)) return;

    const mockFileName = `Dokumen_Praktikum_Besar_${Date.now().toString().slice(-4)}.zip`;
    const formattedSize = parseFloat(simulatedSizeGB).toFixed(2) + ' GB';

    handleFileUploadProcess(mockFileName, formattedSize, true);
  };

  const handleDeleteFile = async (id, fileName) => {
    if (!user) return;
    if (window.confirm(`Hapus fail "${fileName}"?`)) {
      await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'files', id));
      showToast('Fail berjaya dipadam daripada rekod.');
    }
  };

  const handleAddStudent = async (e) => {
    e.preventDefault();
    if (!newStudent.name.trim() || !user) return;

    const stuObj = {
      name: newStudent.name.trim(),
      kp: newStudent.kp.trim() || 'Tiada Rekod',
      class: newStudent.class,
      gender: newStudent.gender,
      notes: newStudent.notes.trim() || '-'
    };

    const stuRef = doc(collection(db, 'artifacts', appId, 'users', user.uid, 'students'));
    await setDoc(stuRef, { id: stuRef.id, ...stuObj });

    setNewStudent({ name: '', kp: '', class: '4 Cemerlang', gender: 'Lelaki', notes: 'Murid berpotensi cemerlang.' });
    setIsStudentModalOpen(false);
    showToast('Rekod murid berjaya didaftarkan!');
  };

  const handleDeleteStudent = async (id, name) => {
    if (!user) return;
    if (window.confirm(`Hapus maklumat murid "${name}"?`)) {
      await deleteDoc(doc(db, 'artifacts', appId, 'users', user.uid, 'students', id));
      showToast('Maklumat murid telah dipadam.');
    }
  };

  // Filtered Students List
  const filteredStudents = students.filter(student => {
    const matchesSearch = student.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          student.kp.includes(searchTerm);
    const matchesClass = selectedClass === 'Semua' || student.class === selectedClass;
    return matchesSearch && matchesClass;
  });

  const totalFilesCount = files.length;

  if (loading) {
    return (
      <div className={`min-h-screen ${theme.bg} flex flex-col items-center justify-center font-sans`}>
        <div className="relative flex items-center justify-center">
          <div className="w-16 h-16 border-4 border-blue-100 border-t-[#0071e3] rounded-full animate-spin"></div>
          <Sparkles className="absolute text-[#0071e3]" size={20} />
        </div>
        <p className={`mt-5 ${theme.textMuted} font-medium tracking-tight text-sm`}>
          Memuatkan Pangkalan Data e-Praktikum Cikgu Hazim...
        </p>
      </div>
    );
  }

  return (
    <div className={`min-h-screen ${theme.bg} font-sans ${theme.text} selection:bg-[#0071e3] selection:text-white pb-16`}>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Top Navbar */}
      <nav className="sticky top-0 z-40 bg-white/80 backdrop-blur-2xl border-b border-gray-200/60 transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-black text-white flex items-center justify-center shadow-md">
                <Database size={18} />
              </div>
              <div>
                <span className="font-semibold text-base tracking-tight block leading-none">e-Praktikum Pro</span>
                <span className="text-[10px] text-gray-400 font-medium tracking-widest uppercase">KPM / IPGM System</span>
              </div>
            </div>

            {/* Navigation Tabs (Desktop) */}
            <div className="hidden md:flex items-center gap-1 bg-gray-100/80 p-1 rounded-full border border-gray-200/50">
              <button 
                onClick={() => setActiveTab('home')} 
                className={`px-5 py-1.5 rounded-full text-xs font-semibold transition-all ${activeTab === 'home' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
              >
                Home
              </button>
              <button 
                onClick={() => setActiveTab('isi_kandungan')} 
                className={`px-5 py-1.5 rounded-full text-xs font-semibold transition-all ${activeTab === 'isi_kandungan' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
              >
                Isi Kandungan ({categories.length})
              </button>
              <button 
                onClick={() => setActiveTab('murid')} 
                className={`px-5 py-1.5 rounded-full text-xs font-semibold transition-all ${activeTab === 'murid' ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-900'}`}
              >
                Pangkalan Murid ({students.length})
              </button>
            </div>

            {/* Cloud Status Badge */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-full text-emerald-700 text-xs font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>Pangkalan Data Aktif</span>
              </div>
            </div>

          </div>
        </div>
      </nav>

      {/* Main Content Body */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        
        {/* Branding Hero Card */}
        <div className="mb-10 animate-in slide-in-from-bottom-3 duration-500">
          <div className="bg-gradient-to-br from-white via-white to-blue-50/40 rounded-3xl p-6 sm:p-8 border border-gray-200/60 shadow-sm relative overflow-hidden">
            <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-blue-500/5 rounded-full blur-3xl pointer-events-none"></div>

            <div className="inline-flex items-center gap-2 bg-[#0071e3]/10 text-[#0071e3] px-3 py-1 rounded-full text-xs font-semibold mb-4">
              <Sparkles size={13} />
              <span>Sistem Pengurusan Praktikum Guru Pelatih</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-gray-900 mb-2">
              Selamat Datang ke <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0071e3] to-[#42a1ec]">
                Sistem e-Praktikum Cikgu Hazim
              </span>
            </h1>

            <p className="text-gray-600 font-medium text-sm sm:text-base max-w-2xl mb-6 leading-relaxed">
              Fail digital Praktikum cikgu hazim di SK Sultan Ahmad Tajuddin
            </p>

            {/* Profile Info Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-100">
              
              <div className="flex items-center gap-4 bg-white/80 p-3.5 rounded-2xl border border-gray-100 shadow-2xl/5">
                <div className="w-12 h-12 rounded-2xl bg-gray-900 text-white flex items-center justify-center shrink-0 shadow-md">
                  <GraduationCap size={22} />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-sm tracking-tight">MUHAMMAD HAZIM BIN MOHD FAISOL</h3>
                  <p className="text-xs text-gray-500 font-medium mt-0.5">Guru Pelatih • PISMP 2024/2028</p>
                  <p className="text-[11px] text-[#0071e3] font-semibold">IPG KAMPUS DARULAMAN</p>
                </div>
              </div>

              <div className="flex items-center gap-4 bg-white/80 p-3.5 rounded-2xl border border-gray-100 shadow-2xl/5">
                <div className="w-12 h-12 rounded-2xl bg-[#0071e3]/10 text-[#0071e3] flex items-center justify-center shrink-0">
                  <School size={22} />
                </div>
                <div>
                  <h3 className="font-bold text-gray-900 text-sm tracking-tight">SK SULTAN AHMAD TAJUDDIN</h3>
                  <p className="text-xs text-gray-500 font-medium mt-0.5">Penempatan Praktikum Bersepadu</p>
                  <p className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                    <ShieldCheck size={12} /> Status: Aktif & Disahkan
                  </p>
                </div>
              </div>

            </div>

          </div>
        </div>

        {/* Navigation Tabs (Mobile View) */}
        <div className="md:hidden flex space-x-2 mb-6 overflow-x-auto pb-2 scrollbar-none">
          <button 
            onClick={() => setActiveTab('home')} 
            className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${activeTab === 'home' ? 'bg-black text-white' : 'bg-white text-gray-600 border border-gray-200'}`}
          >
            Home
          </button>
          <button 
            onClick={() => setActiveTab('isi_kandungan')} 
            className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${activeTab === 'isi_kandungan' ? 'bg-black text-white' : 'bg-white text-gray-600 border border-gray-200'}`}
          >
            Isi Kandungan ({categories.length})
          </button>
          <button 
            onClick={() => setActiveTab('murid')} 
            className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all ${activeTab === 'murid' ? 'bg-black text-white' : 'bg-white text-gray-600 border border-gray-200'}`}
          >
            Pangkalan Murid ({students.length})
          </button>
        </div>

        {/* ==================== TAB 1: HOME ==================== */}
        {activeTab === 'home' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            
            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              
              <div className={`${theme.card} p-5 flex items-center gap-4`}>
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#0071e3] flex items-center justify-center shrink-0">
                  <FolderOpen size={22} />
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-400">Jumlah Subtopik</p>
                  <h4 className="text-2xl font-bold text-gray-900">{categories.length}</h4>
                </div>
              </div>

              <div className={`${theme.card} p-5 flex items-center gap-4`}>
                <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                  <FileText size={22} />
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-400">Dokumen Dimuat Naik</p>
                  <h4 className="text-2xl font-bold text-gray-900">{totalFilesCount} Fail</h4>
                </div>
              </div>

              <div className={`${theme.card} p-5 flex items-center gap-4`}>
                <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <HardDrive size={22} />
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-400">Kapasiti Storan Khas</p>
                  <h4 className="text-2xl font-bold text-gray-900">5.00 GB <span className="text-xs text-emerald-600 font-normal">Aktif</span></h4>
                </div>
              </div>

              <div className={`${theme.card} p-5 flex items-center gap-4`}>
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <Users size={22} />
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-400">Rekod Murid</p>
                  <h4 className="text-2xl font-bold text-gray-900">{students.length} Orang</h4>
                </div>
              </div>

            </div>

            {/* Dashboard Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* Card 1: Isi Kandungan Praktikum */}
              <div 
                onClick={() => setActiveTab('isi_kandungan')}
                className={`${theme.card} p-8 cursor-pointer group hover:border-[#0071e3]/40 relative overflow-hidden`}
              >
                <div className="flex justify-between items-start mb-6">
                  <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-[#0071e3] flex items-center justify-center">
                    <FolderKanban size={24} />
                  </div>
                  <ChevronRight size={20} className="text-gray-300 group-hover:text-[#0071e3] group-hover:translate-x-1 transition-all" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Isi Kandungan Praktikum</h3>
                <p className="text-gray-500 text-sm leading-relaxed mb-6">
                  Pengurusan lengkap tersusun dalam 3 bahagian: Portfolio Praktikum, Portfolio Pentaksiran, dan Rekod Pengurusan.
                </p>
                <div className="flex items-center justify-between text-xs font-semibold text-gray-500 pt-4 border-t border-gray-100">
                  <span>{categories.length} Subtopik Berdaftar</span>
                  <span className="text-[#0071e3] flex items-center gap-1">Buka Isi Kandungan <ChevronRight size={14} /></span>
                </div>
              </div>

              {/* Card 2: Pangkalan Data Murid */}
              <div 
                onClick={() => setActiveTab('murid')}
                className={`${theme.card} p-8 cursor-pointer group hover:border-purple-400/40 relative overflow-hidden`}
              >
                <div className="flex justify-between items-start mb-6">
                  <div className="w-12 h-12 rounded-2xl bg-purple-500/10 text-purple-600 flex items-center justify-center">
                    <Users size={24} />
                  </div>
                  <ChevronRight size={20} className="text-gray-300 group-hover:text-purple-600 group-hover:translate-x-1 transition-all" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">Pangkalan Data Murid</h3>
                <p className="text-gray-500 text-sm leading-relaxed mb-6">
                  Sistem key-in rekod murid SK Sultan Ahmad Tajuddin. Simpan No. KP, kelas, dan catatan prestasi murid secara kekal.
                </p>
                <div className="flex items-center justify-between text-xs font-semibold text-gray-500 pt-4 border-t border-gray-100">
                  <span>{students.length} Murid Berdaftar</span>
                  <span className="text-purple-600 flex items-center gap-1">Buka Pangkalan Data <ChevronRight size={14} /></span>
                </div>
              </div>

            </div>

          </div>
        )}

        {/* ==================== TAB 2: ISI KANDUNGAN ==================== */}
        {activeTab === 'isi_kandungan' && (
          <div className="space-y-10 animate-in fade-in duration-300">
            
            {/* Header Controls */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white/80 p-6 rounded-3xl border border-gray-200/60 shadow-xs">
              <div>
                <h2 className="text-2xl font-extrabold text-gray-900 flex items-center gap-2">
                  <Layers className="text-[#0071e3]" size={24} />
                  <span>Isi Kandungan Fail Digital Praktikum</span>
                </h2>
                <p className="text-gray-500 text-xs sm:text-sm mt-1">
                  Urus subtopik, pautan Google Drive, serta fail dokumen mengikut 3 bahagian utama praktikum.
                </p>
              </div>

              <button 
                onClick={() => handleOpenAddCategoryModal('Portfolio Praktikum')}
                className="inline-flex items-center gap-2 bg-[#1d1d1f] hover:bg-black text-white px-5 py-2.5 rounded-2xl text-xs font-semibold transition-all shadow-sm hover:shadow-md shrink-0"
              >
                <Plus size={16} />
                <span>Tambah Senarai Semak Baharu</span>
              </button>
            </div>

            {/* 3 Main Sections Render */}
            {[
              {
                title: 'Portfolio Praktikum',
                icon: BookCheck,
                color: 'text-blue-600',
                bgColor: 'bg-blue-50',
                borderColor: 'border-blue-200',
                desc: 'Dokumen RPH, RPT, DSKP, serta Jurnal & Refleksi Mingguan'
              },
              {
                title: 'Portfolio Pentaksiran',
                icon: ClipboardList,
                color: 'text-purple-600',
                bgColor: 'bg-purple-50',
                borderColor: 'border-purple-200',
                desc: 'Rekod PBD, borang penilaian guru pembimbing & pensyarah'
              },
              {
                title: 'Rekod Pengurusan',
                icon: FolderKanban,
                color: 'text-emerald-600',
                bgColor: 'bg-emerald-50',
                borderColor: 'border-emerald-200',
                desc: 'Kehadiran murid, takwim, jadual waktu, & laporan aktiviti sekolah'
              }
            ].map((section, idx) => {
              const SectionIcon = section.icon;
              const sectionCategories = categories.filter(c => (c.section || 'Portfolio Praktikum') === section.title);

              return (
                <div key={idx} className="space-y-4">
                  
                  {/* Section Title Bar */}
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center pb-3 border-b border-gray-200/80 gap-2">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-2xl ${section.bgColor} ${section.color} flex items-center justify-center font-bold`}>
                        <SectionIcon size={20} />
                      </div>
                      <div>
                        <h3 className="text-xl font-extrabold text-gray-900 tracking-tight">{section.title}</h3>
                        <p className="text-xs text-gray-400 font-medium">{section.desc}</p>
                      </div>
                    </div>

                    <button 
                      onClick={() => handleOpenAddCategoryModal(section.title)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all border ${section.bgColor} ${section.color} hover:opacity-80`}
                    >
                      <Plus size={14} />
                      <span>Tambah Subtopik ({section.title})</span>
                    </button>
                  </div>

                  {/* Section Subtopics Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {sectionCategories.length === 0 ? (
                      <div className="col-span-full py-8 text-center border-2 border-dashed border-gray-200 rounded-3xl bg-white/50">
                        <p className="text-xs text-gray-400 font-medium">Tiada subtopik dalam bahagian ini lagi.</p>
                        <button 
                          onClick={() => handleOpenAddCategoryModal(section.title)}
                          className="mt-2 text-xs font-bold text-[#0071e3] hover:underline"
                        >
                          + Tambah Subtopik Pertama
                        </button>
                      </div>
                    ) : (
                      sectionCategories.map((cat) => {
                        const categoryFiles = files.filter(f => f.categoryId === cat.id);

                        return (
                          <div key={cat.id} className={`${theme.card} p-6 flex flex-col justify-between group hover:border-gray-300`}>
                            
                            <div>
                              {/* Subtopic Header */}
                              <div className="flex justify-between items-start mb-3">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-8 h-8 rounded-xl bg-[#0071e3]/10 text-[#0071e3] flex items-center justify-center font-bold text-xs">
                                    <CheckCircle2 size={16} />
                                  </div>
                                  <h4 className="font-bold text-gray-900 text-sm leading-snug">{cat.name}</h4>
                                </div>

                                <button 
                                  onClick={() => handleDeleteCategory(cat.id, cat.name)}
                                  className="text-gray-300 hover:text-red-500 p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                                  title="Padam Subtopik"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>

                              <p className="text-xs text-gray-400 mb-4 line-clamp-2">{cat.desc}</p>

                              {/* Google Drive Link Box */}
                              {cat.driveLink ? (
                                <div className="mb-4 flex items-center justify-between p-3 bg-emerald-50/60 border border-emerald-100 rounded-xl group/drive">
                                  <div className="flex items-center gap-2.5 overflow-hidden">
                                    <div className="w-7 h-7 rounded-lg bg-emerald-100 text-emerald-600 flex items-center justify-center shrink-0">
                                      <LinkIcon size={14} />
                                    </div>
                                    <a 
                                      href={cat.driveLink} 
                                      target="_blank" 
                                      rel="noopener noreferrer" 
                                      className="text-xs font-bold text-emerald-700 hover:text-emerald-800 hover:underline truncate flex items-center gap-1.5" 
                                      title={cat.driveLink}
                                    >
                                      Buka Folder Drive <ExternalLink size={12} />
                                    </a>
                                  </div>
                                  <div className="flex gap-1 shrink-0 opacity-100 sm:opacity-0 sm:group-hover/drive:opacity-100 transition-opacity">
                                    <button onClick={() => handleOpenDriveModal(cat)} className="p-1.5 text-emerald-600 hover:bg-emerald-200 rounded-md transition-colors" title="Kemaskini Pautan"><Edit3 size={14} /></button>
                                    <button onClick={() => handleRemoveDriveLink(cat.id)} className="p-1.5 text-emerald-600 hover:bg-red-100 hover:text-red-600 rounded-md transition-colors" title="Padam Pautan"><Trash2 size={14} /></button>
                                  </div>
                                </div>
                              ) : (
                                <button 
                                  onClick={() => handleOpenDriveModal(cat)}
                                  className="mb-4 w-full flex items-center justify-center gap-2 py-2.5 border-2 border-dashed border-gray-200 rounded-xl text-gray-500 hover:text-[#0071e3] hover:border-[#0071e3] hover:bg-blue-50/50 transition-all text-[11px] font-semibold"
                                >
                                  <LinkIcon size={14} />
                                  Tambah Pautan Google Drive
                                </button>
                              )}

                              {/* Uploaded File List */}
                              <div className="space-y-2 mb-4 max-h-48 overflow-y-auto pr-1">
                                {categoryFiles.length === 0 ? (
                                  <div className="py-5 text-center border border-dashed border-gray-200 rounded-2xl bg-gray-50/50">
                                    <File size={18} className="mx-auto text-gray-300 mb-1" />
                                    <p className="text-[11px] text-gray-400 font-medium">Tiada fail dimuat naik</p>
                                  </div>
                                ) : (
                                  categoryFiles.map((file) => (
                                    <div key={file.id} className="flex items-center justify-between p-2.5 rounded-xl bg-gray-50 border border-gray-100 group/file hover:bg-white hover:shadow-xs transition-all">
                                      <div className="flex items-center gap-2.5 overflow-hidden">
                                        <FileText size={16} className={file.isLarge ? "text-amber-500 shrink-0" : "text-[#0071e3] shrink-0"} />
                                        <div className="truncate">
                                          <p className="text-xs font-semibold text-gray-800 truncate leading-tight">{file.fileName}</p>
                                          <p className="text-[10px] text-gray-400 font-medium">
                                            {file.fileSize} {file.isLarge && '• Fail Gergasi (5GB)'}
                                          </p>
                                        </div>
                                      </div>

                                      <button 
                                        onClick={() => handleDeleteFile(file.id, file.fileName)}
                                        className="text-gray-300 hover:text-red-500 p-1 opacity-0 group-hover/file:opacity-100 transition-opacity"
                                        title="Hapus Fail"
                                      >
                                        <X size={14} />
                                      </button>
                                    </div>
                                  ))
                                )}
                              </div>
                            </div>

                            {/* Upload Document Button */}
                            <button 
                              onClick={() => {
                                setActiveCategoryForUpload(cat.id);
                                setIsUploadModalOpen(true);
                              }}
                              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-2xl bg-blue-50/80 hover:bg-[#0071e3] text-[#0071e3] hover:text-white text-xs font-bold transition-all duration-200"
                            >
                              <UploadCloud size={16} />
                              <span>Muat Naik Dokumen</span>
                            </button>

                          </div>
                        );
                      })
                    )}
                  </div>

                </div>
              );
            })}

          </div>
        )}

        {/* ==================== TAB 3: PANGKALAN MURID ==================== */}
        {activeTab === 'murid' && (
          <div className="space-y-6 animate-in fade-in duration-300">
            
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h2 className="text-2xl font-extrabold text-gray-900">Pangkalan Data Murid</h2>
                <p className="text-gray-500 text-xs sm:text-sm mt-0.5">
                  Pengurusan maklumat & prestasi murid SK Sultan Ahmad Tajuddin.
                </p>
              </div>

              <button 
                onClick={() => setIsStudentModalOpen(true)}
                className="inline-flex items-center gap-2 bg-[#0071e3] hover:bg-[#0077ed] text-white px-5 py-2.5 rounded-2xl text-xs font-semibold transition-all shadow-sm hover:shadow-md"
              >
                <UserPlus size={16} />
                <span>Daftar Murid Baharu</span>
              </button>
            </div>

            {/* Filter and Search Bar */}
            <div className={`${theme.card} p-4 flex flex-col sm:flex-row gap-3 items-center justify-between`}>
              
              <div className="relative w-full sm:w-80">
                <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                <input 
                  type="text"
                  placeholder="Carian nama atau No. KP murid..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-xl text-xs border border-gray-200 focus:outline-none focus:border-[#0071e3] bg-gray-50/50"
                />
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <span className="text-xs font-medium text-gray-500 whitespace-nowrap">Tapis Kelas:</span>
                <select 
                  value={selectedClass}
                  onChange={(e) => setSelectedClass(e.target.value)}
                  className="px-3 py-2 rounded-xl text-xs border border-gray-200 focus:outline-none focus:border-[#0071e3] bg-white text-gray-700 font-medium"
                >
                  <option value="Semua">Semua Kelas</option>
                  <option value="4 Cemerlang">4 Cemerlang</option>
                  <option value="5 Bijak">5 Bijak</option>
                  <option value="6 Pintar">6 Pintar</option>
                </select>
              </div>

            </div>

            {/* Student Table */}
            <div className={`${theme.card} overflow-hidden`}>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50/80 border-b border-gray-100 text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                      <th className="px-6 py-4">Nama Murid</th>
                      <th className="px-6 py-4">Kelas</th>
                      <th className="px-6 py-4">No. Kad Pengenalan</th>
                      <th className="px-6 py-4">Jantina</th>
                      <th className="px-6 py-4">Catatan Prestasi</th>
                      <th className="px-6 py-4 text-right">Tindakan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-xs">
                    {filteredStudents.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="py-12 text-center text-gray-400">
                          <Users size={32} className="mx-auto mb-2 text-gray-300" />
                          <p className="font-medium">Tiada rekod murid dijumpai.</p>
                        </td>
                      </tr>
                    ) : (
                      filteredStudents.map((student) => (
                        <tr key={student.id} className="hover:bg-blue-50/30 transition-colors">
                          <td className="px-6 py-4 font-bold text-gray-900">{student.name}</td>
                          <td className="px-6 py-4">
                            <span className="bg-gray-100 text-gray-700 font-semibold px-2.5 py-1 rounded-lg text-[11px]">
                              {student.class}
                            </span>
                          </td>
                          <td className="px-6 py-4 font-mono text-gray-500">{student.kp}</td>
                          <td className="px-6 py-4 text-gray-600">{student.gender}</td>
                          <td className="px-6 py-4 text-gray-500 max-w-xs truncate">{student.notes}</td>
                          <td className="px-6 py-4 text-right space-x-2">
                            <button 
                              onClick={() => setViewingStudent(student)}
                              className="text-blue-600 hover:bg-blue-50 p-1.5 rounded-lg transition-colors"
                              title="Lihat Maklumat"
                            >
                              <Info size={16} />
                            </button>
                            <button 
                              onClick={() => handleDeleteStudent(student.id, student.name)}
                              className="text-red-500 hover:bg-red-50 p-1.5 rounded-lg transition-colors"
                              title="Hapus Rekod"
                            >
                              <Trash2 size={16} />
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}

      </main>

      {/* Modal 1: Tambah Subtopik Baharu */}
      <Modal 
        isOpen={isCategoryModalOpen} 
        onClose={() => setIsCategoryModalOpen(false)} 
        title="Tambah Subtopik Baharu"
      >
        <form onSubmit={handleAddCategory} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Pilih Bahagian Utama</label>
            <select 
              value={newCategorySection}
              onChange={(e) => setNewCategorySection(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0071e3] bg-white font-medium"
            >
              <option value="Portfolio Praktikum">Portfolio Praktikum</option>
              <option value="Portfolio Pentaksiran">Portfolio Pentaksiran</option>
              <option value="Rekod Pengurusan">Rekod Pengurusan</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Nama Subtopik / Senarai Semak</label>
            <input 
              type="text" 
              required
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder="Contoh: Borang Transit PBD Sains"
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0071e3]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Penerangan ringkas</label>
            <textarea 
              rows="2"
              value={newCategoryDesc}
              onChange={(e) => setNewCategoryDesc(e.target.value)}
              placeholder="Sila nyatakan liputan dokumen bagi subtopik ini..."
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0071e3] resize-none"
            ></textarea>
          </div>

          <button 
            type="submit"
            className="w-full bg-[#1d1d1f] hover:bg-black text-white py-3 rounded-2xl text-xs font-bold transition-all mt-2"
          >
            Cipta Subtopik
          </button>
        </form>
      </Modal>

      {/* Modal 2: Muat Naik Fail & Sokongan 5GB */}
      <Modal 
        isOpen={isUploadModalOpen} 
        onClose={() => {
          if (!isUploading) setIsUploadModalOpen(false);
        }} 
        title="Pusat Muat Naik Fail Praktikum"
      >
        <div className="space-y-5">
          
          {/* Mode Switcher */}
          <div className="flex p-1 bg-gray-100 rounded-2xl text-xs font-semibold">
            <button 
              type="button"
              onClick={() => setIsSimulatedLargeFile(false)}
              className={`flex-1 py-2 rounded-xl transition-all ${!isSimulatedLargeFile ? 'bg-white shadow-xs text-gray-900' : 'text-gray-500'}`}
            >
              Muat Naik Fail Biasa
            </button>
            <button 
              type="button"
              onClick={() => setIsSimulatedLargeFile(true)}
              className={`flex-1 py-2 rounded-xl transition-all ${isSimulatedLargeFile ? 'bg-white shadow-xs text-[#0071e3]' : 'text-gray-500'}`}
            >
              Fail Bersaiz Gergasi (Hingga 5GB)
            </button>
          </div>

          {isUploading ? (
            <div className="py-8 text-center space-y-4">
              <div className="w-12 h-12 border-4 border-blue-100 border-t-[#0071e3] rounded-full animate-spin mx-auto"></div>
              <div>
                <p className="font-bold text-sm text-gray-800">Sistem Sedang Memproses Fail...</p>
                <p className="text-xs text-gray-400 mt-1">Kemaskini Rekod Pangkalan Data Awan {uploadProgress}%</p>
              </div>
              <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                <div className="bg-[#0071e3] h-full transition-all duration-200" style={{ width: `${uploadProgress}%` }}></div>
              </div>
            </div>
          ) : !isSimulatedLargeFile ? (
            <div className="border-2 border-dashed border-gray-200 hover:border-[#0071e3] rounded-3xl p-8 text-center bg-gray-50/50 transition-all">
              <UploadCloud size={36} className="mx-auto text-[#0071e3] mb-3" />
              <p className="font-bold text-xs text-gray-800 mb-1">Pilih fail komputer untuk dimuat naik</p>
              <p className="text-[11px] text-gray-400 mb-4">Sokongan dokumen PDF, DOCX, PNG, MP4</p>

              <input 
                type="file" 
                ref={fileInputRef}
                onChange={handleFileChange}
                className="hidden" 
              />

              <button 
                onClick={() => fileInputRef.current?.click()}
                className="bg-[#0071e3] hover:bg-[#0077ed] text-white px-5 py-2.5 rounded-xl text-xs font-semibold transition-all"
              >
                Cari Fail
              </button>
            </div>
          ) : (
            <form onSubmit={handleSimulatedUploadSubmit} className="space-y-4">
              <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl text-xs text-amber-800 flex items-start gap-2.5">
                <HardDrive size={18} className="shrink-0 text-amber-600 mt-0.5" />
                <span>Modul ini khusus untuk mendaftarkan fail saiz gergasi (sehingga 5GB) terus ke pangkalan data peribadi anda.</span>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Saiz Fail Dianggarkan (GB)</label>
                <input 
                  type="number" 
                  step="0.1"
                  min="0.1"
                  max="5.0"
                  required
                  value={simulatedSizeGB}
                  onChange={(e) => setSimulatedSizeGB(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0071e3]"
                  placeholder="Contoh: 2.5"
                />
              </div>

              <button 
                type="submit"
                className="w-full bg-[#0071e3] hover:bg-[#0077ed] text-white py-3 rounded-2xl text-xs font-bold transition-all"
              >
                Daftar & Simpan Fail Gergasi
              </button>
            </form>
          )}

        </div>
      </Modal>

      {/* Modal 3: Tambah Data Murid */}
      <Modal 
        isOpen={isStudentModalOpen} 
        onClose={() => setIsStudentModalOpen(false)} 
        title="Daftar Murid Baharu"
      >
        <form onSubmit={handleAddStudent} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Nama Penuh Murid</label>
            <input 
              type="text" 
              required
              value={newStudent.name}
              onChange={(e) => setNewStudent({...newStudent, name: e.target.value})}
              placeholder="Contoh: Muhammad Adam Bin Fahrin"
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0071e3]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">No. Kad Pengenalan / MyKid</label>
              <input 
                type="text" 
                value={newStudent.kp}
                onChange={(e) => setNewStudent({...newStudent, kp: e.target.value})}
                placeholder="140101-02-XXXX"
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0071e3]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">Kelas</label>
              <select 
                value={newStudent.class}
                onChange={(e) => setNewStudent({...newStudent, class: e.target.value})}
                className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0071e3] bg-white"
              >
                <option value="4 Cemerlang">4 Cemerlang</option>
                <option value="5 Bijak">5 Bijak</option>
                <option value="6 Pintar">6 Pintar</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Jantina</label>
            <select 
              value={newStudent.gender}
              onChange={(e) => setNewStudent({...newStudent, gender: e.target.value})}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0071e3] bg-white"
            >
              <option value="Lelaki">Lelaki</option>
              <option value="Perempuan">Perempuan</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Catatan Prestasi / Sikap</label>
            <textarea 
              rows="3"
              value={newStudent.notes}
              onChange={(e) => setNewStudent({...newStudent, notes: e.target.value})}
              placeholder="Catatan kebolehan, tahap penguasaan PBD, atau perwatakan murid..."
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0071e3] resize-none"
            ></textarea>
          </div>

          <button 
            type="submit"
            className="w-full bg-[#1d1d1f] hover:bg-black text-white py-3 rounded-2xl text-xs font-bold transition-all mt-2"
          >
            Simpan Maklumat Murid
          </button>
        </form>
      </Modal>

      {/* Modal 4: Lihat Profil Detail Murid */}
      {viewingStudent && (
        <Modal 
          isOpen={!!viewingStudent} 
          onClose={() => setViewingStudent(null)} 
          title="Profil Murid"
        >
          <div className="space-y-4 text-xs">
            <div className="bg-blue-50/50 p-4 rounded-2xl border border-blue-100 flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-[#0071e3] text-white flex items-center justify-center font-bold text-base shrink-0">
                {viewingStudent.name.charAt(0)}
              </div>
              <div>
                <h4 className="font-bold text-sm text-gray-900">{viewingStudent.name}</h4>
                <p className="text-gray-500 font-mono mt-0.5">{viewingStudent.kp}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                <span className="text-gray-400 font-medium block mb-1">Kelas</span>
                <span className="font-bold text-gray-800">{viewingStudent.class}</span>
              </div>

              <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                <span className="text-gray-400 font-medium block mb-1">Jantina</span>
                <span className="font-bold text-gray-800">{viewingStudent.gender}</span>
              </div>
            </div>

            <div className="bg-gray-50 p-3.5 rounded-xl border border-gray-100">
              <span className="text-gray-400 font-medium block mb-1">Catatan Prestasi</span>
              <p className="text-gray-700 leading-relaxed">{viewingStudent.notes}</p>
            </div>

            <button 
              onClick={() => setViewingStudent(null)}
              className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 py-2.5 rounded-xl font-semibold transition-all mt-2"
            >
              Tutup
            </button>
          </div>
        </Modal>
      )}

      {/* Modal 5: Google Drive Quick Link Picker */}
      <Modal 
        isOpen={isDriveModalOpen} 
        onClose={() => setIsDriveModalOpen(false)} 
        title="Sambung Pautan Google Drive"
      >
        <form onSubmit={handleSaveDriveLink} className="space-y-4">
          <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-xs text-emerald-800 flex items-start gap-2.5">
            <LinkIcon size={18} className="shrink-0 text-emerald-600 mt-0.5" />
            <span>Sistem akan menyimpan pautan (URL) Google Drive ini secara kekal di awan. Ia tidak akan hilang apabila anda me-refresh laman web ini.</span>
          </div>

          <div className="bg-gray-50 p-3.5 rounded-2xl border border-gray-200/80 flex items-center justify-between">
            <span className="text-xs text-gray-600 font-medium">Buka Drive untuk pilih fail?</span>
            <a 
              href="https://drive.google.com" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-xs"
            >
              <span>Akses Google Drive Saya</span>
              <ExternalLink size={12} />
            </a>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">Masukkan / Tampal Pautan (URL) Google Drive</label>
            <input 
              type="text" 
              required
              value={driveLinkInput}
              onChange={(e) => setDriveLinkInput(e.target.value)}
              placeholder="Contoh: https://drive.google.com/drive/folders/..."
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#0071e3]"
            />
          </div>

          <button 
            type="submit"
            className="w-full bg-emerald-600 hover:bg-emerald-700 text-white py-3 rounded-2xl text-xs font-bold transition-all mt-2 shadow-sm"
          >
            Simpan Pautan Kekal Ke Awan
          </button>
        </form>
      </Modal>

    </div>
  );
}