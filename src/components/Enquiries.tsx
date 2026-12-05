import React, { useState, useEffect } from 'react';
import { collection, addDoc, updateDoc, deleteDoc, doc, getDocs, query, orderBy, serverTimestamp } from 'firebase/firestore';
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
  MapPin, 
  Calendar, 
  User, 
  UserCheck, 
  Grid, 
  List, 
  MessageCircle, 
  Eye,
  ChevronLeft,
  ChevronRight,
  Filter,
  CheckCircle2
} from 'lucide-react';

interface Enquiry {
  id: string;
  name: string;
  mobile: string;
  village: string;
  course: string;
  referralName: string;
  enquiryDate: string;
  status: 'pending' | 'converted';
  createdAt?: any;
}

export default function Enquiries() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [editingEnquiry, setEditingEnquiry] = useState<Enquiry | null>(null);
  const [selectedEnquiry, setSelectedEnquiry] = useState<Enquiry | null>(null);
  
  // View states
  const [viewMode, setViewMode] = useState<'list' | 'card'>('list');
  const [searchTerm, setSearchTerm] = useState('');
  const [courseFilter, setCourseFilter] = useState('');
  const [villageFilter, setVillageFilter] = useState('');
  
  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    village: '',
    course: '',
    referralName: '',
    enquiryDate: new Date().toISOString().split('T')[0],
  });

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchEnquiries();
  }, []);

  async function fetchEnquiries() {
    setLoading(true);
    try {
      const q = query(collection(db, "enquiries"), orderBy("createdAt", "desc"));
      const snap = await getDocs(q);
      const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Enquiry));
      setEnquiries(list);
    } catch (err) {
      console.error("Error fetching enquiries", err);
    } finally {
      setLoading(false);
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const payload = {
      ...formData,
      status: editingEnquiry ? editingEnquiry.status : 'pending',
      updatedAt: serverTimestamp()
    };

    try {
      if (editingEnquiry) {
        await updateDoc(doc(db, "enquiries", editingEnquiry.id), payload);
        alert("Enquiry updated successfully!");
      } else {
        await addDoc(collection(db, "enquiries"), {
          ...payload,
          createdAt: serverTimestamp()
        });
        alert("Enquiry submitted successfully!");
      }
      setIsModalOpen(false);
      resetForm();
      fetchEnquiries();
    } catch (err) {
      console.error(err);
      alert("Error saving enquiry.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm("Are you sure you want to delete this enquiry?")) {
      try {
        await deleteDoc(doc(db, "enquiries", id));
        fetchEnquiries();
        if (selectedEnquiry?.id === id) {
          setIsProfileOpen(false);
        }
      } catch (err) {
        console.error("Error deleting enquiry:", err);
      }
    }
  };

  const handleConvertToAdmission = async (enquiry: Enquiry) => {
    try {
      // 1. Mark enquiry as converted
      await updateDoc(doc(db, "enquiries", enquiry.id), {
        status: 'converted',
        updatedAt: serverTimestamp()
      });

      // 2. Add to students collection
      const newStudentPayload = {
        name: enquiry.name,
        mobile: enquiry.mobile,
        parentName: '',
        course: enquiry.course,
        totalFees: 5000, // Default fallback
        paidFees: 0,
        pendingFees: 5000,
        installmentAmount: 2500,
        dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        admissionDate: new Date().toISOString().split('T')[0],
        address: enquiry.village,
        referralName: enquiry.referralName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      await addDoc(collection(db, "students"), newStudentPayload);
      alert(`${enquiry.name} converted to an active student admission successfully!`);
      setIsProfileOpen(false);
      fetchEnquiries();
    } catch (err) {
      console.error(err);
      alert("Error converting enquiry to admission");
    }
  };

  const sendWhatsApp = (enquiry: Enquiry, type: 'greetings' | 'details') => {
    let msgText = '';
    const instituteMobile = '9049102035';
    
    if (type === 'greetings') {
      msgText = `Hello ${enquiry.name},\n\nThank you for visiting DIPs Computers, Shirpur for the enquiry of the ${enquiry.course} course. We've recorded your enquiries on ${enquiry.enquiryDate}.\n\nWe look forward to helping you shape your IT future!\n\nBest regards,\nDIPs Computers, Shirpur`;
    } else {
      msgText = `Greetings ${enquiry.name}!\n\n*${enquiry.course} Course Details*:\n- Duration & Practical slots: Available daily\n- Certification: Recognized ISO brand\n- Full Practical Training & Job Assistance\n\nVisit us: Yeole Complex, Near Bank of Maharashtra, Shirpur Jain. Contact: ${instituteMobile}. Website: www.dipscomputers.com`;
    }

    const cleanMobile = enquiry.mobile.trim().replace(/\D/g, '');
    const mobileWithCountry = cleanMobile.startsWith('91') ? cleanMobile : `91${cleanMobile}`;
    const url = `https://wa.me/${mobileWithCountry}?text=${encodeURIComponent(msgText)}`;
    window.open(url, '_blank');
  };

  const resetForm = () => {
    setFormData({
      name: '',
      mobile: '',
      village: '',
      course: '',
      referralName: '',
      enquiryDate: new Date().toISOString().split('T')[0],
    });
    setEditingEnquiry(null);
  };

  // Get unique list of villages for filter dropdown
  const villages = Array.from(new Set(enquiries.map(e => e.village).filter(Boolean)));

  // Filter Logic
  const filteredEnquiries = enquiries.filter(e => {
    const matchesSearch = e.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          e.mobile.includes(searchTerm) || 
                          e.village.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCourse = courseFilter === '' || e.course === courseFilter;
    const matchesVillage = villageFilter === '' || e.village === villageFilter;
    return matchesSearch && matchesCourse && matchesVillage;
  });

  // Pagination Logic
  const totalItems = filteredEnquiries.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage) || 1;
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentEnquiries = filteredEnquiries.slice(indexOfFirstItem, indexOfLastItem);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) {
      setCurrentPage(page);
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6 px-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-800 tracking-tight">Admission Enquiry</h1>
          <p className="text-slate-500 mt-1 text-sm">Submit online inquiries, consult prospective leads & scale your admissions.</p>
        </div>
        <button
          onClick={() => { resetForm(); setIsModalOpen(true); }}
          className="flex items-center gap-2 bg-rose-600 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-rose-500 transition-all shadow-md shadow-rose-600/10 active:scale-95 group text-sm"
        >
          <Plus className="w-4 h-4 group-hover:rotate-90 transition-transform duration-200" />
          New Admission Enquiry
        </button>
      </div>

      {/* Toolbar (Search, Course Filter, Village Filter, View Toggle) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center bg-surface p-4 rounded-2xl border border-border-subtle shadow-sm">
        <div className="lg:col-span-5 relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-text-secondary w-5 h-5" />
          <input
            type="text"
            placeholder="Search enquiries by name, mob or village..."
            value={searchTerm}
            onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1); }}
            className="w-full pl-12 pr-4 py-3 bg-bg border border-border-subtle rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-accent transition-all text-text-primary"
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
            {villages.map(v => (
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
        <div className="flex items-center justify-center min-h-[300px]">
          <div className="w-10 h-10 border-4 border-accent border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <>
          {/* Main Enquiries Layout (Card vs List representation) */}
          <AnimatePresence mode="wait">
            {viewMode === 'list' ? (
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
                        <th className="px-6 py-4">Student Name</th>
                        <th className="px-6 py-4">Contact</th>
                        <th className="px-6 py-4">Village</th>
                        <th className="px-6 py-4">Course</th>
                        <th className="px-6 py-4">Enquiry Date</th>
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle text-sm">
                      {currentEnquiries.map((enquiry) => (
                        <tr key={enquiry.id} className="hover:bg-surface-light/40 transition-colors group">
                          <td className="px-6 py-4 font-bold text-text-primary">
                            {enquiry.name}
                          </td>
                          <td className="px-6 py-4 text-text-secondary font-medium">
                            {enquiry.mobile}
                          </td>
                          <td className="px-6 py-4 text-text-secondary">
                            {enquiry.village}
                          </td>
                          <td className="px-6 py-4">
                            <span className="bg-accent/10 text-accent font-black text-xs px-3 py-1 rounded-full border border-accent/10">
                              {enquiry.course}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-text-secondary">
                            {enquiry.enquiryDate}
                          </td>
                          <td className="px-6 py-4">
                            {enquiry.status === 'converted' ? (
                              <span className="text-emerald-400 font-bold flex items-center gap-1.5 text-xs">
                                <CheckCircle2 className="w-4 h-4" /> Converted
                              </span>
                            ) : (
                              <span className="text-amber-400 font-bold text-xs">
                                Pending
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5 ml-auto">
                              <button
                                onClick={() => { setSelectedEnquiry(enquiry); setIsProfileOpen(true); }}
                                className="p-2 flex items-center justify-center text-blue-600 border border-blue-200 bg-white hover:bg-blue-50 rounded-lg transition-colors cursor-pointer"
                                title="View Enquiry (पहा)"
                              >
                                <Eye className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => { setEditingEnquiry(enquiry); setFormData({
                                  name: enquiry.name,
                                  mobile: enquiry.mobile,
                                  village: enquiry.village,
                                  course: enquiry.course,
                                  referralName: enquiry.referralName || '',
                                  enquiryDate: enquiry.enquiryDate
                                }); setIsModalOpen(true); }}
                                className="p-2 flex items-center justify-center text-amber-500 border border-amber-200 bg-white hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                                title="Edit Entry (सुधार करा)"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handleDelete(enquiry.id)}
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
                  {filteredEnquiries.length === 0 && (
                    <div className="p-12 text-center text-text-secondary italic">No enquiries matched your filters.</div>
                  )}
                </div>
              </motion.div>
            ) : (
              // Card View
              <motion.div
                key="card"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
              >
                {currentEnquiries.map((enquiry) => (
                  <motion.div
                    whileHover={{ y: -4 }}
                    key={enquiry.id}
                    className="bg-surface p-6 rounded-2xl border border-border-subtle hover:border-accent/30 relative flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex justify-between items-start mb-4">
                        <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center border border-accent/20 text-accent font-bold text-lg">
                          {enquiry.name[0]}
                        </div>
                        {enquiry.status === 'converted' ? (
                          <span className="bg-emerald-500/10 text-emerald-400 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border border-emerald-500/10">
                            Converted
                          </span>
                        ) : (
                          <span className="bg-amber-500/10 text-amber-400 text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border border-amber-500/10">
                            Enquiry
                          </span>
                        )}
                      </div>

                      <h3 className="font-bold text-text-primary text-lg truncate mb-1">{enquiry.name}</h3>
                      <p className="text-xs text-text-secondary mb-4 font-mono">{enquiry.mobile}</p>

                      <div className="space-y-2.5 mb-6 text-sm text-text-secondary">
                        <div className="flex items-center gap-2">
                          <BookOpen className="w-4 h-4 text-accent shrink-0" />
                          <span className="truncate">{enquiry.course}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <MapPin className="w-4 h-4 text-accent shrink-0" />
                          <span className="truncate">{enquiry.village}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-accent shrink-0" />
                          <span>{enquiry.enquiryDate}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 mt-2">
                      <button
                        onClick={() => { setSelectedEnquiry(enquiry); setIsProfileOpen(true); }}
                        className="flex-1 py-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 hover:text-slate-900 font-bold text-xs transition-all flex items-center justify-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5" /> पहा (View) Profile
                      </button>
                      <button
                        onClick={() => { setEditingEnquiry(enquiry); setFormData({
                          name: enquiry.name,
                          mobile: enquiry.mobile,
                          village: enquiry.village,
                          course: enquiry.course,
                          referralName: enquiry.referralName || '',
                          enquiryDate: enquiry.enquiryDate
                        }); setIsModalOpen(true); }}
                        className="p-2 text-amber-500 border border-amber-200 bg-white hover:bg-amber-50 rounded-xl transition-colors cursor-pointer"
                        title="सुधार करा (Edit)"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDelete(enquiry.id)}
                        className="p-2 text-red-500 border border-red-200 bg-white hover:bg-red-50 rounded-xl transition-colors cursor-pointer"
                        title="हटवा (Delete)"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </motion.div>
                ))}
                {filteredEnquiries.length === 0 && (
                  <div className="col-span-full bg-surface p-12 text-center rounded-2xl border border-border-subtle text-text-secondary italic">
                    No enquiries found.
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between bg-surface px-6 py-4 rounded-2xl border border-border-subtle">
              <span className="text-sm text-text-secondary font-medium">
                Showing <span className="font-bold text-text-primary">{indexOfFirstItem + 1}</span> to <span className="font-bold text-text-primary">{Math.min(indexOfLastItem, totalItems)}</span> of <span className="font-bold text-text-primary">{totalItems}</span> entries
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
                    className={`w-9 h-9 rounded-xl font-bold transition-all ${currentPage === i + 1 ? 'bg-accent text-black shadow-lg shadow-accent/10' : 'bg-surface-light border border-border-subtle text-text-secondary hover:text-text-primary'}`}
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

      {/* Add/Edit Enquiry Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-surface border border-border-subtle rounded-3xl w-full max-w-xl max-h-[90vh] shadow-2xl relative flex flex-col overflow-hidden text-text-primary"
            >
              <div className="flex items-center justify-between p-6 border-b border-border-subtle bg-surface-light shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-accent rounded-xl flex items-center justify-center">
                    <Plus className="text-black w-6 h-6" />
                  </div>
                  <h2 className="text-xl font-bold">
                    {editingEnquiry ? 'Edit Enquiry Info' : 'New Admission Enquiry'}
                  </h2>
                </div>
                <button onClick={() => { setIsModalOpen(false); resetForm(); }} className="p-2 hover:bg-white/10 rounded-full transition-colors text-text-secondary">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
                <div className="p-6 space-y-4 overflow-y-auto">
                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-text-secondary">Student Name Full</label>
                    <input
                      required
                      type="text"
                      placeholder="Enter Full Name"
                      value={formData.name}
                      onChange={e => setFormData({ ...formData, name: e.target.value })}
                      className="w-full px-4 py-2.5 bg-bg border border-border-subtle rounded-xl text-sm focus:ring-2 focus:ring-accent outline-none text-text-primary"
                    />
                  </div>
                  
                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-text-secondary">Mobile Number</label>
                    <input
                      required
                      type="tel"
                      placeholder="10-digit mobile number"
                      value={formData.mobile}
                      onChange={e => setFormData({ ...formData, mobile: e.target.value })}
                      className="w-full px-4 py-2.5 bg-bg border border-border-subtle rounded-xl text-sm focus:ring-2 focus:ring-accent outline-none text-text-primary"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-text-secondary">Village / City</label>
                    <input
                      required
                      type="text"
                      placeholder="Enter residence locality"
                      value={formData.village}
                      onChange={e => setFormData({ ...formData, village: e.target.value })}
                      className="w-full px-4 py-2.5 bg-bg border border-border-subtle rounded-xl text-sm focus:ring-2 focus:ring-accent outline-none text-text-primary"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-text-secondary">Course Interested In</label>
                    <select
                      required
                      value={formData.course}
                      onChange={e => setFormData({ ...formData, course: e.target.value })}
                      className="w-full px-4 py-2.5 bg-bg border border-border-subtle rounded-xl text-sm focus:ring-2 focus:ring-accent outline-none text-text-primary"
                    >
                      <option value="">Select Course</option>
                      {COURSES.map(course => (
                        <option key={course} value={course} className="bg-surface">{course}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-text-secondary">Referral Name (Optional)</label>
                    <input
                      type="text"
                      placeholder="Who referred this student?"
                      value={formData.referralName}
                      onChange={e => setFormData({ ...formData, referralName: e.target.value })}
                      className="w-full px-4 py-2.5 bg-bg border border-border-subtle rounded-xl text-sm focus:ring-2 focus:ring-accent outline-none text-text-primary"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-bold text-text-secondary">Enquiry Date</label>
                    <input
                      type="date"
                      value={formData.enquiryDate}
                      onChange={e => setFormData({ ...formData, enquiryDate: e.target.value })}
                      className="w-full px-4 py-2.5 bg-bg border border-border-subtle rounded-xl text-sm focus:ring-2 focus:ring-accent outline-none text-text-primary"
                    />
                  </div>
                </div>

                <div className="flex justify-end gap-3 p-6 border-t border-border-subtle bg-surface-light shrink-0">
                  <button type="button" onClick={() => { setIsModalOpen(false); resetForm(); }} className="px-6 py-2.5 rounded-xl border border-border-subtle text-sm font-bold text-text-secondary hover:bg-bg transition-colors">Close</button>
                  <button type="submit" disabled={submitting} className="px-10 py-2.5 rounded-xl bg-accent text-black text-sm font-bold shadow-lg shadow-accent/10 hover:bg-cyan-400 transition-all active:scale-95 flex items-center gap-2">
                    {submitting ? 'Processing...' : editingEnquiry ? 'Update Enquiry' : 'Save Enquiry'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Enquiry Profile Modal: पहा (View) */}
      <AnimatePresence>
        {isProfileOpen && selectedEnquiry && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-surface border border-border-subtle rounded-3xl w-full max-w-2xl max-h-[90vh] shadow-2xl relative flex flex-col overflow-hidden text-text-primary"
            >
              <div className="flex items-center justify-between p-6 border-b border-border-subtle bg-surface-light shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-accent to-yellow-200 flex items-center justify-center border-2 border-[#e91e63] text-black font-bold">
                    DC
                  </div>
                  <div>
                    <h2 className="text-xl font-black">Student Enquiry Profile</h2>
                    <p className="text-[10px] text-accent tracking-[0.2em] uppercase font-bold">DIPS COMPUTERS, SHIRPUR</p>
                  </div>
                </div>
                <button onClick={() => setIsProfileOpen(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors text-text-secondary">
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex-1 p-8 space-y-6 overflow-y-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-surface-light/40 p-6 rounded-2xl border border-white/5">
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs text-text-secondary uppercase font-bold tracking-wider mb-1">Students Name Full</p>
                      <p className="text-lg font-black text-white">{selectedEnquiry.name}</p>
                    </div>
                    <div>
                      <p className="text-xs text-text-secondary uppercase font-bold tracking-wider mb-1">Mobile Contact</p>
                      <p className="text-lg font-bold text-accent font-mono">{selectedEnquiry.mobile}</p>
                    </div>
                    <div>
                      <p className="text-xs text-text-secondary uppercase font-bold tracking-wider mb-1">Village / City</p>
                      <p className="text-base font-medium text-text-primary">{selectedEnquiry.village}</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div>
                      <p className="text-xs text-text-secondary uppercase font-bold tracking-wider mb-1">Course Interested In</p>
                      <p className="text-base font-bold text-accent">{selectedEnquiry.course}</p>
                    </div>
                    {selectedEnquiry.referralName && (
                      <div>
                        <p className="text-xs text-text-secondary uppercase font-bold tracking-wider mb-1">Ref. Referral Name</p>
                        <p className="text-base font-medium text-text-primary">{selectedEnquiry.referralName}</p>
                      </div>
                    )}
                    <div>
                      <p className="text-xs text-text-secondary uppercase font-bold tracking-wider mb-1">Enquiry Date</p>
                      <p className="text-sm font-mono text-text-secondary">{selectedEnquiry.enquiryDate}</p>
                    </div>
                    <div>
                      <p className="text-xs text-text-secondary uppercase font-bold tracking-wider mb-1">Enquiry ID Path</p>
                      <span className="text-xs font-mono bg-bg px-2 py-1 rounded text-text-secondary text-[11px]">
                        enquiries/{selectedEnquiry.id}
                      </span>
                    </div>
                  </div>
                </div>

                {/* WhatsApp Options Area */}
                <div className="bg-emerald-500/5 hover:bg-emerald-500/10 transition-colors p-5 rounded-2xl border border-emerald-500/20">
                  <div className="flex items-center gap-2 mb-3 text-emerald-400 font-bold">
                    <MessageCircle className="w-5 h-5" /> WhatsApp Services (व्हाट्सएप एकत्रीकरण)
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      onClick={() => sendWhatsApp(selectedEnquiry, 'greetings')}
                      className="py-2.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-black font-bold text-xs flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/10 active:scale-95 transition-all"
                    >
                      Send Enquiry greetings
                    </button>
                    <button
                      onClick={() => sendWhatsApp(selectedEnquiry, 'details')}
                      className="py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-emerald-400 border border-emerald-500/30 font-bold text-xs flex items-center justify-center gap-2 hover:border-emerald-500/50 transition-all active:scale-95"
                    >
                      Send Course Syllabus & Details
                    </button>
                  </div>
                </div>
              </div>

              {/* Profile Bottom Action Bar: 3 buttons (Convert, Edit, Delete) + Close */}
              <div className="flex flex-wrap items-center justify-between gap-4 p-6 border-t border-border-subtle bg-surface-light shrink-0">
                <div className="flex flex-wrap gap-2">
                  {selectedEnquiry.status !== 'converted' && (
                    <button
                      onClick={() => handleConvertToAdmission(selectedEnquiry)}
                      className="px-5 py-3 rounded-xl bg-accent text-black font-black text-xs hover:bg-cyan-400 hover:shadow-xl hover:shadow-accent/20 transition-all active:scale-95 flex items-center gap-2"
                    >
                      <UserCheck className="w-4 h-4" /> CONVERT TO ADMISSION
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setEditingEnquiry(selectedEnquiry);
                      setFormData({
                        name: selectedEnquiry.name,
                        mobile: selectedEnquiry.mobile,
                        village: selectedEnquiry.village,
                        course: selectedEnquiry.course,
                        referralName: selectedEnquiry.referralName || '',
                        enquiryDate: selectedEnquiry.enquiryDate,
                      });
                      setIsProfileOpen(false);
                      setIsModalOpen(true);
                    }}
                    className="px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-text-primary font-bold text-xs border border-white/10 transition-colors uppercase"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(selectedEnquiry.id)}
                    className="px-4 py-3 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-bold text-xs border border-rose-500/20 transition-colors uppercase"
                  >
                    Delete
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setIsProfileOpen(false)}
                  className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/15 text-text-secondary hover:text-white font-bold text-xs transition-colors"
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
