import React, { useState, useEffect } from 'react';
import { collection, getDocs, query, orderBy, where } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { COURSES } from '../constants';
import * as XLSX from 'xlsx';
import { motion, AnimatePresence } from 'motion/react';
import { 
  FileSpreadsheet, 
  Download, 
  Database, 
  ArrowRight,
  TrendingUp,
  AlertCircle,
  Users,
  Search,
  BookOpen,
  HelpCircle,
  Calendar,
  CheckCircle2
} from 'lucide-react';
import { format } from 'date-fns';

interface Student {
  id: string;
  name: string;
  mobile: string;
  course: string;
  totalFees: number;
  paidFees: number;
  pendingFees: number;
  dueDate: string;
  admissionDate: string;
  address: string;
}

interface Payment {
  id: string;
  studentName: string;
  amount: number;
  paymentMode: string;
  receiptNumber: string;
  date: any;
  remainingFees: number;
}

interface Enquiry {
  id: string;
  name: string;
  mobile: string;
  village: string;
  course: string;
  enquiryDate: string;
  status: string;
}

export default function Reports() {
  const [activeTab, setActiveTab] = useState<'admission' | 'fees' | 'pending' | 'course' | 'enquiry'>('admission');
  const [loading, setLoading] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadAllRecords();
  }, []);

  async function loadAllRecords() {
    setLoading(true);
    try {
      // 1. Load Students
      const studSnap = await getDocs(collection(db, "students"));
      const studs = studSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Student));
      setStudents(studs);

      // 2. Load Payments
      const paySnap = await getDocs(collection(db, "payments"));
      const pays = paySnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Payment));
      // Sort payments chronologically desc
      pays.sort((a, b) => {
        const d1 = a.date?.toDate ? a.date.toDate() : new Date(a.date);
        const d2 = b.date?.toDate ? b.date.toDate() : new Date(b.date);
        return d2 - d1;
      });
      setPayments(pays);

      // 3. Load Enquiries
      const enqSnap = await getDocs(collection(db, "enquiries"));
      const enqs = enqSnap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Enquiry));
      setEnquiries(enqs);

    } catch (err) {
      console.error("Error loading reports data:", err);
    } finally {
      setLoading(false);
    }
  }

  // 1. Admission Report Excel Export
  const exportAdmissionsExcel = () => {
    const data = students.map(s => ({
      'Student Name': s.name,
      'Contact mobile': s.mobile,
      'Admission Date': s.admissionDate,
      'Enrolled Course': s.course,
      'Total Fees (₹)': s.totalFees,
      'Paid Fees (₹)': s.paidFees,
      'Pending Fees (₹)': s.pendingFees,
      'Permanent Address': s.address || ''
    }));
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Admissions");
    XLSX.writeFile(wb, `Admissions_Report_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
  };

  // 2. Fees Collections Excel Export
  const exportPaymentsExcel = () => {
    const data = payments.map(p => {
      const pDate = p.date?.toDate ? p.date.toDate() : new Date(p.date || Date.now());
      return {
        'Receipt No': p.receiptNumber,
        'Student Name': p.studentName,
        'Paid Installment (₹)': p.amount,
        'Mode of Payment': p.paymentMode,
        'Remaining Balance (₹)': p.remainingFees,
        'Payment Date': format(pDate, 'yyyy-MM-dd HH:mm')
      };
    });
    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Collections");
    XLSX.writeFile(wb, `Collections_Report_${format(new Date(), 'yyyy-MM-dd')}.xlsx`);
  };

  // Full backup restore JSON export
  const exportFullBackup = async () => {
    setLoading(true);
    try {
      const backupData = {
        meta: {
          generatedBy: "DIPs Computers Student ERP System",
          exportTimestamp: new Date().toISOString(),
          version: "2.1"
        },
        students,
        payments,
        enquiries
      };
      
      const fileString = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupData, null, 2));
      const anchorNode = document.createElement('a');
      anchorNode.setAttribute("href", fileString);
      anchorNode.setAttribute("download", `DIPS_Computers_FULL_BACKUP_${format(new Date(), 'yyyy_MM_dd')}.json`);
      document.body.appendChild(anchorNode);
      anchorNode.click();
      anchorNode.remove();
      alert("ERP Full Database Backup downloaded successfully! Keep this file secure to preserve entries.");
    } catch (err) {
      console.error(err);
      alert("Audit download failed.");
    } finally {
      setLoading(false);
    }
  };

  // Dynamic values calculation
  const totalOutstandings = students.reduce((acc, curr) => acc + (curr.pendingFees || 0), 0);
  const totalReceived = payments.reduce((acc, curr) => acc + (curr.amount || 0), 0);

  // Filter rosters based on search term
  const filteredStudents = students.filter(s => s.name.toLowerCase().includes(searchTerm.toLowerCase()) || s.course.toLowerCase().includes(searchTerm.toLowerCase()));
  const filteredPayments = payments.filter(p => p.studentName.toLowerCase().includes(searchTerm.toLowerCase()) || p.receiptNumber.toLowerCase().includes(searchTerm.toLowerCase()));
  const filteredEnquiries = enquiries.filter(e => e.name.toLowerCase().includes(searchTerm.toLowerCase()) || e.course.toLowerCase().includes(searchTerm.toLowerCase()));

  // Course analysis calculations
  const courseAnalysisData = COURSES.map(c => {
    const enrollments = students.filter(s => s.course === c).length;
    const prospective = enquiries.filter(e => e.course === c).length;
    return { name: c, enrolled: enrollments, prospects: prospective };
  });

  return (
    <div className="max-w-7xl mx-auto space-y-6 px-4 text-text-primary">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-800 leading-tight tracking-tight">System Report Centre</h1>
          <p className="text-slate-500 mt-1 text-sm">Extract real-time databases, analyze educational course distribution, and audit finances.</p>
        </div>
        <button
          onClick={exportFullBackup}
          className="flex items-center gap-2 bg-rose-600 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-rose-500 transition-all shadow-md shadow-rose-600/10 active:scale-95 text-xs cursor-pointer"
        >
          <Database className="w-4 h-4" />
          Full System Backup (.JSON)
        </button>
      </div>

      {/* Tri-report Tab list */}
      <div className="flex gap-1.5 p-1.5 bg-slate-100 border border-slate-200/60 rounded-2xl overflow-x-auto select-none">
        {[
          { id: 'admission', label: '1. Admission Report', icon: Users },
          { id: 'fees', label: '2. Fees Collection ledger', icon: TrendingUp },
          { id: 'pending', label: '3. Pending Fees Ledger', icon: AlertCircle },
          { id: 'course', label: '4. Course Analysis', icon: BookOpen },
          { id: 'enquiry', label: '5. Enquiry Tracker', icon: HelpCircle },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => { setActiveTab(tab.id as any); setSearchTerm(''); }}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all shrink-0 uppercase tracking-tight cursor-pointer
              ${activeTab === tab.id 
                ? 'bg-rose-600 text-white shadow-md shadow-rose-600/10 font-black' 
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-200/50'}
            `}
          >
            <tab.icon className="w-3.5 h-3.5" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Action and Search Area */}
      {activeTab !== 'course' && (
        <div className="flex flex-col sm:flex-row justify-between items-center bg-white p-4 rounded-2xl border border-slate-200 gap-4 shadow-sm">
          <div className="w-full sm:max-w-md relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input
              type="text"
              placeholder={`Search in ${activeTab} records...`}
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-rose-500 outline-none text-slate-800"
            />
          </div>

          <div className="shrink-0 flex gap-2 w-full sm:w-auto">
            {activeTab === 'admission' && (
              <button
                onClick={exportAdmissionsExcel}
                className="w-full sm:w-auto py-2.5 px-6 font-bold bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                <FileSpreadsheet className="w-4 h-4" /> Export Admission Sheet (.xlsx)
              </button>
            )}
            {activeTab === 'fees' && (
              <button
                onClick={exportPaymentsExcel}
                className="w-full sm:w-auto py-2.5 px-6 font-bold bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer shadow-sm"
              >
                <FileSpreadsheet className="w-4 h-4" /> Export Payment Ledger (.xlsx)
              </button>
            )}
          </div>
        </div>
      )}

      {/* Dynamic Tab Renderers */}
      {loading ? (
        <div className="flex items-center justify-center p-12 min-h-[300px]">
          <div className="w-9 h-9 border-4 border-accent border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <div className="bg-surface rounded-3xl border border-border-subtle overflow-hidden relative">
          
          {/* TAB 1: Admissions Report Table */}
          {activeTab === 'admission' && (
            <div className="overflow-x-auto text-xs">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-surface-light border-b border-border-subtle text-[10px] font-black uppercase tracking-wider text-text-secondary">
                    <th className="px-6 py-4">Student Name</th>
                    <th className="px-6 py-4">Course</th>
                    <th className="px-6 py-4">Mobile contact</th>
                    <th className="px-6 py-4">Admission Date</th>
                    <th className="px-6 py-4">Total fees</th>
                    <th className="px-6 py-4">Paid fees</th>
                    <th className="px-6 py-4">Dues balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {filteredStudents.map(s => (
                    <tr key={s.id} className="hover:bg-white/5 transition-colors">
                      <td className="px-6 py-4 font-bold text-white">{s.name}</td>
                      <td className="px-6 py-4"><span className="bg-accent/5 px-2 py-0.5 border border-accent/10 rounded font-bold text-accent">{s.course}</span></td>
                      <td className="px-6 py-4 font-mono font-medium text-text-secondary">{s.mobile}</td>
                      <td className="px-6 py-4 text-text-secondary">{s.admissionDate}</td>
                      <td className="px-6 py-4 font-mono font-bold">₹{s.totalFees}</td>
                      <td className="px-6 py-4 font-mono text-emerald-400">₹{s.paidFees}</td>
                      <td className={`px-6 py-4 font-mono font-bold ${s.pendingFees > 0 ? 'text-rose-400' : 'text-emerald-400'}`}>₹{s.pendingFees}</td>
                    </tr>
                  ))}
                  {filteredStudents.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-text-secondary italic">No matching admissions found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 2: Fees collection Table */}
          {activeTab === 'fees' && (
            <div className="overflow-x-auto text-xs">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-surface-light border-b border-border-subtle text-[10px] font-black uppercase tracking-wider text-text-secondary">
                    <th className="px-6 py-4">Receipt Number</th>
                    <th className="px-6 py-4">Student Name</th>
                    <th className="px-6 py-4">Paid Amount</th>
                    <th className="px-6 py-4">Payment Mode</th>
                    <th className="px-6 py-4">Transaction Date</th>
                    <th className="px-6 py-4">Balances Dues</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {filteredPayments.map(p => {
                    const payDate = p.date?.toDate ? p.date.toDate() : new Date(p.date || Date.now());
                    return (
                      <tr key={p.id} className="hover:bg-white/5 transition-colors font-mono">
                        <td className="px-6 py-4 font-bold text-white">{p.receiptNumber}</td>
                        <td className="px-6 py-4 text-text-primary uppercase font-sans font-bold">{p.studentName}</td>
                        <td className="px-6 py-4 text-emerald-400 font-extrabold text-sm">₹{p.amount}</td>
                        <td className="px-6 py-4 font-sans font-semibold text-text-secondary">{p.paymentMode}</td>
                        <td className="px-6 py-4 text-text-secondary">{payDate.toLocaleDateString()} {payDate.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</td>
                        <td className="px-6 py-4 text-rose-400 font-bold">₹{p.remainingFees}</td>
                      </tr>
                    );
                  })}
                  {filteredPayments.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-text-secondary italic">No collection records found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 3: Outstanding Ledger Table */}
          {activeTab === 'pending' && (
            <div className="overflow-x-auto text-xs">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-surface-light border-b border-border-subtle text-[10px] font-black uppercase tracking-wider text-text-secondary">
                    <th className="px-6 py-4">Student Name</th>
                    <th className="px-6 py-4">Course Enrolled</th>
                    <th className="px-6 py-4">Mobile contact</th>
                    <th className="px-6 py-4">Dues Balance</th>
                    <th className="px-6 py-4">Due Date installment</th>
                    <th className="px-6 py-4">Address locality</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {filteredStudents.filter(st => st.pendingFees > 0).map(s => (
                    <tr key={s.id} className="hover:bg-white/5 transition-colors">
                      <td className="px-6 py-4 font-bold text-white">{s.name}</td>
                      <td className="px-6 py-4 font-bold text-[#00d4ff]">{s.course}</td>
                      <td className="px-6 py-4 font-mono font-medium text-text-secondary">{s.mobile}</td>
                      <td className="px-6 py-4 font-mono font-black text-rose-400 text-sm">₹{s.pendingFees}</td>
                      <td className="px-6 py-4 font-mono text-yellow-300 font-black">{s.dueDate || 'N/A'}</td>
                      <td className="px-6 py-4 text-text-secondary truncate max-w-[200px]">{s.address || 'Shirpur Jain'}</td>
                    </tr>
                  ))}
                  {students.filter(st => st.pendingFees > 0).length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-emerald-400 italic font-bold">Excellent! Zero outstanding pending ledger dues in database.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* TAB 4: Course Analysis Widgets */}
          {activeTab === 'course' && (
            <div className="p-8 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                
                {courseAnalysisData.map(item => (
                  <div key={item.name} className="p-5 rounded-2xl bg-bg border border-border-subtle flex flex-col justify-between">
                    <div>
                      <h4 className="font-black text-white text-sm tracking-tight mb-1">{item.name}</h4>
                      <p className="text-[10px] uppercase text-text-secondary font-bold select-none">Course Overview</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mt-6">
                      <div className="bg-surface-light p-3 rounded-lg text-center">
                        <p className="text-[9px] text-text-secondary font-black uppercase tracking-widest text-center">Enrolled</p>
                        <p className="text-xl font-bold font-mono mt-1 text-accent">{item.enrolled}</p>
                      </div>
                      <div className="bg-surface-light p-3 rounded-lg text-center">
                        <p className="text-[9px] text-text-secondary font-black uppercase tracking-widest text-center">Prospects</p>
                        <p className="text-xl font-bold font-mono mt-1 text-amber-400">{item.prospects}</p>
                      </div>
                    </div>
                  </div>
                ))}

              </div>
            </div>
          )}

          {/* TAB 5: Enquiry Tracker list */}
          {activeTab === 'enquiry' && (
            <div className="overflow-x-auto text-xs">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-surface-light border-b border-border-subtle text-[10px] font-black uppercase tracking-wider text-text-secondary">
                    <th className="px-6 py-4">Prospect Name</th>
                    <th className="px-6 py-4">Mobile contact</th>
                    <th className="px-6 py-4">Course Enquired</th>
                    <th className="px-6 py-4">Locality Village</th>
                    <th className="px-6 py-4">Enquiry Date</th>
                    <th className="px-6 py-4">Conversion Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle">
                  {filteredEnquiries.map(en => (
                    <tr key={en.id} className="hover:bg-white/5 transition-colors">
                      <td className="px-6 py-4 font-bold text-white">{en.name}</td>
                      <td className="px-6 py-4 font-mono text-text-secondary">{en.mobile}</td>
                      <td className="px-6 py-4 font-bold text-accent">{en.course}</td>
                      <td className="px-6 py-4 text-text-secondary">{en.village}</td>
                      <td className="px-6 py-4 font-mono text-text-secondary">{en.enquiryDate}</td>
                      <td className="px-6 py-4">
                        {en.status === 'converted' ? (
                          <span className="text-emerald-400 font-bold flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Converted Admission
                          </span>
                        ) : (
                          <span className="text-amber-400 font-bold uppercase tracking-widest text-[9px] px-2 py-0.5 rounded border border-amber-500/15">
                            Under Consultation
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredEnquiries.length === 0 && (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-text-secondary italic">No enquiry records found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}

        </div>
      )}

      {/* System Audit Information bar */}
      <div className="bg-surface p-6 rounded-3xl border border-dashed border-border-subtle flex flex-col sm:flex-row items-center justify-between text-xs text-text-secondary gap-4">
        <div>
          <h4 className="font-bold text-text-primary mb-1">Backup Restore & Integrity Nodes</h4>
          <span>Always download a offline ERP database backup (.JSON) periodically to protect your institutional values.</span>
        </div>
        <div className="text-right font-mono shrink-0 select-none">
          Tunnel: Encrypted SSL<br />
          Host Node: DIPs-Shirpur-DB
        </div>
      </div>

    </div>
  );
}
