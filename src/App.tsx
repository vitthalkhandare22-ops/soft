/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { onAuthStateChanged, User } from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "./lib/firebase";
import { motion, AnimatePresence } from "motion/react";

// Components
import Sidebar from "./components/Sidebar";
import Dashboard from "./components/Dashboard";
import Enquiries from "./components/Enquiries";
import Students from "./components/Students";
import Fees from "./components/Fees";
import PendingFees from "./components/PendingFees";
import SMSModule from "./components/SMSModule";
import Reports from "./components/Reports";
import Settings from "./components/Settings";
import Login from "./components/Login";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      try {
        if (currentUser) {
          // Fetch or create user document
          const userDoc = await getDoc(doc(db, "users", currentUser.uid));
          if (userDoc.exists()) {
            setUserRole(userDoc.data().role);
          } else {
            // Default role for new sign-ups (or bootstrapped admin)
            const role = currentUser.email === 'vitthalkhandare22@gmail.com' ? 'Admin' : 'Accountant';
            await setDoc(doc(db, "users", currentUser.uid), {
              email: currentUser.email,
              name: currentUser.displayName,
              role: role
            });
            setUserRole(role);
          }
          setUser(currentUser);
        } else {
          setUser(null);
          setUserRole(null);
        }
      } catch (err) {
        console.error("Auth initialization error:", err);
        if (currentUser) {
          setUser(currentUser);
          setUserRole(currentUser.email === 'vitthalkhandare22@gmail.com' ? 'Admin' : 'Accountant');
        }
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-[#f8fafc]">
        <div className="w-12 h-12 border-4 border-rose-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#f8fafc] text-slate-800 flex">
        {user ? (
          <>
            <Sidebar user={user} role={userRole} />
            <main className="flex-1 p-8 overflow-y-auto h-screen bg-[#f8fafc]">
              <AnimatePresence mode="wait">
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/enquiries" element={<Enquiries />} />
                  <Route path="/students" element={<Students />} />
                  <Route path="/fees" element={<Fees />} />
                  <Route path="/pending" element={<PendingFees />} />
                  <Route path="/sms" element={<SMSModule />} />
                  <Route path="/reports" element={<Reports />} />
                  <Route path="/settings" element={<Settings />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </AnimatePresence>
            </main>
          </>
        ) : (
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="*" element={<Navigate to="/login" replace />} />
          </Routes>
        )}
      </div>
    </BrowserRouter>
  );
}

