import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { motion } from 'motion/react';
import { 
  Settings as SettingsIcon,
  Save, 
  MapPin, 
  User, 
  Mail, 
  Globe, 
  Phone, 
  GraduationCap, 
  Plus, 
  Trash2, 
  AlertTriangle 
} from 'lucide-react';

export default function Settings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  
  // Organization profile settings
  const [profile, setProfile] = useState({
    instituteName: 'DIPs Computers',
    directorName: 'DIPAK MADHAV KHANDARE (Patil)',
    address: 'Near Bank of Maharashtra, Yeole Complex, Shirpur Jain, Tq. Malegaon Dist.Washim 444504',
    email: 'dipscomputers@gmail.com',
    website: 'www.dipscomputers.com',
    phone1: '9049102035',
    phone2: '9404274235',
    systemName: 'DIPs Educational ERP',
    version: 'v2.1',
    logoUrl: '/logo.png'
  });

  // Dynamic courses management 
  const [courses, setCourses] = useState<string[]>([
    "MS-CIT", "Tally Prime", "Typing", "DTP", "ADCA", "C Language", "C++", "Python", "Java", "Web Development", "Graphic Design"
  ]);
  const [newCourse, setNewCourse] = useState('');

  useEffect(() => {
    fetchSettings();
  }, []);

  async function fetchSettings() {
    setLoading(true);
    try {
      // Fetch org profile doc
      const docRef = doc(db, 'settings', 'profile');
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setProfile(prev => ({ ...prev, ...docSnap.data() }));
      } else {
        // Bootstrap standard settings
        await setDoc(docRef, profile);
      }

      // Fetch courses doc
      const coursesRef = doc(db, 'settings', 'courses');
      const coursesSnap = await getDoc(coursesRef);
      if (coursesSnap.exists() && coursesSnap.data().list) {
        setCourses(coursesSnap.data().list);
      } else {
        // Bootstrap courses
        await setDoc(coursesRef, { list: courses });
      }
    } catch (err) {
      console.error("Error loading settings:", err);
    } finally {
      setLoading(false);
    }
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'profile'), profile);
      alert("Institute settings updated successfully!");
    } catch (err) {
      console.error("Failed saving profile:", err);
      alert("Failed saving database settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleAddCourse = async () => {
    if (!newCourse.trim()) return;
    if (courses.includes(newCourse.trim())) {
      alert("Course already exists!");
      return;
    }
    const updated = [...courses, newCourse.trim()];
    setCourses(updated);
    setNewCourse('');
    try {
      await setDoc(doc(db, 'settings', 'courses'), { list: updated });
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteCourse = async (courseName: string) => {
    if (window.confirm(`Are you sure you want to remove ${courseName} from the lists?`)) {
      const updated = courses.filter(c => c !== courseName);
      setCourses(updated);
      try {
        await setDoc(doc(db, 'settings', 'courses'), { list: updated });
      } catch (err) {
        console.error(err);
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[300px]">
        <div className="w-10 h-10 border-4 border-accent border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 px-4 text-text-primary">
      <div>
        <h1 className="text-3xl font-black tracking-tight flex items-center gap-2">
          <SettingsIcon className="w-8 h-8 text-accent animate-spin" style={{ animationDuration: '6s' }} /> Settings & Configuration
        </h1>
        <p className="text-text-secondary mt-1">Configure DIPs educational preferences, courses catalogs & institute metadata.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Profile Card details */}
        <div className="lg:col-span-8 bg-surface border border-border-subtle p-8 rounded-3xl shadow-sm space-y-6">
          <div className="border-b border-border-subtle pb-4">
            <h3 className="text-xl font-bold flex items-center gap-2 text-white">
              🖥️ Corporate Identity & Metadata
            </h3>
            <p className="text-sm text-text-secondary mt-1">These values are automatically embedded into your WhatsApp reminders, receipts, reports, and headers.</p>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              <div className="space-y-1.5Col">
                <label className="text-xs font-black uppercase tracking-wider text-text-secondary flex items-center gap-1.5 mb-1">
                  <GraduationCap className="w-4 h-4 text-accent" /> Institute Logo Title
                </label>
                <input
                  required
                  type="text"
                  value={profile.instituteName}
                  onChange={e => setProfile({ ...profile, instituteName: e.target.value })}
                  className="w-full px-4 py-2.5 bg-bg border border-border-subtle rounded-xl text-sm focus:ring-2 focus:ring-accent outline-none text-text-primary"
                />
              </div>

              <div className="space-y-1.5 col-span-1">
                <label className="text-xs font-black uppercase tracking-wider text-text-secondary flex items-center gap-1.5 mb-1">
                  <User className="w-4 h-4 text-accent" /> Director / Admin Name
                </label>
                <input
                  required
                  type="text"
                  value={profile.directorName}
                  onChange={e => setProfile({ ...profile, directorName: e.target.value })}
                  className="w-full px-4 py-2.5 bg-bg border border-border-subtle rounded-xl text-sm focus:ring-2 focus:ring-accent outline-none text-text-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-wider text-text-secondary flex items-center gap-1.5 mb-1">
                  <Phone className="w-4 h-4 text-accent" /> WhatsApp Contact 1
                </label>
                <input
                  required
                  type="text"
                  value={profile.phone1}
                  onChange={e => setProfile({ ...profile, phone1: e.target.value })}
                  className="w-full px-4 py-2.5 bg-bg border border-border-subtle rounded-xl text-sm font-mono focus:ring-2 focus:ring-accent outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-wider text-text-secondary flex items-center gap-1.5 mb-1">
                  <Phone className="w-4 h-4 text-accent" /> Alt Mobile Contact 2
                </label>
                <input
                  required
                  type="text"
                  value={profile.phone2}
                  onChange={e => setProfile({ ...profile, phone2: e.target.value })}
                  className="w-full px-4 py-2.5 bg-bg border border-border-subtle rounded-xl text-sm font-mono focus:ring-2 focus:ring-accent outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-wider text-text-secondary flex items-center gap-1.5 mb-1">
                  <Mail className="w-4 h-4 text-accent" /> Email Address
                </label>
                <input
                  required
                  type="email"
                  value={profile.email}
                  onChange={e => setProfile({ ...profile, email: e.target.value })}
                  className="w-full px-4 py-2.5 bg-bg border border-border-subtle rounded-xl text-sm focus:ring-2 focus:ring-accent outline-none text-text-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-wider text-text-secondary flex items-center gap-1.5 mb-1">
                  <Globe className="w-4 h-4 text-accent" /> Official Website URL
                </label>
                <input
                  required
                  type="text"
                  value={profile.website}
                  onChange={e => setProfile({ ...profile, website: e.target.value })}
                  className="w-full px-4 py-2.5 bg-bg border border-border-subtle rounded-xl text-sm focus:ring-2 focus:ring-accent outline-none text-text-primary"
                />
              </div>

              <div className="col-span-full space-y-1.5">
                <label className="text-xs font-black uppercase tracking-wider text-text-secondary flex items-center gap-1.5 mb-1">
                  <MapPin className="w-4 h-4 text-accent" /> Complete Campus Address
                </label>
                <textarea
                  required
                  rows={3}
                  value={profile.address}
                  onChange={e => setProfile({ ...profile, address: e.target.value })}
                  className="w-full px-4 py-2.5 bg-bg border border-border-subtle rounded-xl text-sm focus:ring-2 focus:ring-accent outline-none text-text-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-wider text-text-secondary mb-1">System ERP Alias</label>
                <input
                  required
                  type="text"
                  value={profile.systemName}
                  onChange={e => setProfile({ ...profile, systemName: e.target.value })}
                  className="w-full px-4 py-2.5 bg-bg border border-white/5 border-dashed rounded-xl text-sm text-text-secondary focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-black uppercase tracking-wider text-text-secondary mb-1">Build Release</label>
                <input
                  disabled
                  type="text"
                  value={profile.version}
                  className="w-full px-4 py-2.5 bg-bg/50 border border-white/5 rounded-xl text-sm text-text-secondary cursor-not-allowed"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="px-8 py-3 rounded-xl bg-accent text-black font-black text-sm shadow-xl shadow-accent/20 hover:bg-cyan-400 transition-all flex items-center gap-2"
            >
              <Save className="w-4 h-4" />
              {saving ? 'Saving Changes...' : 'Save Settings'}
            </button>
          </form>
        </div>

        {/* Courses Side Panel */}
        <div className="lg:col-span-4 space-y-8">
          <div className="bg-surface border border-border-subtle p-6 rounded-3xl shadow-sm flex flex-col">
            <div className="border-b border-border-subtle pb-4 mb-4">
              <h3 className="font-bold text-white text-lg flex items-center gap-2">
                🎓 Manage Courses Catalog
              </h3>
              <p className="text-xs text-text-secondary mt-1">Configure active educational programs listed in dropdown select options.</p>
            </div>

            <div className="flex gap-2 mb-4">
              <input
                type="text"
                placeholder="E.g. PyPrime, AI"
                value={newCourse}
                onChange={e => setNewCourse(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleAddCourse()}
                className="flex-1 px-3 py-2 bg-bg border border-border-subtle rounded-xl text-xs focus:ring-2 focus:ring-accent outline-none text-text-primary"
              />
              <button
                type="button"
                onClick={handleAddCourse}
                className="px-3.5 py-2 rounded-xl bg-accent text-black hover:bg-cyan-400 transition-all font-black text-xs flex items-center justify-center shrink-0"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 max-h-[295px] overflow-y-auto pr-1">
              {courses.map(course => (
                <div key={course} className="flex justify-between items-center p-2.5 rounded-lg bg-bg border border-border-subtle group hover:border-accent/25 transition-all">
                  <span className="text-xs font-black text-text-primary">{course}</span>
                  <button
                    onClick={() => handleDeleteCourse(course)}
                    className="p-1 rounded text-text-secondary hover:text-rose-400 hover:bg-rose-500/10 transition-colors opacity-0 group-hover:opacity-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Secure Node Info */}
          <div className="bg-amber-500/5 border border-amber-500/10 p-6 rounded-3xl relative overflow-hidden">
            <div className="relative z-10">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-xs mb-2">
                <AlertTriangle className="w-4 h-4" /> Backup Node Alert
              </div>
              <p className="text-xs text-text-secondary leading-relaxed mb-4">
                Updating coordinates modifies active templates for bulk messages to clients. Protect your master keys against insecure modifications.
              </p>
              <div className="text-[10px] text-zinc-500 font-mono">
                System: DIPs-Local-Cloud<br />
                Status: Secured with Firebase
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
