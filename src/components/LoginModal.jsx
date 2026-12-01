import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Eye, EyeOff, Loader2, Lock, X } from 'lucide-react';
import { loginAdmin } from '../lib/api';

export default function LoginModal({ isOpen, onClose, onSuccess }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await loginAdmin({ username, password });
      setUsername('');
      setPassword('');
      onSuccess(res.user);
    } catch (err) {
      setError(err.message || 'Utilizator sau parolă incorectă.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="login-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-[#1a1510]/65 backdrop-blur-sm flex items-center justify-center p-4"
          style={{ minHeight: '100dvh' }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.25 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md luxury-paper rounded-2xl p-6 sm:p-8"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Închide fereastra de autentificare"
              className="absolute top-4 right-4 inline-flex items-center justify-center w-9 h-9 rounded-full border border-[#c9a84c]/30 bg-white/80 text-[#7c6b5a] hover:text-[#2c241e] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center mb-6">
              <div className="mx-auto mb-3 inline-flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-br from-[#97752a] to-[#e5ca7e] text-white shadow-md">
                <Lock className="w-5 h-5" strokeWidth={1.7} />
              </div>
              <p className="font-display text-[11px] tracking-[0.24em] uppercase text-[#8f6b20]">
                Acces Privat Miri
              </p>
              <h2 className="font-script text-4xl text-[#2c241e] mt-0.5">
                Andreea &amp; Andrei
              </h2>
              <p className="font-sans text-xs text-[#7c6b5a] mt-1">
                Panou destinat exclusiv mirilor pentru gestionarea confirmărilor
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="login-username"
                  className="block font-sans text-xs font-medium uppercase tracking-[0.12em] text-[#5a4a38] mb-1.5"
                >
                  Utilizator
                </label>
                <input
                  id="login-username"
                  type="text"
                  required
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Nume utilizator"
                  className="rsvp-input"
                />
              </div>

              <div>
                <label
                  htmlFor="login-password"
                  className="block font-sans text-xs font-medium uppercase tracking-[0.12em] text-[#5a4a38] mb-1.5"
                >
                  Parolă
                </label>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Parola de acces"
                    className="rsvp-input pr-12"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Ascunde parola' : 'Arată parola'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7c6b5a] hover:text-[#2c241e] p-1 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <p className="rounded-md bg-[#fdf0ee] border border-[#e3b5ae] px-3.5 py-2.5 font-sans text-xs text-[#9e3326]">
                  {error}
                </p>
              )}

              <button type="submit" disabled={loading} className="btn-gold w-full py-3.5">
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Se verifică...</span>
                  </>
                ) : (
                  <span>Autentificare</span>
                )}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
