import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, CheckCircle2, Heart, Loader2, Plus, Trash2, XCircle } from 'lucide-react';
import { submitRsvp } from '../lib/api';
import { EVENT_CONFIG } from '../lib/eventConfig';
import { FloralBottom, FloralCorner, FloralTop } from './FloralElements';

export default function RsvpSection() {
  const [choice, setChoice] = useState(null); // 'accepted' | 'declined' | null
  const [lastName, setLastName] = useState('');
  const [firstName, setFirstName] = useState('');
  const [hasCompanion, setHasCompanion] = useState(false);
  const [companionLastName, setCompanionLastName] = useState('');
  const [companionFirstName, setCompanionFirstName] = useState('');
  const [hasChildren, setHasChildren] = useState(false);
  const [childrenAges, setChildrenAges] = useState(['3 ani']);
  const [wantsChildMenu, setWantsChildMenu] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedStatus, setSubmittedStatus] = useState(null); // 'accepted' | 'declined' | null
  const [submittedFullName, setSubmittedFullName] = useState('');

  function handleSelectChoice(nextChoice) {
    setChoice(nextChoice);
    setError('');
    setSubmittedStatus(null);
  }

  function handleToggleChildren(checked) {
    setHasChildren(checked);
    if (checked && childrenAges.length === 0) {
      setChildrenAges(['3 ani']);
    }
    if (!checked) {
      setWantsChildMenu(false);
    }
  }

  function handleToggleChildMenu(checked) {
    setWantsChildMenu(checked);
    // Ensure child age selector is shown and filled if guest asks for child menu
    if (checked && !hasChildren) {
      setHasChildren(true);
      if (childrenAges.length === 0) setChildrenAges(['3 ani']);
    }
  }

  function updateChildAge(index, value) {
    setChildrenAges((prev) => prev.map((item, i) => (i === index ? value : item)));
  }

  function addChild() {
    if (childrenAges.length >= 6) return;
    setChildrenAges((prev) => [...prev, '5 ani']);
  }

  function removeChild(index) {
    if (childrenAges.length <= 1) return;
    setChildrenAges((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    const ln = lastName.trim();
    const fn = firstName.trim();
    if (ln.length < 2 || fn.length < 2) {
      setError('Te rugăm să introduci atât Numele de familie, cât și Prenumele.');
      return;
    }

    const fullName = `${ln} ${fn}`;
    let companionFull = '';

    if (choice === 'accepted' && hasCompanion) {
      const cln = companionLastName.trim();
      const cfn = companionFirstName.trim();
      if (cln.length < 2 || cfn.length < 2) {
        setError('Te rugăm să introduci Numele și Prenumele persoanei însoțitoare.');
        return;
      }
      companionFull = `${cln} ${cfn}`;
    }

    setSubmitting(true);
    try {
      await submitRsvp({
        status: choice,
        fullName,
        hasCompanion: choice === 'accepted' ? hasCompanion : false,
        companionName: choice === 'accepted' && hasCompanion ? companionFull : '',
        hasChildren: choice === 'accepted' ? hasChildren : false,
        childrenAges: choice === 'accepted' && hasChildren ? childrenAges : [],
        wantsChildMenu: choice === 'accepted' ? wantsChildMenu : false,
      });

      setSubmittedFullName(fullName);
      setSubmittedStatus(choice);
    } catch (err) {
      setError(err.message || 'A apărut o eroare. Te rugăm să încerci din nou.');
    } finally {
      setSubmitting(false);
    }
  }

  function handleResetForAnotherGuest() {
    setChoice(null);
    setSubmittedStatus(null);
    setSubmittedFullName('');
    setLastName('');
    setFirstName('');
    setHasCompanion(false);
    setCompanionLastName('');
    setCompanionFirstName('');
    setHasChildren(false);
    setChildrenAges(['3 ani']);
    setWantsChildMenu(false);
    setError('');
  }

  return (
    <section id="rsvp" className="py-10 sm:py-16 px-4">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: 0.75 }}
        className="max-w-2xl mx-auto"
      >
        <div className="relative luxury-paper rounded-2xl px-5 py-9 sm:px-10 sm:py-12 text-center overflow-hidden">
          <FloralCorner
            position="bottom-left"
            className="pointer-events-none absolute bottom-0 left-0 w-24 h-24 sm:w-32 sm:h-32 opacity-60"
          />
          <FloralCorner
            position="bottom-right"
            className="pointer-events-none absolute bottom-0 right-0 w-24 h-24 sm:w-32 sm:h-32 opacity-60"
          />

          <div className="relative z-10">
            <p className="font-display text-[11px] sm:text-xs tracking-[0.26em] uppercase text-[#8f6b20]">
              Confirmarea Prezenței
            </p>
            <h2 className="font-script text-4xl sm:text-5xl text-[#2c241e] mt-1">
              Vă Așteptăm cu Drag
            </h2>
            <p className="font-serif italic text-base sm:text-lg text-[#5a4a38] max-w-md mx-auto mt-2">
              Vă rugăm să ne confirmați prezența pentru a pregăti fiecare detaliu cu suflet
            </p>

            <FloralTop />

            {/* Post-submission Confirmation View */}
            {submittedStatus ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                className="mt-6 rounded-xl border border-[#c9a84c]/45 bg-[#fffdf9]/95 px-5 py-8 shadow-sm"
              >
                <div className="flex justify-center mb-4">
                  {submittedStatus === 'accepted' ? (
                    <span className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-gradient-to-br from-[#97752a] to-[#e5ca7e] text-white shadow-md">
                      <CheckCircle2 className="w-7 h-7" strokeWidth={1.6} />
                    </span>
                  ) : (
                    <span className="inline-flex items-center justify-center w-14 h-14 rounded-full border border-[#c9a84c]/50 bg-[#faf4e8] text-[#8f6b20]">
                      <Heart className="w-6 h-6" strokeWidth={1.6} />
                    </span>
                  )}
                </div>

                <p className="font-serif text-xl sm:text-2xl text-[#2c241e] leading-relaxed">
                  {submittedStatus === 'accepted'
                    ? '„Îți mulțumim! Ne bucurăm că vei fi alături de noi în această zi specială!”'
                    : '„Ne pare rău că nu vei putea fi alături de noi. Îți mulțumim că ne-ai anunțat și sperăm să ne revedem cu drag!”'}
                </p>

                <p className="mt-3 font-sans text-xs text-[#7c6b5a]">
                  Răspuns înregistrat pentru{' '}
                  <strong className="text-[#4a3b2c]">{submittedFullName}</strong>.
                </p>

                <button
                  type="button"
                  onClick={handleResetForAnotherGuest}
                  className="mt-6 font-sans text-[11px] uppercase tracking-[0.16em] text-[#8f6b20] underline underline-offset-4 hover:text-[#6e5114] cursor-pointer"
                >
                  Trimite un alt răspuns
                </button>
              </motion.div>
            ) : (
              <>
                {/* Two large luxury decision buttons */}
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <button
                    type="button"
                    onClick={() => handleSelectChoice('accepted')}
                    className={`min-h-[56px] rounded-lg px-5 py-4 font-sans text-xs sm:text-[13px] font-semibold tracking-[0.16em] uppercase transition-all cursor-pointer flex items-center justify-center gap-2 ${
                      choice === 'accepted'
                        ? 'bg-gradient-to-r from-[#97752a] via-[#c9a84c] to-[#e5ca7e] text-[#fffdf9] shadow-[0_10px_26px_rgba(154,122,47,0.35)] scale-[1.01]'
                        : 'bg-[#fffdf9] border border-[#c9a84c]/60 text-[#8f6b20] hover:bg-[#faf2e3]'
                    }`}
                  >
                    <Check className="w-4 h-4" strokeWidth={2} />
                    <span>ACCEPT INVITAȚIA</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectChoice('declined')}
                    className={`min-h-[56px] rounded-lg px-5 py-4 font-sans text-xs sm:text-[13px] font-semibold tracking-[0.16em] uppercase transition-all cursor-pointer flex items-center justify-center gap-2 ${
                      choice === 'declined'
                        ? 'bg-[#4a3b2c] text-[#fffdf9] shadow-[0_10px_26px_rgba(44,36,30,0.22)] scale-[1.01]'
                        : 'bg-[#fffdf9] border border-[#d6c6ac] text-[#5a4a38] hover:bg-[#f6efe3]'
                    }`}
                  >
                    <XCircle className="w-4 h-4" strokeWidth={1.8} />
                    <span>REFUZ INVITAȚIA</span>
                  </button>
                </div>

                {/* Animated Form Area */}
                <AnimatePresence mode="wait">
                  {choice === 'accepted' && (
                    <motion.form
                      key="accept-form"
                      initial={{ opacity: 0, height: 0, y: 12 }}
                      animate={{ opacity: 1, height: 'auto', y: 0 }}
                      exit={{ opacity: 0, height: 0, y: -8 }}
                      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                      onSubmit={handleSubmit}
                      className="mt-7 text-left rounded-xl border border-[#c9a84c]/40 bg-[#fffdf9]/95 p-5 sm:p-7 shadow-sm space-y-5 overflow-hidden"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label
                            htmlFor="rsvp-accept-lastname"
                            className="block font-sans text-xs font-medium uppercase tracking-[0.12em] text-[#5a4a38] mb-2"
                          >
                            Nume (Familia) <span className="text-[#b5483a]">*</span>
                          </label>
                          <input
                            id="rsvp-accept-lastname"
                            type="text"
                            required
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                            placeholder="Ex: Popescu"
                            className="rsvp-input"
                            autoComplete="family-name"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="rsvp-accept-firstname"
                            className="block font-sans text-xs font-medium uppercase tracking-[0.12em] text-[#5a4a38] mb-2"
                          >
                            Prenume <span className="text-[#b5483a]">*</span>
                          </label>
                          <input
                            id="rsvp-accept-firstname"
                            type="text"
                            required
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                            placeholder="Ex: Maria"
                            className="rsvp-input"
                            autoComplete="given-name"
                          />
                        </div>
                      </div>

                      {/* Companion checkbox */}
                      <div className="border-t border-[#efe6d6] pt-4">
                        <label className="flex items-center gap-3 cursor-pointer select-none py-1">
                          <input
                            type="checkbox"
                            checked={hasCompanion}
                            onChange={(e) => setHasCompanion(e.target.checked)}
                            className="w-5 h-5 accent-[#97752a] rounded cursor-pointer"
                          />
                          <span className="font-sans text-sm text-[#2c241e] font-medium">
                            Voi veni însoțit(ă)
                          </span>
                        </label>

                        <AnimatePresence>
                          {hasCompanion && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="pt-3 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                                <div>
                                  <label
                                    htmlFor="rsvp-companion-lastname"
                                    className="block font-sans text-xs font-medium uppercase tracking-[0.12em] text-[#5a4a38] mb-2"
                                  >
                                    Nume însoțitor <span className="text-[#b5483a]">*</span>
                                  </label>
                                  <input
                                    id="rsvp-companion-lastname"
                                    type="text"
                                    required={hasCompanion}
                                    value={companionLastName}
                                    onChange={(e) => setCompanionLastName(e.target.value)}
                                    placeholder="Ex: Popescu"
                                    className="rsvp-input"
                                  />
                                </div>
                                <div>
                                  <label
                                    htmlFor="rsvp-companion-firstname"
                                    className="block font-sans text-xs font-medium uppercase tracking-[0.12em] text-[#5a4a38] mb-2"
                                  >
                                    Prenume însoțitor <span className="text-[#b5483a]">*</span>
                                  </label>
                                  <input
                                    id="rsvp-companion-firstname"
                                    type="text"
                                    required={hasCompanion}
                                    value={companionFirstName}
                                    onChange={(e) => setCompanionFirstName(e.target.value)}
                                    placeholder="Ex: Alexandru"
                                    className="rsvp-input"
                                  />
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>

                      {/* Children checkbox + age selector */}
                      <div className="border-t border-[#efe6d6] pt-4 space-y-3">
                        <label className="flex items-center gap-3 cursor-pointer select-none py-1">
                          <input
                            type="checkbox"
                            checked={hasChildren}
                            onChange={(e) => handleToggleChildren(e.target.checked)}
                            className="w-5 h-5 accent-[#97752a] rounded cursor-pointer"
                          />
                          <span className="font-sans text-sm text-[#2c241e] font-medium">
                            Voi veni cu copil
                          </span>
                        </label>

                        <AnimatePresence>
                          {hasChildren && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              exit={{ opacity: 0, height: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="rounded-lg bg-[#faf5ec] border border-[#e6d7bd] p-3.5 space-y-3">
                                <div className="flex items-center justify-between">
                                  <span className="font-sans text-xs font-medium uppercase tracking-[0.12em] text-[#5a4a38]">
                                    Vârsta copilului
                                  </span>
                                  {childrenAges.length < 6 && (
                                    <button
                                      type="button"
                                      onClick={addChild}
                                      className="inline-flex items-center gap-1 font-sans text-[11px] font-medium text-[#8f6b20] hover:text-[#6e5114] cursor-pointer"
                                    >
                                      <Plus className="w-3.5 h-3.5" />
                                      <span>Adaugă încă un copil</span>
                                    </button>
                                  )}
                                </div>

                                <div className="space-y-2.5">
                                  {childrenAges.map((age, index) => (
                                    <div key={index} className="flex items-center gap-2">
                                      <div className="flex-1">
                                        <label className="sr-only">
                                          Vârsta copil {index + 1}
                                        </label>
                                        <select
                                          value={age}
                                          onChange={(e) => updateChildAge(index, e.target.value)}
                                          className="rsvp-input"
                                        >
                                          {EVENT_CONFIG.childAgeOptions.map((opt) => (
                                            <option key={opt} value={opt}>
                                              {childrenAges.length > 1
                                                ? `Copil ${index + 1}: ${opt}`
                                                : opt}
                                            </option>
                                          ))}
                                        </select>
                                      </div>
                                      {childrenAges.length > 1 && (
                                        <button
                                          type="button"
                                          onClick={() => removeChild(index)}
                                          aria-label={`Șterge copil ${index + 1}`}
                                          className="inline-flex items-center justify-center w-11 h-12 rounded-md border border-[#d6c6ac] bg-white text-[#8a6a52] hover:text-[#b5483a] cursor-pointer"
                                        >
                                          <Trash2 className="w-4 h-4" />
                                        </button>
                                      )}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>

                        {/* Child menu checkbox */}
                        <label className="flex items-center gap-3 cursor-pointer select-none py-1">
                          <input
                            type="checkbox"
                            checked={wantsChildMenu}
                            onChange={(e) => handleToggleChildMenu(e.target.checked)}
                            className="w-5 h-5 accent-[#97752a] rounded cursor-pointer"
                          />
                          <span className="font-sans text-sm text-[#2c241e] font-medium">
                            Doresc meniu pentru copil
                          </span>
                        </label>
                      </div>

                      {error && (
                        <p className="rounded-md bg-[#fdf0ee] border border-[#e3b5ae] px-3.5 py-2.5 font-sans text-xs text-[#9e3326]">
                          {error}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={submitting}
                        className="btn-gold w-full py-4 text-xs sm:text-[13px] tracking-[0.2em]"
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Se salvează...</span>
                          </>
                        ) : (
                          <span>CONFIRMĂ PREZENȚA</span>
                        )}
                      </button>
                    </motion.form>
                  )}

                  {choice === 'declined' && (
                    <motion.form
                      key="decline-form"
                      initial={{ opacity: 0, height: 0, y: 12 }}
                      animate={{ opacity: 1, height: 'auto', y: 0 }}
                      exit={{ opacity: 0, height: 0, y: -8 }}
                      transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                      onSubmit={handleSubmit}
                      className="mt-7 text-left rounded-xl border border-[#d6c6ac] bg-[#fffdf9]/95 p-5 sm:p-7 shadow-sm space-y-5 overflow-hidden"
                    >
                      <p className="font-serif italic text-lg sm:text-xl text-[#4a3b2c] text-center leading-relaxed">
                        „Ne pare rău că nu vei putea fi alături de noi. Îți mulțumim că ne-ai anunțat și sperăm să ne revedem cu drag!”
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                        <div>
                          <label
                            htmlFor="rsvp-decline-lastname"
                            className="block font-sans text-xs font-medium uppercase tracking-[0.12em] text-[#5a4a38] mb-2"
                          >
                            Nume (Familia) <span className="text-[#b5483a]">*</span>
                          </label>
                          <input
                            id="rsvp-decline-lastname"
                            type="text"
                            required
                            value={lastName}
                            onChange={(e) => setLastName(e.target.value)}
                            placeholder="Ex: Ionescu"
                            className="rsvp-input"
                            autoComplete="family-name"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="rsvp-decline-firstname"
                            className="block font-sans text-xs font-medium uppercase tracking-[0.12em] text-[#5a4a38] mb-2"
                          >
                            Prenume <span className="text-[#b5483a]">*</span>
                          </label>
                          <input
                            id="rsvp-decline-firstname"
                            type="text"
                            required
                            value={firstName}
                            onChange={(e) => setFirstName(e.target.value)}
                            placeholder="Ex: Ștefan"
                            className="rsvp-input"
                            autoComplete="given-name"
                          />
                        </div>
                      </div>

                      {error && (
                        <p className="rounded-md bg-[#fdf0ee] border border-[#e3b5ae] px-3.5 py-2.5 font-sans text-xs text-[#9e3326]">
                          {error}
                        </p>
                      )}

                      <button
                        type="submit"
                        disabled={submitting}
                        className="btn-outline-gold w-full py-4 text-xs sm:text-[13px] tracking-[0.2em]"
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Se trimite...</span>
                          </>
                        ) : (
                          <span>TRIMITE RĂSPUNSUL</span>
                        )}
                      </button>
                    </motion.form>
                  )}
                </AnimatePresence>
              </>
            )}

            <FloralBottom className="mt-7" />
          </div>
        </div>
      </motion.div>
    </section>
  );
}
