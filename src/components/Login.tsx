import { useState } from 'react';
import { signInWithPopup, GoogleAuthProvider, signOut } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { motion } from 'motion/react';
import { LogIn, GraduationCap, XCircle } from 'lucide-react';

export default function Login() {
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="flex-1 flex items-center justify-center p-6 bg-bg relative overflow-hidden selection:bg-accent selection:text-black">
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden z-0 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-accent/5 rounded-full blur-[120px]"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-accent/10 rounded-full blur-[120px]"></div>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-surface rounded-[32px] shadow-2xl p-10 border border-border-subtle relative z-10"
      >
        <div className="flex flex-col items-center mb-10">
          <div className="w-24 h-24 mb-6 relative">
            <img 
              src="/logo.png" 
              alt="DIPs Computers Logo" 
              className="w-full h-full object-contain"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                e.currentTarget.parentElement!.innerHTML = `
                  <div class="w-20 h-20 bg-gradient-to-tr from-accent to-yellow-200 rounded-full flex items-center justify-center text-black font-black text-3xl shadow-xl border-4 border-[#e91e63]">
                    DC
                  </div>
                `;
              }}
            />
          </div>
          <h1 className="text-4xl font-black text-text-primary text-center tracking-tight serif italic italic">
            DIPs <span className="text-accent">Computers</span>
          </h1>
          <p className="text-text-secondary text-center mt-2 font-medium uppercase tracking-[0.4em] text-[10px] font-black">
            Shirpur
          </p>
        </div>

        {error && (
          <div className="bg-rose-500/10 text-rose-400 p-4 rounded-xl text-sm mb-6 border border-rose-500/20 flex items-center gap-2">
            <XCircle className="w-4 h-4" />
            {error}
          </div>
        )}

        <div className="space-y-6">
          <div className="text-center">
            <h2 className="text-xl font-bold text-text-primary">Admin Gateway</h2>
            <p className="text-sm text-text-secondary mt-1">Authorized access for institute management.</p>
          </div>

          <button
            onClick={handleLogin}
            className="w-full flex items-center justify-center gap-4 bg-white text-black py-4 px-6 rounded-2xl font-bold text-lg hover:bg-slate-100 transition-all shadow-xl active:scale-95 group"
          >
            <div className="w-6 h-6 bg-white rounded-full flex items-center justify-center border border-slate-200">
              <svg className="w-4 h-4" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                <path fill="#FBBC05" d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.83z" />
                <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.83c.87-2.6 3.3-4.53 6.16-4.53z" />
              </svg>
            </div>
            Sign in with Google
          </button>

          <p className="text-[10px] text-center text-text-secondary leading-relaxed px-4">
            By accessing this portal, you agree to the DIPs Computers data handling policy and academic governance rules.
          </p>
        </div>

        <div className="mt-10 pt-8 border-t border-border-subtle w-full flex justify-center gap-6">
          <div className="text-center">
            <p className="text-[10px] font-black text-accent uppercase tracking-widest mb-1">Status</p>
            <p className="text-xs font-bold text-emerald-400">SECURE</p>
          </div>
          <div className="text-center px-6 border-x border-border-subtle">
            <p className="text-[10px] font-black text-accent uppercase tracking-widest mb-1">Region</p>
            <p className="text-xs font-bold text-text-primary">IN-WEST</p>
          </div>
          <div className="text-center">
            <p className="text-[10px] font-black text-accent uppercase tracking-widest mb-1">SSL</p>
            <p className="text-xs font-bold text-text-primary">ACTIVE</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
