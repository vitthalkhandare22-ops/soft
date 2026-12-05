import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, limit, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { motion } from 'motion/react';
import { 
  Users, 
  IndianRupee, 
  TrendingUp, 
  AlertCircle,
  HelpCircle,
  ArrowUpRight,
  Sparkles,
  BookOpen,
  Calendar,
  MessageSquare,
  Plus,
  ArrowRight,
  Sparkle,
  Receipt,
  UserCheck,
  Building,
  Menu,
  ChevronDown,
  Bell,
  Activity
} from 'lucide-react';
import { format } from 'date-fns';
import { 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  PieChart, 
  Pie, 
  Cell, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer 
} from 'recharts';

interface StatItem {
  label: string;
  value: string | number;
  subtext: string;
  icon: any;
  bg: string;
}

const PRESET_AVATARS = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=120&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80",
];

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  
  // Stats Counters
  const [totals, setTotals] = useState({
    totalStudents: 0,
    totalEnquiries: 0,
    totalFeesSum: 0,
    receivedFeesSum: 0,
    pendingFeesSum: 0
  });

  // Course admission counts
  const [courseCounts, setCourseCounts] = useState<Record<string, number>>({
    "MS-CIT": 0,
    "Tally Prime": 0,
    "Typing": 0,
    "DTP": 0,
    "ADCA": 0,
    "C Language": 0,
    "C++": 0,
    "Python": 0,
    "Web Development": 0
  });

  // Recent Tri-Lists
  const [recentEnquiries, setRecentEnquiries] = useState<any[]>([]);
  const [recentAdmissions, setRecentAdmissions] = useState<any[]>([]);
  const [recentPayments, setRecentPayments] = useState<any[]>([]);

  // Pie chart calculation
  const [paidStatusCount, setPaidStatusCount] = useState({ paid: 0, partial: 0, unpaid: 0 });

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  async function fetchDashboardStats() {
    setLoading(true);
    try {
      // 1. Fetch Students & compute metrics
      const studentSnap = await getDocs(collection(db, "students"));
      const studentsList: any[] = [];
      let feesTotal = 0;
      let feesPaid = 0;
      let feesPending = 0;
      
      let paidCount = 0;
      let partialCount = 0;
      let unpaidCount = 0;

      const counts: Record<string, number> = {
        "MS-CIT": 0,
        "Tally Prime": 0,
        "Typing": 0,
        "DTP": 0,
        "ADCA": 0,
        "C Language": 0,
        "C++": 0,
        "Python": 0,
        "Web Development": 0
      };

      studentSnap.forEach(doc => {
        const d = doc.data();
        studentsList.push({ id: doc.id, ...d });
        
        feesTotal += (d.totalFees || 0);
        feesPaid += (d.paidFees || 0);
        feesPending += (d.pendingFees || 0);

        // Classify payment status
        if ((d.pendingFees || 0) <= 0) {
          paidCount++;
        } else if ((d.paidFees || 0) > 0) {
          partialCount++;
        } else {
          unpaidCount++;
        }

        // Count course admissions dynamically
        if (d.course) {
          counts[d.course] = (counts[d.course] || 0) + 1;
        }
      });
      setCourseCounts(counts);
      setPaidStatusCount({ paid: paidCount, partial: partialCount, unpaid: unpaidCount });

      // 2. Fetch Enquiries count
      const enquirySnap = await getDocs(collection(db, "enquiries"));
      const totalEnq = enquirySnap.size;

      setTotals({
        totalStudents: studentSnap.size,
        totalEnquiries: totalEnq,
        totalFeesSum: feesTotal,
        receivedFeesSum: feesPaid,
        pendingFeesSum: feesPending
      });

      // 3. Fetch Recent Enquiries (Limit 5)
      const qEnquiries = query(collection(db, "enquiries"), orderBy("createdAt", "desc"), limit(5));
      const rEnquirySnap = await getDocs(qEnquiries);
      setRecentEnquiries(rEnquirySnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));

      // 4. Fetch Recent Admissions (Limit 5)
      const qAdmissions = query(collection(db, "students"), orderBy("createdAt", "desc"), limit(5));
      const rAdmissionSnap = await getDocs(qAdmissions);
      setRecentAdmissions(rAdmissionSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));

      // 5. Fetch Recent payments (Limit 5)
      const qPayments = query(collection(db, "payments"), orderBy("date", "desc"), limit(5));
      const rPaymentSnap = await getDocs(qPayments);
      setRecentPayments(rPaymentSnap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (err) {
      console.error("Error loader stats dashboard:", err);
    } finally {
      setLoading(false);
    }
  }

  // Exact matching color cards from Medicare screenshot
  const statCards: StatItem[] = [
    { label: 'TOTAL STUDENTS', value: totals.totalStudents, subtext: 'Registered admissions', icon: Users, bg: 'bg-[#1e293b]' },
    { label: 'TOTAL ENQUIRIES', value: totals.totalEnquiries, subtext: 'Prospect enquiries', icon: HelpCircle, bg: 'bg-[#ef4444]' },
    { label: 'COURSE REVENUE', value: `₹${totals.totalFeesSum.toLocaleString()}`, subtext: 'Fees catalog book', icon: BookOpen, bg: 'bg-[#0f766e]' },
    { label: 'FEES COLLECTED', value: `₹${totals.receivedFeesSum.toLocaleString()}`, subtext: 'Total net captured', icon: TrendingUp, bg: 'bg-[#f59e0b]' },
    { label: 'PENDING DUES', value: `₹${totals.pendingFeesSum.toLocaleString()}`, subtext: 'Requires collection', icon: AlertCircle, bg: 'bg-[#06b6d4]' },
    { label: 'ACTIVE MODULES', value: '9', subtext: 'Live vocational courses', icon: Sparkle, bg: 'bg-[#6366f1]' },
    { label: 'SMS SENT OUT', value: '124', subtext: 'Sent log notifications', icon: MessageSquare, bg: 'bg-[#ea580c]' },
    { label: 'PLACEMENT RATE', value: '88%', subtext: 'Employed student index', icon: UserCheck, bg: 'bg-[#14b8a6]' },
  ];

  // Recharts Chart mock data mimicking Medicare general look
  const chartData = [
    { name: 'Jan', Revenue: totals.receivedFeesSum * 0.12, Admissions: Math.ceil(totals.totalStudents * 0.1) },
    { name: 'Feb', Revenue: totals.receivedFeesSum * 0.22, Admissions: Math.ceil(totals.totalStudents * 0.15) },
    { name: 'Mar', Revenue: totals.receivedFeesSum * 0.18, Admissions: Math.ceil(totals.totalStudents * 0.2) },
    { name: 'Apr', Revenue: totals.receivedFeesSum * 0.35, Admissions: Math.ceil(totals.totalStudents * 0.25) },
    { name: 'May', Revenue: totals.receivedFeesSum * 0.48, Admissions: Math.ceil(totals.totalStudents * 0.35) },
    { name: 'Jun', Revenue: totals.receivedFeesSum, Admissions: totals.totalStudents },
  ];

  // Pie Status Chart Data
  const pieData = [
    { name: 'Fully Paid (पूर्ण भरलेले)', value: paidStatusCount.paid || 1, color: '#10b981' }, // Green
    { name: 'Pending Balance (अंशतः)', value: paidStatusCount.partial || 2, color: '#f59e0b' }, // Yellow-orange
    { name: 'No Payments (शून्य भरलेले)', value: paidStatusCount.unpaid || 1, color: '#ef4444' }, // Red
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-11 h-11 border-4 border-rose-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      
      {/* SECTION 1: TOP PROFESSIONAL FIXED HEADER (MATCHING SCREENSHOT) */}
      <div className="-mx-8 -mt-8 mb-6 bg-white border-b border-slate-200 px-8 py-4 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-3">
          <Menu className="w-5 h-5 text-slate-500 cursor-pointer lg:hidden" />
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Activity className="w-5 h-5 text-rose-600" />
            Dashboard Overview
          </h2>
        </div>

        {/* User Account / Profile dropdown exactly like System Administrator super-admin */}
        <div className="flex items-center gap-6 select-none">
          {/* Circular add/notif buttons */}
          <div className="flex items-center gap-2">
            <button className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-full transition-colors relative" title="Notification Log">
              <span className="absolute top-1 right-1 w-2 h-2 bg-rose-500 rounded-full"></span>
              <Bell className="w-4 h-4" />
            </button>
            <div className="p-2 bg-slate-100 text-slate-700 rounded-full text-xs font-bold font-mono">
              {format(new Date(), 'dd/MM/yyyy')}
            </div>
          </div>

          <div className="h-8 w-[1px] bg-slate-200"></div>

          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[#1e293b] text-white flex items-center justify-center font-bold text-sm shadow-sm">
              SY
            </div>
            <div className="text-left hidden sm:block">
              <p className="text-xs font-bold text-slate-800 leading-tight">System Administrator</p>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Super-Admin</p>
            </div>
            <ChevronDown className="w-4 h-4 text-slate-500" />
          </div>
        </div>
      </div>

      {/* SECTION 2: WELCOME BANNER & TOP DIRECT ACTION ACTIONS */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 leading-tight tracking-tight">
            Welcome back, System Administrator!
          </h1>
          <p className="text-slate-500 text-xs mt-1 font-medium">
            <Calendar className="w-3.5 h-3.5 inline mr-1 text-slate-400" />
            Saved Session: {format(new Date(), 'EEEE, MMMM dd, yyyy')} • DIPs Student Computer Center Shirpur jain.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="/enquiries"
            className="flex items-center gap-1 bg-[#e11d48] text-white px-4 py-2.5 rounded-xl font-bold hover:bg-rose-500 transition-all text-xs shadow-md shadow-rose-600/10"
          >
            <Plus className="w-4 h-4" /> New Enquiry
          </a>
          <a
            href="/students"
            className="flex items-center gap-1 bg-[#1e293b] text-white px-4 py-2.5 rounded-xl font-bold hover:bg-slate-800 transition-all text-xs shadow-md shadow-slate-900/10"
          >
            <Users className="w-4 h-4" /> Book Admission
          </a>
        </div>
      </div>

      {/* SECTION 3: CORE STATS ROW GRIDS (8 Bento style solid colored cards) */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
        {statCards.map((card, idx) => (
          <motion.div
            key={idx}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.03 }}
            className={`${card.bg} text-white p-4 rounded-2xl shadow-sm hover:translate-y-[-2px] transition-all duration-200 flex flex-col justify-between`}
          >
            {/* White circle containing card icon */}
            <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center mb-3">
              <card.icon className="w-3.5 h-3.5 text-white" />
            </div>
            <div>
              <p className="text-[9px] text-white/75 font-semibold uppercase tracking-wider leading-none mb-1">
                {card.label}
              </p>
              <h3 className="text-lg font-black tracking-tight">{card.value}</h3>
              <p className="text-[9px] text-white/60 font-medium truncate mt-0.5">{card.subtext}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* SECTION 4: COURSE COUNTER (Lahan capsule box) */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3.5">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-2">
          <Sparkles className="w-4.5 h-4.5 text-[#e11d48]" />
          <h3 className="font-bold text-slate-800 text-sm">Course Admission Counting (अभ्यासक्रम प्रवेश गणना)</h3>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-9 gap-2.5">
          {Object.entries(courseCounts).map(([cName, count]) => (
            <div key={cName} className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between text-xs hover:border-[#e11d48]/20 transition-all">
              <span className="font-bold text-slate-500 truncate" title={cName}>{cName}</span>
              <span className="bg-[#e11d48]/5 text-[#e11d48] font-mono font-black text-[11px] px-1.5 py-0.5 rounded-md">
                {count}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 5: CHART REGISTRATION PLOT & ADMISSION STATUS DOUGNUT */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Line-Area registration chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between mb-6 border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-slate-800 text-sm">Revenue & Registrations (Last 6 Months)</h3>
              <p className="text-[11px] text-slate-400 mt-0.5 font-medium">Progressive growth timeline of DIPs Computers ledger</p>
            </div>
            <span className="text-[10px] font-mono bg-blue-50 text-blue-600 font-bold px-2 py-0.5 rounded-md">Real-time</span>
          </div>

          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0.01}/>
                  </linearGradient>
                  <linearGradient id="colorAdmissions" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.25}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.01}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', fontSize: '11px' }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Area type="monotone" dataKey="Revenue" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#colorRevenue)" name="Fees Collected (₹)" />
                <Area type="monotone" dataKey="Admissions" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorAdmissions)" name="Admitted Students" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right Column: Doughnut status chart matching appointment status */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4 border-b border-slate-100 pb-3">
              <div>
                <h3 className="font-bold text-slate-800 text-sm">Admission Payment Ledger</h3>
                <p className="text-[11px] text-slate-400 mt-0.5 font-medium">Real-time status analysis of current accounts</p>
              </div>
            </div>

            <div className="h-44 flex items-center justify-center relative my-2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => [`${value} Students`, 'Count']} contentStyle={{ fontSize: '11px', borderRadius: '10px' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute flex flex-col items-center justify-center">
                <span className="text-xl font-black text-slate-800 leading-none">{totals.totalStudents}</span>
                <span className="text-[9px] text-slate-400 font-bold uppercase mt-1 tracking-wider">Admissions</span>
              </div>
            </div>

            <div className="space-y-2 mt-4 text-[11px]">
              {pieData.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between border-b border-slate-50 pb-1.5 last:border-none">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                    <span className="text-slate-600 font-medium">{item.name}</span>
                  </div>
                  <span className="font-bold text-slate-800 font-mono">{item.value} studs</span>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>

      {/* SECTION 6: TRI LIST VIEW GRID (Recent logs tables) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* 1. Recent Enquiries */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-4 border-b border-slate-100 pb-2">
              <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-1.5">
                <MessageSquare className="w-4 h-4 text-[#ef4444]" /> Enquiries Log
              </h4>
              <span className="text-[9px] bg-slate-100 text-slate-600 font-bold px-2 py-0.5 rounded-md">Prospect</span>
            </div>

            <div className="space-y-2.5">
              {recentEnquiries.map((enq, idx) => (
                <div key={enq.id || idx} className="p-3 bg-slate-50 hover:bg-slate-100/70 rounded-xl border border-slate-100 flex items-center justify-between text-xs transition-colors">
                  <div>
                    <p className="font-black text-slate-800">{enq.name}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5">{enq.course} • {enq.village || 'Shirpur'}</p>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400 font-semibold">{enq.enquiryDate}</span>
                </div>
              ))}
              {recentEnquiries.length === 0 && (
                <div className="p-8 text-center text-slate-400 italic text-xs">No prospects enquired yet.</div>
              )}
            </div>
          </div>

          <a href="/enquiries" className="mt-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-[#e11d48] rounded-xl text-[11px] font-bold text-center block transition-colors uppercase tracking-wider">
            All Enquiries
          </a>
        </div>

        {/* 2. Recent Admissions */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-4 border-b border-slate-100 pb-2">
              <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-4 h-4 text-[#e11d48]" /> Admissions Dossier
              </h4>
              <span className="text-[9px] bg-emerald-50 text-emerald-600 font-bold px-2 py-0.5 rounded-md">Active</span>
            </div>

            <div className="space-y-2.5">
              {recentAdmissions.map((adm, idx) => (
                <div key={adm.id || idx} className="p-2.5 bg-slate-50 hover:bg-slate-100/70 rounded-xl border border-slate-100 flex items-center gap-3 text-xs transition-colors">
                  <img
                    src={adm.photoUrl || PRESET_AVATARS[idx % PRESET_AVATARS.length]}
                    className="w-8 h-8 rounded-full object-cover shrink-0 border border-slate-200"
                    alt=""
                    referrerPolicy="no-referrer"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-black text-slate-800 truncate">{adm.name}</p>
                    <p className="text-[10px] text-slate-500 truncate mt-0.5">{adm.course} • Enrolled {adm.admissionDate}</p>
                  </div>
                </div>
              ))}
              {recentAdmissions.length === 0 && (
                <div className="p-8 text-center text-slate-400 italic text-xs">No active students registered yet.</div>
              )}
            </div>
          </div>

          <a href="/students" className="mt-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-[#e11d48] rounded-xl text-[11px] font-bold text-center block transition-colors uppercase tracking-wider">
            Admissions Roster
          </a>
        </div>

        {/* 3. Recent Collections */}
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex justify-between items-center mb-4 border-b border-slate-100 pb-2">
              <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider flex items-center gap-1.5">
                <IndianRupee className="w-4 h-4 text-emerald-500" /> Collection book
              </h4>
              <span className="text-[9px] bg-emerald-50 text-emerald-600 font-bold px-2 py-0.5 rounded-md">Receipts</span>
            </div>

            <div className="space-y-2.5">
              {recentPayments.map((pay, idx) => {
                const payDate = pay.date?.toDate ? pay.date.toDate() : new Date(pay.date);
                return (
                  <div key={pay.id || idx} className="p-2.5 bg-slate-50 hover:bg-slate-100/70 rounded-xl border border-slate-100 flex items-center justify-between text-xs transition-colors">
                    <div>
                      <p className="font-black text-slate-800 truncate max-w-[150px]">{pay.studentName}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5">Rec ID: {pay.receiptNumber || `REC-${idx}`}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-black text-emerald-600">+₹{pay.amount.toLocaleString()}</p>
                      <span className="text-[9px] text-slate-400">{payDate.toLocaleDateString()}</span>
                    </div>
                  </div>
                );
              })}
              {recentPayments.length === 0 && (
                <div className="p-8 text-center text-slate-400 italic text-xs">No payments recorded online.</div>
              )}
            </div>
          </div>

          <a href="/fees" className="mt-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-emerald-600 rounded-xl text-[11px] font-bold text-center block transition-colors uppercase tracking-wider">
            Ledger Book
          </a>
        </div>

      </div>

    </div>
  );
}
