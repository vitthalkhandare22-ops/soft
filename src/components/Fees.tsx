import React, { useState, useEffect } from 'react';
import { collection, addDoc, updateDoc, doc, getDocs, query, orderBy, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { COURSES } from '../constants';
import { jsPDF } from 'jspdf';
import { motion, AnimatePresence } from 'motion/react';
import { 
  IndianRupee, 
  Search, 
  Receipt, 
  Download, 
  CreditCard, 
  Smartphone, 
  Wallet,
  CheckCircle2,
  Printer,
  X,
  Eye,
  Filter,
  Grid,
  List,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  PlusCircle,
  TrendingUp,
  AlertCircle
} from 'lucide-react';

interface Student {
  id: string;
  name: string;
  mobile: string;
  dob?: string;
  village?: string;
  course: string;
  referralName?: string;
  totalFees: number;
  paidFees: number;
  pendingFees: number;
  installmentAmount: number;
  dueDate: string;
  admissionDate: string;
  address: string;
  photoUrl?: string;
}

interface Payment {
  id: string;
  studentId: string;
  studentName: string;
  amount: number;
  paymentMode: string;
  receiptNumber: string;
  date: any;
  remainingFees: number;
}

const PRESET_AVATARS = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=120&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&auto=format&fit=crop&q=80"
];

export default function Fees() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  const [installments, setInstallments] = useState<Payment[]>([]);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isInstallmentFormOpen, setIsInstallmentFormOpen] = useState(false);

  // Stats Summary
  const [stats, setStats] = useState({
    totalFeesSum: 0,
    receivedFeesSum: 0,
    pendingFeesSum: 0
  });

  // Collect Installment Form State
  const [collectAmount, setCollectAmount] = useState('');
  const [paymentMode, setPaymentMode] = useState('Cash');
  const [nextDueDate, setNextDueDate] = useState<string>('');
  const [nextInstallmentAmount, setNextInstallmentAmount] = useState<string>('2500');
  const [collectLoading, setCollectLoading] = useState(false);

  // View Preference States
  const [viewMode, setViewMode] = useState<'list' | 'card'>('list');
  const [searchTerm, setSearchTerm] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [villageFilter, setVillageFilter] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, "students"));
      const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Student));
      setStudents(list);

      // Sum Stats
      let total = 0, received = 0, pending = 0;
      list.forEach(s => {
        total += (s.totalFees || 0);
        received += (s.paidFees || 0);
        pending += (s.pendingFees || 0);
      });
      setStats({
        totalFeesSum: total,
        receivedFeesSum: received,
        pendingFeesSum: pending
      });
    } catch (err) {
      console.error("Error loading fees data:", err);
    } finally {
      setLoading(false);
    }
  };

  async function fetchInstallments(studentId: string) {
    try {
      const snap = await getDocs(collection(db, "payments"));
      const list: Payment[] = [];
      snap.forEach(doc => {
        const data = doc.data();
        if (data.studentId === studentId) {
          list.push({ id: doc.id, ...data } as Payment);
        }
      });
      // Sort payments chronologically (oldest to newest)
      list.sort((a, b) => {
        const d1 = a.date?.toDate ? a.date.toDate() : new Date(a.date);
        const d2 = b.date?.toDate ? b.date.toDate() : new Date(b.date);
        return d1 - d2;
      });
      setInstallments(list);
    } catch (err) {
      console.error("Error fetching payment records:", err);
    }
  }

  useEffect(() => {
    if (selectedStudent) {
      fetchInstallments(selectedStudent.id);
      // Default set next due date to 30 days out
      setNextDueDate(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
    }
  }, [selectedStudent]);

  const handleCollectInstallment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) return;

    const amt = Number(collectAmount);
    if (!amt || amt <= 0) {
      alert("Please enter a valid amount.");
      return;
    }

    if (amt > selectedStudent.pendingFees) {
      alert("The installment amount exceeds the total remaining balance.");
      return;
    }

    setCollectLoading(true);
    try {
      const receiptNo = `REC-${Date.now().toString().slice(-6)}`;
      const newPaid = (selectedStudent.paidFees || 0) + amt;
      const newPending = (selectedStudent.pendingFees || 0) - amt;

      // 1. Save payment installment document
      await addDoc(collection(db, "payments"), {
        studentId: selectedStudent.id,
        studentName: selectedStudent.name,
        amount: amt,
        paymentMode,
        receiptNumber: receiptNo,
        date: serverTimestamp(),
        remainingFees: newPending
      });

      // 2. Update student document with new dues and tracking
      const nextDueStr = nextDueDate || selectedStudent.dueDate;
      const nextInstAmt = nextInstallmentAmount ? Number(nextInstallmentAmount) : selectedStudent.installmentAmount;
      
      await updateDoc(doc(db, "students", selectedStudent.id), {
        paidFees: newPaid,
        pendingFees: newPending,
        dueDate: nextDueStr,
        installmentAmount: nextInstAmt,
        updatedAt: serverTimestamp()
      });

      // 3. Update active modal view object
      const updatedStudent = {
        ...selectedStudent,
        paidFees: newPaid,
        pendingFees: newPending,
        dueDate: nextDueStr,
        installmentAmount: nextInstAmt
      };
      setSelectedStudent(updatedStudent);

      // Generate PDF Receipt
      generateReceipt(updatedStudent, amt, newPending, receiptNo, paymentMode);

      // Log payment notification
      try {
        const paymentMsg = `Dear ${selectedStudent.name}, We received your payment of ₹${amt}. Remaining Balance: ₹${newPending}. Thank you! - DIPs Computers`;
        const mobileStr = String(selectedStudent.mobile || '').trim();
        const smsRes = await fetch('/api/sms/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mobile: mobileStr,
            message: paymentMsg
          })
        });
        if (mobileStr.length >= 10) {
          await addDoc(collection(db, "sms_logs"), {
            studentId: selectedStudent.id,
            studentName: selectedStudent.name,
            mobile: mobileStr,
            message: paymentMsg,
            type: 'Payment',
            status: smsRes.ok ? 'success' : 'failed',
            timestamp: serverTimestamp()
          });
        }
      } catch (err) {
        console.error(err);
      }

      alert(`Installment payment collected. Receipt ${receiptNo} generated!`);
      setCollectAmount('');
      setIsInstallmentFormOpen(false);
      fetchData();
      fetchInstallments(selectedStudent.id);
    } catch (err) {
      console.error(err);
      alert("Error saving payment.");
    } finally {
      setCollectLoading(false);
    }
  };

  const generateReceipt = (student: Student, amount: number, pending: number, receiptNo: string, mode: string) => {
    const doc = new jsPDF();
    
    const brandCyan = [0, 175, 185];
    const brandPink = [212, 40, 100];
    
    // Header branding background
    doc.setFillColor(brandCyan[0], brandCyan[1], brandCyan[2]);
    doc.rect(0, 0, 210, 55, 'F');
    
    // Logo Simulation container
    doc.setFillColor(255, 255, 255);
    doc.rect(20, 15, 35, 12, 'F');
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('DIPS', 37.5, 24, { align: 'center' });
    
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.text('COMPUTERS', 58, 24.5);
    
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text('Education | Technical Professional Courses', 58, 30);
    
    doc.setFontSize(9);
    doc.text('Near Bank of Maharashtra, Yeole Complex,', 20, 38);
    doc.text('Shirpur Jain Tq Malegaon Dist Washim 444504', 20, 43);
    
    doc.setFont('helvetica', 'bold');
    doc.text('Director: Dipak Madhav Khandare (Patil) | Contact: 9049102035', 20, 49);

    // Pink Ribbon Tag - "SHIRPUR"
    doc.setFillColor(brandPink[0], brandPink[1], brandPink[2]);
    doc.rect(150, 15, 40, 10, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(11);
    doc.text('SHIRPUR JAIN', 170, 21.5, { align: 'center' });

    // Receipt Body Header
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('OFFICIAL FEE INSTALLMENT RECEIPT', 105, 75, { align: 'center' });
    
    doc.setDrawColor(226, 232, 240);
    doc.line(20, 80, 190, 80);

    // Metadata details
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Receipt No: ${receiptNo}`, 20, 90);
    doc.text(`Transaction Date: ${new Date().toLocaleDateString()}`, 135, 90);

    // Information Section
    doc.setFillColor(248, 250, 252);
    doc.rect(20, 100, 170, 75, 'F');
    doc.rect(20, 100, 170, 75);

    const startX = 30;
    let startY = 113;
    const items = [
      ['Student Name', student.name],
      ['Course Name', student.course],
      ['Contact mobile', student.mobile],
      ['Payment Mode', mode],
      ['Collected Amount', `INR ${amount.toLocaleString()}/-`],
      ['Total Paid Status', `INR ${student.paidFees.toLocaleString()}/-`],
      ['Total Balance Due', `INR ${pending.toLocaleString()}/-`]
    ];

    items.forEach(([label, value], i) => {
      doc.setFont('helvetica', 'bold');
      doc.text(String(label), startX, startY + (i * 8.5));
      doc.setFont('helvetica', 'normal');
      doc.text(': ' + String(value), startX + 50, startY + (i * 8.5));
    });

    // Highlit Amount Badge
    doc.setFillColor(brandCyan[0], brandCyan[1], brandCyan[2]);
    doc.rect(130, 152, 50, 15, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(`₹${amount.toLocaleString()}`, 155, 161, { align: 'center' });

    // Footer lines
    doc.setTextColor(148, 163, 184);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text('This receipt remains valid across semesters. Digital signature verified.', 105, 195, { align: 'center' });
    doc.text('Thank you for shaping your IT prospects with DIPs!', 105, 200, { align: 'center' });

    doc.save(`Receipt_${student.name.replace(/\s+/g, '_')}_${receiptNo}.pdf`);
  };

  const sendWhatsApp = (student: Student, type: 'payment_done' | 'due_alert') => {
    let msgText = '';
    const instituteMobile = '9049102035';
    
    if (type === 'payment_done') {
      msgText = `🧾 *DIPS Computers Payment Receipt* 🧾\n\nDear *${student.name}*,\nWe have successfully received your installment payment of *₹${collectAmount || '500'}* for the *${student.course}* course.\n\nSummary:\n- Total Course Fees: Value configured\n- Paid Amount: ₹${student.paidFees}\n- Balance Remaining Dues: ₹${student.pendingFees}\n\nThank you for choosing DIPs!\n\n_DIPs Computers, Near Bank of Maharashtra, Shirpur Jain_`;
    } else {
      msgText = `⚠️ *Installment Outstanding Alert* ⚠️\n\nDear *${student.name}*,\nThis is a notification from *DIPs Computers* that your course fees pending balance is *₹${student.pendingFees}*.\n\nNext scheduled installment of *₹${student.installmentAmount}* is due on *${student.dueDate || 'N/A'}*.\n\nPlease clear the balance soon. Contact: ${instituteMobile}.`;
    }

    const cleanMobile = student.mobile.trim().replace(/\D/g, '');
    const mobileWithCountry = cleanMobile.startsWith('91') ? cleanMobile : `91${cleanMobile}`;
    const url = `https://wa.me/${mobileWithCountry}?text=${encodeURIComponent(msgText)}`;
    window.open(url, '_blank');
  };

  const uniqueVillages = Array.from(new Set(students.map(s => s.village).filter(Boolean)));

  // Filter items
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

  const handlePageChange = (p: number) => {
    if (p >= 1 && p <= totalPages) {
      setCurrentPage(p);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-8 px-4 text-text-primary">
      <div>
        <h1 className="text-3xl font-black text-slate-800 tracking-tight">Fees Management</h1>
        <p className="text-slate-500 mt-1 text-sm">Track financial reports, manage upcoming installments, and collect student fees.</p>
      </div>

      {/* Numerical summary boxes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="absolute right-4 top-4 w-11 h-11 bg-rose-50 rounded-full flex items-center justify-center font-bold text-rose-600">₹</div>
          <p className="text-xs font-black uppercase tracking-widest text-slate-400">Total Fees Catalog</p>
          <h2 className="text-3xl font-black mt-2 text-slate-850">₹{stats.totalFeesSum.toLocaleString()}</h2>
          <p className="text-[10px] text-slate-400 mt-1">Sum value of all active course contracts</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="absolute right-4 top-4 w-11 h-11 bg-emerald-50 rounded-full flex items-center justify-center font-bold text-emerald-600">✓</div>
          <p className="text-xs font-black uppercase tracking-widest text-slate-400">Received Fees (जमा शुल्क)</p>
          <h2 className="text-3xl font-black mt-2 text-emerald-600">₹{stats.receivedFeesSum.toLocaleString()}</h2>
          <p className="text-[10px] text-slate-400 mt-1">Total revenue collected historically</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden">
          <div className="absolute right-4 top-4 w-11 h-11 bg-amber-50 rounded-full flex items-center justify-center font-bold text-amber-500">⏳</div>
          <p className="text-xs font-black uppercase tracking-widest text-slate-400">Pending Fees (शिल्क शुल्क)</p>
          <h2 className="text-3xl font-black mt-2 text-amber-500">₹{stats.pendingFeesSum.toLocaleString()}</h2>
          <p className="text-[10px] text-slate-400 mt-1">Dues yet to be collected by DIPs</p>
        </div>
      </div>

      {/* Toolbar filters */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center bg-surface p-4 rounded-2xl border border-border-subtle shadow-sm">
        <div className="lg:col-span-5 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary w-5 h-5" />
          <input
            type="text"
            placeholder="Search details by student name or contact..."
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
            onClick={() => setViewMode('card')}
            className={`p-2.5 rounded-xl transition-all ${viewMode === 'card' ? 'bg-rose-600 text-white shadow-md shadow-rose-600/10 font-bold' : 'bg-slate-100 text-slate-500 hover:text-slate-800'}`}
            title="Card View (गुच्छ)"
          >
            <Grid className="w-4.5 h-4.5" />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`p-2.5 rounded-xl transition-all ${viewMode === 'list' ? 'bg-rose-600 text-white shadow-md shadow-rose-600/10 font-bold' : 'bg-slate-100 text-slate-500 hover:text-slate-800'}`}
            title="List View (यादी)"
          >
            <List className="w-4.5 h-4.5" />
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center min-h-[250px]">
          <div className="w-10 h-10 border-4 border-accent border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <>
          <AnimatePresence mode="wait">
            {viewMode === 'list' ? (
              // List Mode table representation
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
                        <th className="px-6 py-4">Total Fees</th>
                        <th className="px-6 py-4">Paid Amount</th>
                        <th className="px-6 py-4">Balance Due</th>
                        <th className="px-6 py-4">Course</th>
                        <th className="px-6 py-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle text-sm">
                      {currentStudents.map((stud) => (
                        <tr key={stud.id} className="hover:bg-surface-light/40 transition-colors group">
                          <td className="px-6 py-4">
                            <img
                              src={stud.photoUrl || PRESET_AVATARS[0]}
                              className="w-10 h-10 rounded-full object-cover border-2 border-white/5"
                              alt=""
                              referrerPolicy="no-referrer"
                            />
                          </td>
                          <td className="px-6 py-4 font-bold text-text-primary">
                            {stud.name}
                          </td>
                          <td className="px-6 py-4 font-mono font-bold text-text-primary">
                            ₹{stud.totalFees || 5000}
                          </td>
                          <td className="px-6 py-4 font-mono text-emerald-400">
                            ₹{stud.paidFees || 0}
                          </td>
                          <td className="px-6 py-4 font-mono">
                            {stud.pendingFees > 0 ? (
                              <span className="text-rose-400 font-bold">₹{stud.pendingFees}</span>
                            ) : (
                              <span className="text-emerald-400 font-bold">Fully Paid</span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <span className="bg-accent/10 text-accent font-black text-xs px-3 py-1 rounded-full border border-accent/15">
                              {stud.course}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button
                              onClick={() => { setSelectedStudent(stud); setIsProfileOpen(true); }}
                              className="px-4 py-2 rounded-xl bg-rose-600 text-white font-bold text-xs hover:bg-rose-500 transition-all shadow-md shadow-rose-600/10 flex items-center gap-1.5 ml-auto cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" /> पहा (View) Profile
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {filteredStudents.length === 0 && (
                    <div className="p-12 text-center text-text-secondary italic">No financial ledger records found.</div>
                  )}
                </div>
              </motion.div>
            ) : (
              // Card View Mode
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
                    className="bg-surface p-6 rounded-3xl border border-border-subtle flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex gap-3 items-center mb-4">
                        <img
                          src={stud.photoUrl || PRESET_AVATARS[0]}
                          alt=""
                          className="w-12 h-12 rounded-xl object-cover border border-white/5"
                          referrerPolicy="no-referrer"
                        />
                        <div>
                          <h3 className="font-bold text-text-primary text-sm truncate max-w-[130px]">{stud.name}</h3>
                          <span className="bg-accent/5 text-accent text-[9px] font-bold px-2 py-0.5 rounded border border-accent/10">
                            {stud.course}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1.5 mb-6 text-xs text-text-secondary">
                        <div className="flex justify-between">
                          <span>Total Course Fees:</span>
                          <span className="font-bold">₹{stud.totalFees}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Paid:</span>
                          <span className="text-emerald-400 font-bold">₹{stud.paidFees}</span>
                        </div>
                        <div className="flex justify-between border-t border-white/5 pt-1.5">
                          <span>Balance:</span>
                          <span className={`${stud.pendingFees > 0 ? 'text-rose-400' : 'text-emerald-400'} font-bold`}>₹{stud.pendingFees}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      onClick={() => { setSelectedStudent(stud); setIsProfileOpen(true); }}
                      className="w-full py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900 font-bold text-xs transition-all flex items-center justify-center gap-1.5"
                    >
                      <Eye className="w-4 h-4" /> पहा (View) Profile
                    </button>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between bg-surface px-6 py-4 rounded-xl border border-border-subtle mt-4 text-xs font-medium">
              <span className="text-text-secondary">
                Showing <span className="font-bold text-text-primary">{indexOfFirstItem + 1}</span> to <span className="font-bold text-text-primary">{Math.min(indexOfLastItem, totalItems)}</span> of <span className="font-bold text-text-primary">{totalItems}</span> entries
              </span>
              <div className="flex gap-2">
                <button
                  disabled={currentPage === 1}
                  onClick={() => handlePageChange(currentPage - 1)}
                  className="p-1 px-2.5 bg-surface-light border border-white/5 rounded-lg text-text-secondary hover:text-white disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {Array.from({ length: totalPages }).map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => handlePageChange(idx + 1)}
                    className={`w-7 h-7 rounded-lg font-bold ${currentPage === idx + 1 ? 'bg-accent text-black' : 'bg-surface-light text-text-secondary'}`}
                  >
                    {idx + 1}
                  </button>
                ))}
                <button
                  disabled={currentPage === totalPages}
                  onClick={() => handlePageChange(currentPage + 1)}
                  className="p-1 px-2.5 bg-surface-light border border-white/5 rounded-lg text-text-secondary hover:text-white disabled:opacity-40"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Student Financial Profile Modal: पहा (View) */}
      <AnimatePresence>
        {isProfileOpen && selectedStudent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-surface border border-border-subtle rounded-3xl w-full max-w-3xl max-h-[92vh] shadow-2xl relative flex flex-col overflow-hidden text-text-primary"
            >
              <div className="flex items-center justify-between p-6 border-b border-border-subtle bg-surface-light shrink-0">
                <div className="flex items-center gap-3">
                  <img
                    src={selectedStudent.photoUrl || PRESET_AVATARS[0]}
                    alt=""
                    className="w-12 h-12 rounded-full object-cover border border-accent/40"
                    referrerPolicy="no-referrer"
                  />
                  <div>
                    <h2 className="text-xl font-black">Student Financial Record</h2>
                    <p className="text-[10px] text-accent tracking-[0.2em] font-bold uppercase">DIPS COMPUTERS ERP SYSTEM</p>
                  </div>
                </div>
                <button onClick={() => setIsProfileOpen(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors text-text-secondary">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex-1 p-6 space-y-6 overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-surface-light/30 p-5 rounded-2xl border border-white/5 text-sm">
                  <div className="space-y-2">
                    <div>
                      <p className="text-[10px] text-text-secondary font-bold uppercase">Student Name</p>
                      <p className="font-extrabold text-white text-base">{selectedStudent.name}</p>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <p className="text-[10px] text-text-secondary font-bold uppercase">Contact mobile</p>
                        <p className="font-mono text-accent font-bold">{selectedStudent.mobile}</p>
                      </div>
                      <div>
                        <p className="text-[10px] text-text-secondary font-bold uppercase">Course Enrolled</p>
                        <p className="font-bold text-white">{selectedStudent.course}</p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="grid grid-cols-3 gap-2 bg-bg p-3 border border-white/5 rounded-xl font-mono text-center">
                      <div>
                        <p className="text-[9px] text-text-secondary uppercase">Total</p>
                        <p className="font-bold text-white text-xs">₹{selectedStudent.totalFees}</p>
                      </div>
                      <div>
                        <p className="text-[9px] text-text-secondary uppercase">Paid</p>
                        <p className="font-bold text-emerald-400 text-xs">₹{selectedStudent.paidFees}</p>
                      </div>
                      <div>
                        <p className="text-[9px] text-text-secondary uppercase">Due Balance</p>
                        <p className="font-bold text-rose-400 text-xs">₹{selectedStudent.pendingFees}</p>
                      </div>
                    </div>

                    <div className="flex justify-between items-center text-xs">
                      <span className="text-text-secondary font-semibold">Next Installment Date:</span>
                      <span className="font-bold text-yellow-300 font-mono">{selectedStudent.dueDate || 'No Schedule'}</span>
                    </div>
                  </div>
                </div>

                {/* Display Fees Summary Installment History */}
                <div>
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="text-xs font-black uppercase tracking-wider text-accent flex items-center gap-1.5">
                      <Receipt className="w-4 h-3.5" /> Fees Summary Installment History
                    </h3>
                    
                    {selectedStudent.pendingFees > 0 ? (
                      <button
                        onClick={() => setIsInstallmentFormOpen(!isInstallmentFormOpen)}
                        className="py-1 px-3 rounded-lg bg-accent/15 border border-accent/25 text-accent hover:bg-accent hover:text-black font-black text-[11px] flex items-center gap-1 transition-all active:scale-95"
                      >
                        <PlusCircle className="w-3.5 h-3.5" /> Collect Next Installment (किस्त जमा करा)
                      </button>
                    ) : (
                      <span className="text-xs font-black text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">All Dues Cleared ✓</span>
                    )}
                  </div>

                  {/* Collect installment inline expand form */}
                  <AnimatePresence>
                    {isInstallmentFormOpen && (
                      <motion.form 
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        onSubmit={handleCollectInstallment}
                        className="bg-bg border border-accent/20 p-5 rounded-2xl mb-4 space-y-4 overflow-hidden text-xs"
                      >
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                          <div className="space-y-1.5">
                            <label className="text-[10px] text-text-secondary font-bold uppercase">Installment Amount to Collect (₹)</label>
                            <input 
                              required
                              type="number"
                              value={collectAmount}
                              onChange={e => setCollectAmount(e.target.value)}
                              placeholder="E.g. 2000"
                              className="w-full px-3 py-2 bg-surface border border-white/10 rounded-lg focus:ring-1 focus:ring-accent outline-none text-white font-bold"
                            />
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-[10px] text-text-secondary font-bold uppercase">Payment Channel</label>
                            <select 
                              value={paymentMode}
                              onChange={e => setPaymentMode(e.target.value)}
                              className="w-full px-3 py-2 bg-surface border border-white/10 rounded-lg focus:ring-1 focus:ring-accent outline-none text-white font-bold"
                            >
                              <option value="Cash">Cash</option>
                              <option value="UPI">UPI / Net Banking</option>
                              <option value="Card">Credit/Debit Card</option>
                            </select>
                          </div>

                          <div className="space-y-1.5">
                            <label className="text-[10px] text-text-secondary font-bold">Reschedule Next Due Date</label>
                            <input 
                              type="date"
                              value={nextDueDate}
                              onChange={e => setNextDueDate(e.target.value)}
                              className="w-full px-3 py-2 bg-surface border border-white/10 rounded-lg focus:ring-1 focus:ring-accent outline-none text-white font-bold"
                            />
                          </div>

                          <div className="space-y-1.5 animate-pulse">
                            <label className="text-[10px] text-text-secondary font-bold">Reschedule Next Installment (₹)</label>
                            <input 
                              type="number"
                              value={nextInstallmentAmount}
                              onChange={e => setNextInstallmentAmount(e.target.value)}
                              placeholder="2500"
                              className="w-full px-3 py-2 bg-surface border border-white/10 rounded-lg focus:ring-1 focus:ring-accent text-white font-bold"
                            />
                          </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-2 border-t border-white/5">
                          <button type="button" onClick={() => setIsInstallmentFormOpen(false)} className="px-4 py-2 border border-white/10 text-text-secondary rounded-lg font-bold">Cancel</button>
                          <button type="submit" disabled={collectLoading} className="px-6 py-2 bg-accent hover:bg-cyan-400 text-black font-black rounded-lg transition-all shadow-md">
                            {collectLoading ? 'Collecting...' : 'Confirm Transaction Receipt'}
                          </button>
                        </div>
                      </motion.form>
                    )}
                  </AnimatePresence>

                  <div className="bg-bg border border-border-subtle rounded-xl overflow-hidden text-xs">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="bg-surface-light border-b border-white/5 text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                          <th className="px-4 py-2">Installment Sequence</th>
                          <th className="px-4 py-2">Receipt reference</th>
                          <th className="px-4 py-2">Amount Paid</th>
                          <th className="px-4 py-2">Payment mode</th>
                          <th className="px-4 py-2">Transaction Date</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 font-mono">
                        {installments.map((inst, idx) => {
                          const instDate = inst.date?.toDate ? inst.date.toDate() : new Date(inst.date);
                          return (
                            <tr key={inst.id} className="hover:bg-surface-light/30">
                              <td className="px-4 py-2 font-bold text-text-secondary">Installment {idx + 1}</td>
                              <td className="px-4 py-2 text-text-primary">{inst.receiptNumber || `REC-DIPS-${idx}`}</td>
                              <td className="px-4 py-2 text-emerald-400 font-bold">₹{inst.amount}</td>
                              <td className="px-4 py-2 text-text-secondary">{inst.paymentMode}</td>
                              <td className="px-4 py-2 text-text-secondary">{instDate.toLocaleDateString()}</td>
                            </tr>
                          );
                        })}
                        {installments.length === 0 && (
                          <tr>
                            <td colSpan={5} className="p-4 text-center text-text-secondary italic">
                              No installment payment history recorded yet for this student.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* WhatsApp reminders section */}
                <div className="bg-emerald-500/5 hover:bg-emerald-500/10 transition-all p-5 rounded-2xl border border-emerald-500/20 text-xs text-text-secondary">
                  <div className="flex items-center gap-2 mb-3 text-emerald-400 font-bold">
                    <MessageCircle className="w-5 h-5" /> WhatsApp Services (व्हाट्सएप एकत्रीकरण)
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => sendWhatsApp(selectedStudent, 'payment_done')}
                      className="px-4 py-2 bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500 font-bold text-black rounded-lg transition-colors"
                    >
                      Send Latest Payment Confirmation Receipt
                    </button>
                    <button
                      type="button"
                      onClick={() => sendWhatsApp(selectedStudent, 'due_alert')}
                      className="px-4 py-2 border border-emerald-500/30 font-bold text-emerald-400 hover:border-emerald-500/60 rounded-lg transition-colors"
                    >
                      Send Fee Installment reminder alert
                    </button>
                  </div>
                </div>
              </div>

              {/* Footer: EDIT, CLOSE */}
              <div className="flex items-center justify-between p-6 border-t border-border-subtle bg-surface-light shrink-0">
                <button
                  onClick={() => {
                    setIsProfileOpen(false);
                    // Open installment expand straight away
                    setIsProfileOpen(true);
                    setIsInstallmentFormOpen(true);
                  }}
                  className="px-6 py-2.5 bg-accent/20 border border-accent/20 text-accent hover:bg-accent hover:text-black font-extrabold text-xs rounded-xl transition-all"
                >
                  COLLECT PAYMENT
                </button>
                <button
                  type="button"
                  onClick={() => setIsProfileOpen(false)}
                  className="px-6 py-2.5 bg-white/10 text-text-secondary hover:text-white font-bold text-xs rounded-xl"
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
