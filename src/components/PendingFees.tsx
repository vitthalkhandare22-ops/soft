import { useState, useEffect } from 'react';
import { collection, query, where, getDocs, orderBy, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { COURSES } from '../constants';
import { motion } from 'motion/react';
import { 
  AlertCircle, 
  Search, 
  Send, 
  Phone,
  Calendar,
  Filter,
  Users
} from 'lucide-react';
import { format, isPast, parseISO } from 'date-fns';

export default function PendingFees() {
  const [students, setStudents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCourse, setFilterCourse] = useState('All');
  const [sendingSms, setSendingSms] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    fetchPendingStudents();
  }, []);

  async function fetchPendingStudents() {
    try {
      const q = query(collection(db, "students"), where("pendingFees", ">", 0), orderBy("pendingFees", "desc"));
      const snap = await getDocs(q);
      const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setStudents(list);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  const sendReminder = async (student: any) => {
    setSendingSms(student.id);
    setNotice(null);
    const message = `Reminder: Dear ${student.name}, your pending fees of ₹${student.pendingFees} are due. Please contact DIPs Computers to avoid any inconvenience.`;
    const mobileStr = String(student.mobile || '').trim();
    try {
      const res = await fetch('/api/sms/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mobile: mobileStr,
          message
        })
      });
      const data = await res.json();
      const succeeded = res.ok && data.status === 'success';

      if (mobileStr.length >= 10) {
        try {
          await addDoc(collection(db, "sms_logs"), {
            studentId: student.id,
            studentName: student.name,
            mobile: mobileStr,
            message,
            type: 'Reminder',
            status: succeeded ? 'success' : 'failed',
            timestamp: serverTimestamp()
          });
        } catch (logErr) {
          console.error("Failed to log SMS:", logErr);
        }
      }

      if (succeeded) {
        setNotice({ type: 'success', text: `Reminder logged for ${student.name}.` });
      } else {
        setNotice({ type: 'error', text: data.error || 'Failed to send reminder.' });
      }
    } catch (err) {
      console.error(err);
      setNotice({ type: 'error', text: 'Error sending reminder.' });
    } finally {
      setSendingSms(null);
    }
  };

  const filterCourses = ['All', ...COURSES];

  const filtered = students.filter(s => {
    const matchesSearch = s.name.toLowerCase().includes(searchTerm.toLowerCase()) || s.mobile.includes(searchTerm);
    const matchesCourse = filterCourse === 'All' || s.course === filterCourse;
    return matchesSearch && matchesCourse;
  });

  return (
    <div className="max-w-7xl mx-auto space-y-6 px-4">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold text-slate-800 tracking-tight">Pending Fees & Dues</h2>
          <p className="text-slate-500 text-sm mt-1">Track and send remnants / automatic SMS alerts for outstanding student invoices.</p>
        </div>
        <div className="bg-rose-50 text-rose-600 px-4 py-2 rounded-xl border border-rose-200 flex items-center gap-2 font-bold text-sm shadow-sm">
          <AlertCircle className="w-4 h-4" />
          {students.length} Students Pending
        </div>
      </div>

      {notice && (
        <div className={`px-4 py-3 rounded-xl border text-sm font-semibold flex items-center justify-between ${notice.type === 'success' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} className="text-xs underline ml-4 cursor-pointer">Dismiss</button>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="md:col-span-2 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search student by name or contact..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3 bg-white border border-slate-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-800"
          />
        </div>
        <div className="relative text-slate-800">
          <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
          <select
            value={filterCourse}
            onChange={(e) => setFilterCourse(e.target.value)}
            className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-xl shadow-sm focus:outline-none focus:ring-2 focus:ring-rose-500 appearance-none flex items-center text-slate-700 font-medium"
          >
            {filterCourses.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>
        <div className="bg-white px-4 py-3 rounded-xl border border-slate-250 shadow-sm flex items-center gap-3">
          <div className="w-9 h-9 bg-rose-50 rounded-lg flex items-center justify-center shrink-0">
            <Users className="w-4.5 h-4.5 text-rose-500" />
          </div>
          <div>
            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest leading-none mb-1">Total Outstanding</p>
            <p className="text-base font-black text-rose-600">₹{filtered.reduce((acc, curr) => acc + curr.pendingFees, 0).toLocaleString()}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((student) => {
          const isOverdue = student.dueDate && isPast(parseISO(student.dueDate));
          return (
            <motion.div
              layout
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              key={student.id}
              className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden group hover:border-rose-450 transition-all flex flex-col justify-between"
            >
              {isOverdue && (
                <div className="absolute top-0 right-0 bg-rose-600 text-white text-[9px] font-black px-3 py-1 rounded-bl-xl uppercase tracking-widest shadow-sm">
                  Overdue
                </div>
              )}
              
              <div className="flex flex-col h-full justify-between">
                <div>
                  <div className="mb-4">
                    <h3 className="font-bold text-slate-800 text-base">{student.name}</h3>
                    <p className="text-xs text-slate-500 mt-1 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-rose-500/80" /> {student.mobile}
                    </p>
                  </div>

                  <div className="space-y-2.5 flex-1 mb-6 text-xs text-slate-600">
                    <div className="flex justify-between items-center">
                      <span>Course:</span>
                      <span className="font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded">{student.course}</span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span>Upcoming installment:</span>
                      <span className="font-bold text-slate-800">₹{student.installmentAmount}</span>
                    </div>
                    <div className="flex justify-between items-center p-3 bg-rose-50/50 rounded-xl border border-rose-100">
                      <span className="text-rose-600 font-bold uppercase text-[9px] tracking-widest">Balance Dues</span>
                      <span className="text-xl font-black text-rose-600">₹{student.pendingFees}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400">
                      <Calendar className="w-3.5 h-3.5 text-rose-500" />
                      Due Date: {student.dueDate ? format(parseISO(student.dueDate), 'MMM dd, yyyy') : 'No Date Set'}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => sendReminder(student)}
                  disabled={sendingSms === student.id}
                  className="w-full flex items-center justify-center gap-2 bg-rose-600 text-white py-2.5 rounded-xl text-xs font-bold hover:bg-rose-500 transition-all active:scale-95 disabled:opacity-50 shadow-md shadow-rose-600/10 cursor-pointer"
                >
                  {sendingSms === student.id ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      Send SMS Reminder
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>
      
      {filtered.length === 0 && !loading && (
        <div className="flex flex-col items-center justify-center p-20 text-text-secondary">
          <CheckCircle2 className="w-16 h-16 mb-4 opacity-10" />
          <p className="font-bold">No pending fees! Everyone is up to date.</p>
        </div>
      )}
    </div>
  );
}

const CheckCircle2 = ({ className }: { className?: string }) => (
  <svg className={className} xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/><path d="m9 12 2 2 4-4"/></svg>
);
