import React, { useState, useEffect } from 'react';
import { collection, addDoc, updateDoc, deleteDoc, doc, getDocs, query, orderBy, serverTimestamp, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { COURSES } from '../constants';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  X, 
  Phone, 
  BookOpen, 
  Calendar, 
  MapPin, 
  Grid, 
  List, 
  MessageCircle, 
  Eye,
  ChevronLeft,
  ChevronRight,
  Filter,
  Cake,
  Megaphone,
  CreditCard,
  UserCheck
} from 'lucide-react';

interface Student {
  id: string;
  name: string;
  mobile: string;
  dob: string;
  village: string;
  course: string;
  referralName: string;
  totalFees: number;
  paidFees: number;
  pendingFees: number;
  installmentAmount: number;
  dueDate: string;
  admissionDate: string;
  address: string;
  photoUrl?: string;
  createdAt?: any;
}

// Preset avatars to simulate actual Student Photos
const PRESET_AVATARS = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=120&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=120&auto=format&fit=crop&q=80"
];

export default function Students() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  
  // Installment History of selected student
  const [installments, setInstallments] = useState<any[]>([]);

  // Filtering & View Mode State
  const [viewMode, setViewMode] = useState<'list' | 'list'>('list'); // Default to list table but support toggle
  const [activeToggle, setActiveToggle] = useState<'list' | 'card'>('list');
  const [searchTerm, setSearchTerm] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [villageFilter, setVillageFilter] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Form Data including prompt attributes
  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    dob: '',
    village: '',
    course: '',
    referralName: '',
    totalFees: 5000,
    paidFees: 0,
    installmentAmount: 2500,
    dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    admissionDate: new Date().toISOString().split('T')[0],
    address: '',
    photoUrl: PRESET_AVATARS[0]
  });

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchStudents();
  }, []);

  async function fetchStudents() {
    setLoading(true);
    try {
      const q = query(collection(db, "students"), orderBy("createdAt", "desc"));
      const snap = await getDocs(q);
      const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Student));
      setStudents(list);
    } catch (err) {
      console.error("Error fetching students:", err);
    } finally {
      setLoading(false);
    }
  }

  // Fetch payments to construct Fees Summary Installment History during "View Profile"
  async function fetchInstallments(studentId: string) {
    try {
      const snap = await getDocs(collection(db, "payments"));
      const list: any[] = [];
      snap.forEach(doc => {
        const data = doc.data();
        if (data.studentId === studentId) {
          list.push({ id: doc.id, ...data });
        }
      });
      // Sort payments by date chronologically
      list.sort((a, b) => {
        const t1 = a.date?.toDate ? a.date.toDate() : new Date(a.date);
        const t2 = b.date?.toDate ? b.date.toDate() : new Date(b.date);
        return t1 - t2;
      });
      setInstallments(list);
    } catch (err) {
      console.error("Error loading installments:", err);
    }
  }

  useEffect(() => {
    if (selectedStudent) {
      fetchInstallments(selectedStudent.id);
    }
  }, [selectedStudent]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const pendingFees = formData.totalFees - formData.paidFees;
    
    // Ensure accurate photo setting
    const randomIdx = Math.floor(Math.random() * PRESET_AVATARS.length);
    const payload = {
      ...formData,
      pendingFees,
      photoUrl: formData.photoUrl || PRESET_AVATARS[randomIdx],
      updatedAt: serverTimestamp()
    };

    try {
      if (editingStudent) {
        await updateDoc(doc(db, "students", editingStudent.id), payload);
        alert("Student record updated successfully!");
      } else {
        const studentRef = await addDoc(collection(db, "students"), {
          ...payload,
          createdAt: serverTimestamp()
        });

        // Trigger welcome notification
        try {
          const welcomeMsg = `Dear ${formData.name}, Welcome to DIPs Computers. Admission to ${formData.course} is confirmed! Paid: ₹${formData.paidFees}, Total: ₹${formData.totalFees}.`;
          const mobileStr = String(formData.mobile || '').trim();
          const smsRes = await fetch('/api/sms/send', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              mobile: mobileStr,
              message: welcomeMsg
            })
          });
          if (mobileStr.length >= 10) {
            await addDoc(collection(db, "sms_logs"), {
              studentId: studentRef.id,
              studentName: formData.name,
              mobile: mobileStr,
              message: welcomeMsg,
              type: 'Admission',
              status: smsRes.ok ? 'success' : 'failed',
              timestamp: serverTimestamp()
            });
          }
        } catch (smsErr) {
          console.error("SMS welcome failed", smsErr);
        }

        alert("Student registered successfully!");
      }

      setIsModalOpen(false);
      resetForm();
      setEditingStudent(null);
      fetchStudents();
    } catch (err) {
      console.error(err);
      alert("Error saving student record.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Are you sure you want to permanently delete this student record? This cannot be undone.")) {
      try {
        await deleteDoc(doc(db, "students", id));
        fetchStudents();
        if (selectedStudent?.id === id) {
          setIsProfileOpen(false);
        }
      } catch (err) {
        console.error("Error deleting student:", err);
      }
    }
  };

  const resetForm = () => {
    // Generate random avatar as default for entry
    const randomPhoto = PRESET_AVATARS[Math.floor(Math.random() * PRESET_AVATARS.length)];
    setFormData({
      name: '',
      mobile: '',
      dob: '',
      village: '',
      course: '',
      referralName: '',
      totalFees: 5000,
      paidFees: 0,
      installmentAmount: 2500,
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      admissionDate: new Date().toISOString().split('T')[0],
      address: '',
      photoUrl: randomPhoto
    });
    setEditingStudent(null);
  };

  const sendWhatsApp = (student: Student, type: 'confirm' | 'reminder' | 'receipt' | 'details') => {
    let msgText = '';
    const instituteMobile = '9049102035';
    
    if (type === 'confirm') {
      msgText = `🌟 *Admission Confirmation* 🌟\n\nDear *${student.name}*,\nYour admission for the *${student.course}* course at *DIPs Computers* is confirmed!\n\nDetails:\n- Course: ${student.course}\n- Total Fees: ₹${student.totalFees}\n- Paid Amount: ₹${student.paidFees}\n- Balance Due: ₹${student.pendingFees}\n- Next Installment: ₹${student.installmentAmount} due on ${student.dueDate || 'N/A'}\n\nWe are excited to guide you in your technical learning journey!\n\n_DIPs Computers, Near Bank of Maharashtra, Shirpur Jain_`;
    } else if (type === 'reminder') {
      msgText = `⚠️ *Pending Fees Reminder* ⚠️\n\nDear *${student.name}*,\nThis is a friendly reminder that your fees balance for *${student.course}* is *₹${student.pendingFees}*.\n\nNext installment due amount: *₹${student.installmentAmount}* on or before *${student.dueDate || 'N/A'}*.\n\nPlease complete your payments by date. Thank you!\n\n_DIPs Computers, Shirpur Jain_\n📞 9049102035 / 9404274235`;
    } else if (type === 'receipt') {
      msgText = `🧾 *Fees Receipt Confirmation* 🧾\n\nDear *${student.name}*,\nWe have successfully received your latest installment payment for *${student.course}*.\n\nSummary:\n- Paid Till Now: ₹${student.paidFees}\n- Remaining Due Balance: ₹${student.pendingFees}\n\nThank you for choosing DIPs!\n\n_DIPs Computers, Yeole Complex, Shirpur_`;
    } else {
      msgText = `ℹ️ *Course Syllabus details* ℹ️\n\nVisit DIPs Computers near Bank of Maharashtra, Shirpur Jain to check our dynamic modules for *${student.course}*. Practical slots with ISO certificates!\n\nContact: ${instituteMobile}\nWebsite: www.dipscomputers.com`;
    }

    const cleanMobile = student.mobile.trim().replace(/\D/g, '');
    const mobileWithCountry = cleanMobile.startsWith('91') ? cleanMobile : `91${cleanMobile}`;
    const url = `https://wa.me/${mobileWithCountry}?text=${encodeURIComponent(msgText)}`;
    window.open(url, '_blank');
  };

  const uniqueVillages = Array.from(new Set(students.map(s => s.village).filter(Boolean)));

  // Filter & Page count logic
  const filteredStudents = students.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          s.mobile.includes(searchTerm) || 
                          (s.village && s.village.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCourse = courseFilter === '' || s.course === courseFilter;
    const matchesVillage = villageFilter === '' || s.village === villageFilter;
    return matchesSearch && matchesCourse && matchesVillage;
  });

  const totalItems = filteredStudents.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentStudents = filteredStudents.slice(indexOfFirstItem, indexOfLastItem);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 px-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-850 tracking-tight">Active Students Dossier</h1>
          <p className="text-slate-500 mt-1 text-sm">Register new admissions, track installments, and audit active student profiles.</p>
        </div>
        <button
          onClick={() => { resetForm(); setIsModalOpen(true); }}
          className="flex items-center gap-2 bg-rose-600 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-rose-500 transition-all shadow-md shadow-rose-600/10 active:scale-95 group text-sm"
        >
          <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform duration-200" />
          Add New Student
        </button>
      </div>

      {/* Filter and Switch Toolbar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center bg-surface p-4 rounded-2xl border border-border-subtle shadow-sm">
        <div className="lg:col-span-5 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary w-5 h-5" />
          <input
            type="text"
            placeholder="Search students by name, email, mobile..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            className="w-full pl-12 pr-4 py-3 bg-bg border border-border-subtle rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent text-text-primary"
          />
        </div>

        <div className="lg:col-span-3">
          <div className="flex items-center gap-2">
            <Filter className="w-4 h-4 text-text-secondary" />
            <select
              value={courseFilter}
              onChange={(e) => { setCourseFilter(e.target.value); setCurrentPage(1); }}
              className="w-full px-3 py-2.5 bg-bg border border-border-subtle rounded-xl text-sm focus:ring-2 focus:ring-accent text-text-primary"
            >
              <option value="">All Courses</option>
              {COURSES.map(course => (
                <option key={course} value={course}>{course}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="lg:col-span-2">
          <select
            value={villageFilter}
            onChange={(e) => { setVillageFilter(e.target.value); setCurrentPage(1); }}
            className="w-full px-3 py-2.5 bg-bg border border-border-subtle rounded-xl text-sm focus:ring-2 focus:ring-accent text-text-primary"
          >
            <option value="">All Villages</option>
            {uniqueVillages.map(v => (
              <option key={v} value={v}>{v}</option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2 flex justify-end gap-2 border-t lg:border-t-0 border-border-subtle pt-3 lg:pt-0">
          <button
            onClick={() => setActiveToggle('card')}
            className={`p-2.5 rounded-xl transition-all ${activeToggle === 'card' ? 'bg-rose-600 text-white shadow-md shadow-rose-600/10 font-bold' : 'bg-slate-100 text-slate-500 hover:text-slate-800'}`}
            title="Card View (गुच्छ)"
          >
            <Grid className="w-4.5 h-4.5" />
          </button>
          <button
            onClick={() => setActiveToggle('list')}
            className={`p-2.5 rounded-xl transition-all ${activeToggle === 'list' ? 'bg-rose-600 text-white shadow-md shadow-rose-600/10 font-bold' : 'bg-slate-100 text-slate-500 hover:text-slate-800'}`}
            title="List View (यादी)"
          >
            <List className="w-4.5 h-4.5" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center min-h-[300px]">
          <div className="w-10 h-10 border-4 border-accent border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <>
          <AnimatePresence mode="wait">
            {activeToggle === 'list' ? (
              // List Representation Mode
              <motion.div
                key="list"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-surface rounded-2xl border border-border-subtle shadow-sm overflow-hidden"
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="bg-surface-light border-b border-border-subtle text-xs font-black uppercase tracking-wider text-text-secondary">
                        <th className="px-6 py-4">student photo</th>
                        <th className="px-6 py-4">Students Name</th>
                        <th className="px-6 py-4">Contact</th>
                        <th className="px-6 py-4">Village</th>
                        <th className="px-6 py-4">Course</th>
                        <th className="px-6 py-4">Balance</th>
                        <th className="px-6 py-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle text-sm">
                      {currentStudents.map((stud) => (
                        <tr key={stud.id} className="hover:bg-surface-light/40 transition-colors group">
                          <td className="px-6 py-4">
                            <img
                              src={stud.photoUrl || PRESET_AVATARS[0]}
                              alt=""
                              className="w-10 h-10 rounded-full object-cover border-2 border-white/10 shadow-sm"
                              referrerPolicy="no-referrer"
                            />
                          </td>
                          <td className="px-6 py-4 font-bold text-text-primary">
                            {stud.name}
                          </td>
                          <td className="px-6 py-4 text-text-secondary font-medium font-mono">
                            {stud.mobile}
                          </td>
                          <td className="px-6 py-4 text-text-secondary">
                            {stud.village || stud.address || 'Shirpur'}
                          </td>
                          <td className="px-6 py-4">
                            <span className="bg-accent/10 text-accent font-black text-xs px-3 py-1 rounded-full border border-accent/10">
                              {stud.course}
                            </span>
                          </td>
                          <td className="px-6 py-4 font-bold">
                            {stud.pendingFees > 0 ? (
                              <span className="text-rose-400 font-mono">₹{stud.pendingFees.toLocaleString()}</span>
                            ) : (
                              <span className="text-emerald-400 font-mono">Paid</span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5 ml-auto">
                              <button
                                onClick={() => { setSelectedStudent(stud); setIsProfileOpen(true); }}
                                className="p-2 flex items-center justify-center text-blue-600 border border-blue-200 bg-white hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                                title="View Admission Profile (पहा)"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => { setEditingStudent(stud); setFormData({
                                  name: stud.name,
                                  mobile: stud.mobile,
                                  dob: stud.dob,
                                  village: stud.village,
                                  course: stud.course,
                                  referralName: stud.referralName || '',
                                  totalFees: stud.totalFees,
                                  paidFees: stud.paidFees,
                                  installmentAmount: stud.installmentAmount,
                                  dueDate: stud.dueDate,
                                  admissionDate: stud.admissionDate,
                                  address: stud.address || '',
                                  photoUrl: stud.photoUrl || PRESET_AVATARS[0]
                                }); setIsModalOpen(true); }}
                                className="p-2 flex items-center justify-center text-amber-500 border border-amber-200 bg-white hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                                title="Edit Entry (सुधार करा)"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(stud.id)}
                                className="p-2 flex items-center justify-center text-red-500 border border-red-200 bg-white hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                                title="Delete Entry (हटवा)"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {filteredStudents.length === 0 && (
                    <div className="p-12 text-center text-text-secondary italic">No students matched your search criteria.</div>
                  )}
                </div>
              </motion.div>
            ) : (
              // Card View (गुच्छ) View
              <motion.div
                key="card"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
              >
                {currentStudents.map((stud) => (
                  <motion.div
                    whileHover={{ y: -4 }}
                    key={stud.id}
                    className="bg-surface p-6 rounded-3xl border border-border-subtle hover:border-accent/30 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex justify-between items-start mb-4">
                        <img
                          src={stud.photoUrl || PRESET_AVATARS[0]}
                          alt=""
                          className="w-16 h-16 rounded-2xl object-cover border-4 border-white/5 shadow-md"
                          referrerPolicy="no-referrer"
                        />
                        <span className="bg-accent/10 text-accent text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border border-accent/10">
                          {stud.course}
                        </span>
                      </div>

                      <h3 className="font-bold text-text-primary text-base truncate mb-1">{stud.name}</h3>
                      <p className="text-xs text-text-secondary mb-4 font-mono">{stud.mobile}</p>

                      <div className="space-y-2 mb-6 text-xs text-text-secondary">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 text-accent shrink-0" />
                          <span className="truncate">{stud.village || 'Shirpur'}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="w-3.5 h-3.5 text-accent shrink-0" />
                          <span>Joined: {stud.admissionDate}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <CreditCard className="w-3.5 h-3.5 text-accent shrink-0" />
                          <span className="font-bold">Pending: <span className={stud.pendingFees > 0 ? 'text-rose-400' : 'text-emerald-400'}>₹{stud.pendingFees}</span></span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 mt-2">
                      <button
                        onClick={() => { setSelectedStudent(stud); setIsProfileOpen(true); }}
                        className="flex-1 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900 font-bold text-xs transition-all flex items-center justify-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5" /> पहा (View) Profile
                      </button>
                      <button
                        onClick={() => { setEditingStudent(stud); setFormData({
                          name: stud.name,
                          mobile: stud.mobile,
                          dob: stud.dob,
                          village: stud.village,
                          course: stud.course,
                          referralName: stud.referralName || '',
                          totalFees: stud.totalFees,
                          paidFees: stud.paidFees,
                          installmentAmount: stud.installmentAmount,
                          dueDate: stud.dueDate,
                          admissionDate: stud.admissionDate,
                          address: stud.address || '',
                          photoUrl: stud.photoUrl || PRESET_AVATARS[0]
                        }); setIsModalOpen(true); }}
                        className="p-2 text-amber-500 border border-amber-200 bg-white hover:bg-amber-50 rounded-xl transition-colors cursor-pointer"
                        title="수दार करा (Edit)"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(stud.id)}
                        className="p-2 text-red-500 border border-red-200 bg-white hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                        title="हटवा (Delete)"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between bg-surface px-6 py-4 rounded-xl border border-border-subtle mt-4">
              <span className="text-sm text-text-secondary font-medium">
                Showing <span className="font-bold text-text-primary">{indexOfFirstItem + 1}</span> to <span className="font-bold text-text-primary">{Math.min(indexOfLastItem, totalItems)}</span> of <span className="font-bold text-text-primary">{totalItems}</span> students
              </span>
              <div className="flex gap-2">
                <button
                  disabled={currentPage === 1}
                  onClick={() => handlePageChange(currentPage - 1)}
                  className="p-2 bg-surface-light hover:bg-surface border border-border-subtle rounded-xl text-text-secondary hover:text-text-primary disabled:opacity-40 transition-colors"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                {Array.from({ length: totalPages }).map((_, i) => (
                  <button
                    key={i}
                    onClick={() => handlePageChange(i + 1)}
                    className={`w-9 h-9 rounded-xl font-bold transition-all ${currentPage === i + 1 ? 'bg-accent text-black font-black' : 'bg-surface-light border border-border-subtle text-text-secondary'}`}
                  >
                    {i + 1}
                  </button>
                ))}
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => handlePageChange(currentPage + 1)}
                  className="p-2 bg-surface-light hover:bg-surface border border-border-subtle rounded-xl text-text-secondary hover:text-text-primary disabled:opacity-40 transition-colors"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Register/Edit Add Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-surface border border-border-subtle rounded-3xl w-full max-w-4xl max-h-[92vh] shadow-2xl relative flex flex-col overflow-hidden text-text-primary"
            >
              <div className="flex items-center justify-between p-6 border-b border-border-subtle bg-surface-light shrink-0">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-accent text-black flex items-center justify-center">
                    <UserCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-xl font-black">
                      {editingStudent ? 'Edit Student Details' : 'Register New Student Admission'}
                    </h2>
                    <p className="text-[10px] text-accent font-bold uppercase tracking-widest mt-0.5">DIPS COMPUTERS EDUCATION</p>
                  </div>
                </div>
                <button onClick={() => { setIsModalOpen(false); resetForm(); }} className="p-2 hover:bg-white/10 rounded-full transition-colors text-text-secondary">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
                <div className="p-8 space-y-6 overflow-y-auto">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    
                    {/* Column 1: Personal info */}
                    <div className="space-y-4">
                      <h3 className="text-xs font-black uppercase tracking-wider text-accent border-b border-border-subtle pb-2">Student Particulars</h3>
                      
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-text-secondary">Students Name Full</label>
                        <input required type="text" value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full px-4 py-2.5 bg-bg border border-border-subtle rounded-xl text-sm focus:ring-1 focus:ring-accent outline-none text-text-primary" placeholder="Full name of student" />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-text-secondary">Mobile Number (WhatsApp)</label>
                        <input required type="text" value={formData.mobile} onChange={e => setFormData({...formData, mobile: e.target.value})} className="w-full px-4 py-2.5 bg-bg border border-border-subtle rounded-xl text-sm focus:ring-1 focus:ring-accent outline-none text-text-primary" placeholder="10 Digit Number" />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-text-secondary">Date of Birth</label>
                        <input required type="date" value={formData.dob} onChange={e => setFormData({...formData, dob: e.target.value})} className="w-full px-4 py-2.5 bg-bg border border-border-subtle rounded-xl text-sm focus:ring-1 focus:ring-accent outline-none text-text-primary" />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-text-secondary">Village / Town</label>
                        <input required type="text" value={formData.village} onChange={e => setFormData({...formData, village: e.target.value})} className="w-full px-4 py-2.5 bg-bg border border-border-subtle rounded-xl text-sm focus:ring-1 focus:ring-accent outline-none text-text-primary" placeholder="Village name" />
                      </div>
                    </div>

                    {/* Column 2: Academics */}
                    <div className="space-y-4">
                      <h3 className="text-xs font-black uppercase tracking-wider text-accent border-b border-border-subtle pb-2">Academics details</h3>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-text-secondary">Course Enrolled</label>
                        <select 
                          required 
                          value={formData.course} 
                          onChange={e => setFormData({...formData, course: e.target.value})} 
                          className="w-full px-4 py-2.5 bg-bg border border-border-subtle rounded-xl text-sm focus:ring-1 focus:ring-accent outline-none text-text-primary"
                        >
                          <option value="">Select Course</option>
                          {COURSES.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-text-secondary">Referral Name</label>
                        <input type="text" value={formData.referralName} onChange={e => setFormData({...formData, referralName: e.target.value})} className="w-full px-4 py-2.5 bg-bg border border-border-subtle rounded-xl text-sm focus:ring-1 focus:ring-accent outline-none text-text-primary" placeholder="Referred by (Optional)" />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-text-secondary">Admission Date</label>
                        <input type="date" value={formData.admissionDate} onChange={e => setFormData({...formData, admissionDate: e.target.value})} className="w-full px-4 py-2.5 bg-bg border border-border-subtle rounded-xl text-sm focus:ring-1 focus:ring-accent outline-none text-text-primary" />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-text-secondary">Profile photo selection</label>
                        <div className="flex gap-2 items-center flex-wrap pt-1">
                          {PRESET_AVATARS.map((photo, i) => (
                            <button
                              type="button"
                              key={i}
                              onClick={() => setFormData({ ...formData, photoUrl: photo })}
                              className={`w-9 h-9 rounded-full overflow-hidden border-2 transition-transform ${formData.photoUrl === photo ? 'border-accent scale-110' : 'border-transparent hover:scale-105'}`}
                            >
                              <img src={photo} alt="" className="w-full h-full object-cover" />
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Column 3: Fees */}
                    <div className="space-y-4">
                      <h3 className="text-xs font-black uppercase tracking-wider text-accent border-b border-border-subtle pb-2">Fee Configuration</h3>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-text-secondary">Total Course Fees (₹)</label>
                        <input required type="number" value={formData.totalFees} onChange={e => setFormData({...formData, totalFees: Number(e.target.value)})} className="w-full px-4 py-2.5 bg-bg border border-border-subtle rounded-xl text-sm focus:ring-1 focus:ring-accent outline-none text-text-primary font-bold" />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-text-secondary">Initial Admission Paid (₹)</label>
                        <input type="number" value={formData.paidFees} onChange={e => setFormData({...formData, paidFees: Number(e.target.value)})} className="w-full px-4 py-2.5 bg-bg border border-border-subtle rounded-xl text-sm focus:ring-1 focus:ring-accent outline-none text-text-primary" />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-text-secondary">Installment Setup (₹)</label>
                        <input type="number" value={formData.installmentAmount} onChange={e => setFormData({...formData, installmentAmount: Number(e.target.value)})} className="w-full px-4 py-2.5 bg-bg border border-border-subtle rounded-xl text-sm focus:ring-1 focus:ring-accent outline-none text-text-primary" />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-text-secondary">Next Installment Due Date</label>
                        <input type="date" value={formData.dueDate} onChange={e => setFormData({...formData, dueDate: e.target.value})} className="w-full px-4 py-2.5 bg-bg border border-border-subtle rounded-xl text-sm focus:ring-1 focus:ring-accent outline-none text-text-primary" />
                      </div>
                    </div>

                    <div className="col-span-full border-t border-border-subtle pt-4 space-y-1.5">
                      <label className="text-xs font-bold text-text-secondary">Complete Address</label>
                      <textarea value={formData.address} onChange={e => setFormData({...formData, address: e.target.value})} className="w-full px-4 py-2 bg-bg border border-border-subtle rounded-xl text-sm focus:ring-1 focus:ring-accent outline-none text-text-primary h-16" placeholder="Residential permanent address" />
                    </div>

                  </div>
                </div>

                <div className="flex justify-end gap-3 p-6 border-t border-border-subtle bg-surface-light shrink-0">
                  <button type="button" onClick={() => { setIsModalOpen(false); resetForm(); }} className="px-6 py-2.5 rounded-xl border border-border-subtle text-sm font-bold text-text-secondary hover:bg-bg transition-colors">Close</button>
                  <button type="submit" disabled={submitting} className="px-12 py-2.5 rounded-xl bg-accent text-black text-sm font-bold shadow-lg shadow-accent/20 hover:bg-cyan-400 transition-all active:scale-95 flex items-center gap-2">
                    {submitting ? 'Registering...' : editingStudent ? 'Update Details' : 'Confirm Admission'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Student Admission Profile Modal: पहा (View) */}
      <AnimatePresence>
        {isProfileOpen && selectedStudent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-surface border border-border-subtle rounded-3xl w-full max-w-3xl max-h-[90vh] shadow-2xl relative flex flex-col overflow-hidden text-text-primary"
            >
              <div className="flex items-center justify-between p-6 border-b border-border-subtle bg-surface-light shrink-0">
                <div className="flex items-center gap-3">
                  <img
                    src={selectedStudent.photoUrl || PRESET_AVATARS[0]}
                    alt=""
                    className="w-12 h-12 rounded-full object-cover border-2 border-accent"
                    referrerPolicy="no-referrer"
                  />
                  <div>
                    <h2 className="text-xl font-black">Student Admission Profile</h2>
                    <p className="text-[10px] text-accent tracking-[0.2em] uppercase font-bold">DIPS COMPUTERS EDUCATION, SHIRPUR</p>
                  </div>
                </div>
                <button onClick={() => setIsProfileOpen(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors text-text-secondary">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex-1 p-6 space-y-6 overflow-y-auto">
                
                {/* Information Sections */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-surface-light/40 p-6 rounded-2xl border border-white/5">
                  <div className="space-y-3.5">
                    <div>
                      <p className="text-[10px] text-text-secondary uppercase font-bold tracking-wider mb-0.5">Students Name Full</p>
                      <p className="text-base font-black text-white">{selectedStudent.name}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <p className="text-[10px] text-text-secondary uppercase font-bold tracking-wider mb-0.5">Contact Number</p>
                        <p className="text-sm font-bold text-accent font-mono">{selectedStudent.mobile}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-text-secondary uppercase font-bold tracking-wider mb-0.5">Date of Birth</p>
                        <p className="text-sm font-bold text-text-primary">{selectedStudent.dob || '1998-05-15'}</p>
                      </div>
                    </div>
                    <div>
                      <p className="text-[10px] text-text-secondary uppercase font-bold tracking-wider mb-0.5">Campus/Permanent Address</p>
                      <p className="text-sm font-medium text-text-primary">{selectedStudent.address || selectedStudent.village || 'Shirpur'}</p>
                    </div>
                  </div>

                  <div className="space-y-3.5">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <p className="text-[10px] text-text-secondary uppercase font-bold tracking-wider mb-0.5">Course Catalog</p>
                        <p className="text-sm font-bold text-accent">{selectedStudent.course}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-text-secondary uppercase font-bold tracking-wider mb-0.5">Village</p>
                        <p className="text-sm font-bold text-white">{selectedStudent.village || 'Shirpur Jain'}</p>
                      </div>
                    </div>
                    {selectedStudent.referralName && (
                      <div>
                        <p className="text-[10px] text-text-secondary uppercase font-bold tracking-wider mb-0.5">Referral Name</p>
                        <p className="text-sm font-medium text-text-primary">{selectedStudent.referralName}</p>
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-4 pt-1 border-t border-white/5">
                      <div>
                        <p className="text-[10px] text-text-secondary uppercase font-semibold">Total Fees</p>
                        <p className="text-md font-bold text-white font-mono">₹{selectedStudent.totalFees}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-text-secondary uppercase font-semibold">Balance Due</p>
                        <p className="text-md font-bold text-rose-400 font-mono">₹{selectedStudent.pendingFees}</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Fees Installment History summary */}
                <div>
                  <h3 className="text-xs font-black uppercase tracking-wider text-accent mb-3 flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4" /> Fees Summary & Installment History
                  </h3>
                  <div className="bg-bg border border-border-subtle rounded-xl overflow-hidden text-xs">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="bg-surface-light border-b border-white/5 text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                          <th className="px-4 py-2.5">Installment No</th>
                          <th className="px-4 py-2.5">Receipt Number</th>
                          <th className="px-4 py-2.5">Paid Amount</th>
                          <th className="px-4 py-2.5">Payment Method</th>
                          <th className="px-4 py-2.5">Payment Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 font-mono">
                        {installments.map((inst, idx) => {
                          const instDate = inst.date?.toDate ? inst.date.toDate() : new Date(inst.date);
                          return (
                            <tr key={inst.id} className="hover:bg-surface-light/30">
                              <td className="px-4 py-2.5 font-bold text-text-secondary">Installment {idx + 1}</td>
                              <td className="px-4 py-2.5">{inst.receiptNumber || `REC-DIPS-${idx}`}</td>
                              <td className="px-4 py-2.5 text-accent font-bold">₹{inst.amount}</td>
                              <td className="px-4 py-2.5 text-text-secondary">{inst.paymentMode}</td>
                              <td className="px-4 py-2.5 text-text-secondary">{instDate.toLocaleDateString()}</td>
                            </tr>
                          );
                        })}
                        {installments.length === 0 && (
                          <tr>
                            <td colSpan={5} className="p-4 text-center text-text-secondary italic">
                              No installment payments collected yet (or configured historically).
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* WhatsApp Integration Panel */}
                <div className="bg-emerald-500/5 hover:bg-emerald-500/10 transition-all p-5 rounded-2xl border border-emerald-500/20">
                  <div className="flex items-center gap-2 mb-3 text-emerald-400 font-bold">
                    <MessageCircle className="w-5 h-5" /> WhatsApp Services (व्हाट्सएप एकत्रीकरण)
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    <button
                      onClick={() => sendWhatsApp(selectedStudent, 'confirm')}
                      className="py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-black font-bold text-[11px] transition-colors"
                    >
                      Admission Confirmation
                    </button>
                    <button
                      onClick={() => sendWhatsApp(selectedStudent, 'reminder')}
                      className="py-2 rounded-lg bg-white/5 hover:bg-white/10 text-emerald-400 border border-emerald-500/30 font-bold text-[11px] transition-colors"
                    >
                      Fee Reminder Alert
                    </button>
                    <button
                      onClick={() => sendWhatsApp(selectedStudent, 'receipt')}
                      className="py-2 rounded-lg bg-white/5 hover:bg-white/10 text-emerald-400 border border-emerald-500/30 font-bold text-[11px] transition-colors"
                    >
                      Send Fee Receipt
                    </button>
                    <button
                      onClick={() => sendWhatsApp(selectedStudent, 'details')}
                      className="py-2 rounded-lg bg-white/5 hover:bg-white/10 text-emerald-400 border border-emerald-500/30 font-bold text-[11px] transition-colors"
                    >
                      Course Curriculums
                    </button>
                  </div>
                </div>
              </div>

              {/* Action Buttons: EDIT, DELETE, CLOSE */}
              <div className="flex items-center justify-between p-6 border-t border-border-subtle bg-surface-light shrink-0">
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setEditingStudent(selectedStudent);
                      setFormData({
                        name: selectedStudent.name,
                        mobile: selectedStudent.mobile,
                        dob: selectedStudent.dob || '',
                        village: selectedStudent.village || '',
                        course: selectedStudent.course,
                        referralName: selectedStudent.referralName || '',
                        totalFees: selectedStudent.totalFees,
                        paidFees: selectedStudent.paidFees,
                        installmentAmount: selectedStudent.installmentAmount || 2500,
                        dueDate: selectedStudent.dueDate || '',
                        admissionDate: selectedStudent.admissionDate,
                        address: selectedStudent.address || '',
                        photoUrl: selectedStudent.photoUrl || PRESET_AVATARS[0]
                      });
                      setIsProfileOpen(false);
                      setIsModalOpen(true);
                    }}
                    className="px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-text-primary border border-white/10 font-bold text-xs"
                  >
                    EDIT
                  </button>
                  <button
                    onClick={() => handleDelete(selectedStudent.id)}
                    className="px-5 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 font-bold text-xs"
                  >
                    DELETE
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setIsProfileOpen(false)}
                  className="px-6 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-text-secondary hover:text-white font-bold text-xs"
                >
                  CLOSE
                </button>
              </div>

            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
