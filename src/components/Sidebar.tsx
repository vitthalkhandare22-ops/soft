import { NavLink } from 'react-router-dom';
import { auth } from '../lib/firebase';
import { signOut, User } from 'firebase/auth';
import { 
  LayoutDashboard, 
  Users, 
  IndianRupee, 
  Clock, 
  MessageSquare, 
  FileText, 
  LogOut,
  GraduationCap,
  HelpCircle,
  Settings,
  Bell
} from 'lucide-react';

interface SidebarProps {
  user: User;
  role: string | null;
}

export default function Sidebar({ user, role }: SidebarProps) {
  const sections = [
    {
      title: 'MAIN',
      items: [
        { icon: LayoutDashboard, label: 'Dashboard', path: '/' },
      ]
    },
    {
      title: 'STUDENTS',
      items: [
        { icon: HelpCircle, label: 'Admission Enquiries', path: '/enquiries' },
        { icon: Users, label: 'Active Students', path: '/students' },
      ]
    },
    {
      title: 'FINANCE',
      items: [
        { icon: IndianRupee, label: 'Fees Collection', path: '/fees' },
        { icon: Clock, label: 'Pending installment', path: '/pending' },
      ]
    },
    {
      title: 'ADMINISTRATIVE',
      items: [
        { icon: MessageSquare, label: 'SMS Module', path: '/sms' },
        { icon: FileText, label: 'Reports Book', path: '/reports' },
        { icon: Settings, label: 'Settings Panel', path: '/settings' },
      ]
    }
  ];

  return (
    <aside className="w-64 bg-[#0f172a] text-slate-300 flex flex-col h-screen sticky top-0 shrink-0 select-none shadow-xl z-20">
      {/* Brand box resembling "MediCare General Hospital" */}
      <div className="p-5 border-b border-slate-800/50 flex items-center gap-3 bg-[#0b0f19]">
        <div className="w-10 h-10 bg-rose-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-rose-600/30 shrink-0">
          <GraduationCap className="w-5.5 h-5.5" />
        </div>
        <div className="overflow-hidden">
          <h1 className="text-sm font-black text-white tracking-wide truncate">DIPs Computers</h1>
          <p className="text-[10px] text-slate-400 tracking-wider">Student ERP System</p>
        </div>
      </div>

      {/* Navigation list */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
        {sections.map((section) => (
          <div key={section.title} className="space-y-1">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-3 mb-2">
              {section.title}
            </p>
            <div className="space-y-0.5">
              {section.items.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) => `
                    flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold tracking-wide transition-all duration-150 group
                    ${isActive 
                      ? 'bg-rose-600 text-white shadow-md shadow-rose-600/10' 
                      : 'text-slate-400 hover:bg-slate-800/65 hover:text-white'}
                  `}
                >
                  <item.icon className="w-4.5 h-4.5 shrink-0" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Profile Card at Bottom */}
      <div className="p-4 border-t border-slate-800/80 bg-[#0b0f19] space-y-3">
        <div className="flex items-center gap-3">
          {user.photoURL ? (
            <img src={user.photoURL} alt="" className="w-9 h-9 rounded-full object-cover border border-slate-700 shadow-md" />
          ) : (
            <div className="w-9 h-9 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-rose-500 font-bold uppercase text-xs">
              {user.displayName?.[0] || 'A'}
            </div>
          )}
          <div className="overflow-hidden">
            <p className="text-xs font-bold text-white truncate leading-tight">{user.displayName || 'System Admin'}</p>
            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">{role || 'ADMIN'}</p>
          </div>
        </div>

        <button
          onClick={() => signOut(auth)}
          className="w-full flex items-center justify-center gap-2 py-2 rounded-xl text-[11px] font-bold text-rose-400 border border-rose-500/10 hover:bg-rose-500/10 transition-colors uppercase tracking-wider"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </aside>
  );
}
