import { useState, useEffect } from 'react';
import { collection, query, getDocs, orderBy, limit } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { motion } from 'motion/react';
import { 
  MessageSquare, 
  Send, 
  History, 
  CheckCircle2, 
  XCircle,
  ExternalLink
} from 'lucide-react';
import { format } from 'date-fns';

export default function SMSModule() {
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchLogs() {
      try {
        const q = query(collection(db, "sms_logs"), orderBy("timestamp", "desc"), limit(50));
        const snap = await getDocs(q);
        setLogs(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }
    fetchLogs();
  }, []);

  return (
    <div className="max-w-5xl mx-auto space-y-8 text-text-primary px-4">
      <div className="flex justify-between items-end">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 tracking-tight">SMS Alerts & Marketing</h1>
          <p className="text-slate-500 text-sm mt-1">History of automated notification routes and manual student campaigns.</p>
        </div>
        <div className="flex gap-4 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
          <div className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> DELIVERED</div>
          <div className="flex items-center gap-1.5"><XCircle className="w-3.5 h-3.5 text-rose-500" /> FAILED</div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-200/60 flex items-center justify-between bg-slate-50">
          <h3 className="font-bold text-slate-800 flex items-center gap-2 text-sm">
            <History className="w-4.5 h-4.5 text-rose-600" />
            Outbound Notification Log (Last 50 messages)
          </h3>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Dynamic Stream</p>
        </div>

        <div className="divide-y divide-slate-100">
          {logs.map((log) => (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              key={log.id}
              className="p-6 hover:bg-slate-50/50 transition-colors flex items-start gap-4"
            >
              <div className={`p-3 rounded-2xl shrink-0 ${log.type === 'Payment' ? 'bg-emerald-50' : 'bg-rose-5'}`}>
                {log.type === 'Payment' ? (
                  <CheckCircle2 className={`w-6 h-6 ${log.status === 'success' ? 'text-emerald-500' : 'text-slate-400'}`} />
                ) : (
                  <MessageSquare className="w-6 h-6 text-rose-600" />
                )}
              </div>
              
              <div className="flex-1 space-y-1.5 min-w-0">
                <div className="flex justify-between items-center">
                  <h4 className="font-bold text-slate-800 text-sm truncate">{log.studentName}</h4>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest bg-slate-100 px-2 py-0.5 rounded border border-slate-200/60 shrink-0">
                    {log.timestamp ? format(log.timestamp.toDate(), 'MMM dd, HH:mm') : 'Just now'}
                  </span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-xs font-bold text-slate-500 tracking-wider bg-slate-50 px-2 py-0.5 rounded border border-slate-150">{log.mobile}</span>
                  <span className={`text-[9px] font-black px-2 py-0.5 rounded-full uppercase tracking-widest border ${log.status === 'success' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-rose-50 text-rose-600 border-rose-100'}`}>
                    {log.status === 'success' ? 'Sent' : 'Failed'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 bg-slate-50 p-3.5 rounded-xl border border-slate-150 italic leading-relaxed">
                  "{log.message}"
                </p>
              </div>
            </motion.div>
          ))}
          
          {logs.length === 0 && !loading && (
            <div className="p-20 text-center flex flex-col items-center">
              <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mb-4 border border-slate-200">
                <MessageSquare className="w-8 h-8 text-slate-400 opacity-60" />
              </div>
              <p className="text-slate-700 font-bold text-sm">No SMS history recorded yet.</p>
              <p className="text-xs text-slate-400 mt-1">Transaction logs will automatically stream as SMS notifications trigger.</p>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-rose-50/50 p-8 rounded-2xl border border-rose-100 relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:scale-110 transition-transform select-none">
            <ExternalLink className="w-24 h-24 text-rose-600" />
          </div>
          <h4 className="text-lg font-bold mb-1 text-rose-700">Fast2SMS Gateway Integration</h4>
          <p className="text-slate-500 text-xs mb-6 leading-relaxed">Currently using Bulk V2 route for transaction alerts and pending fee reminders at DIPS ERP.</p>
          <a 
            href="https://www.fast2sms.com/dashboard/home" 
            target="_blank" 
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 bg-rose-600 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-rose-500 transition-all shadow-md shadow-rose-600/10 text-xs cursor-pointer"
          >
            Go to FAST2SMS Gateway <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
        <div className="bg-white p-8 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-center">
          <h4 className="text-base font-bold text-slate-800 mb-3">ERP Template Guidelines</h4>
          <ul className="space-y-2.5 text-xs text-slate-500">
            <li className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-600 mt-1.5 shrink-0"></span>
              Keep messages under 160 characters to avoid multiple fast2sms counts.
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-600 mt-1.5 shrink-0"></span>
              Include institute name "DIPs Computers" prefix to satisfy compliance rules.
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-600 mt-1.5 shrink-0"></span>
              Personalize with students exact name, registered mobile, and invoice status.
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
