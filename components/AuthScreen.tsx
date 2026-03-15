import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { COPY } from '../copy';

type Mode = 'signin' | 'signup';

const AuthScreen: React.FC = () => {
  const { signIn, signUp, signInWithGoogle } = useAuth();
  const [mode, setMode] = useState<Mode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'signin') {
        await signIn(email, password);
      } else {
        await signUp(email, password, displayName || undefined);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Something went wrong';
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Something went wrong';
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-950">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl">
        <div className="flex items-center gap-3 mb-8">
          <div className="w-12 h-12 bg-cyan-500 rounded-xl flex items-center justify-center text-slate-900 font-black italic text-xl shadow-lg shadow-cyan-500/20">
            S2
          </div>
          <h1 className="text-2xl font-black tracking-tighter text-white">SEATTLE SOCIAL</h1>
        </div>

        <h2 className="text-xl font-bold text-slate-100 mb-2">{COPY.authHeadline}</h2>
        <p className="text-slate-400 text-sm mb-6">{COPY.authSubline}</p>
        <h3 className="text-sm font-bold text-slate-300 mb-4">
          {mode === 'signin' ? COPY.signIn : COPY.createAccount}
        </h3>

        {error && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">
                {COPY.displayNameLabel}
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-4 text-white focus:ring-2 focus:ring-cyan-500 outline-none"
                placeholder={COPY.displayNamePlaceholder}
              />
            </div>
          )}
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">
              Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-4 text-white focus:ring-2 focus:ring-cyan-500 outline-none"
              placeholder={COPY.emailPlaceholder}
            />
          </div>
          <div>
            <label className="block text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="w-full bg-slate-800 border border-slate-700 rounded-2xl p-4 text-white focus:ring-2 focus:ring-cyan-500 outline-none"
              placeholder={COPY.passwordPlaceholder}
            />
          </div>
          <button
            type="submit"
            disabled={busy}
            className="w-full py-4 bg-cyan-500 text-slate-900 font-black rounded-2xl hover:bg-cyan-400 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-cyan-500/20"
          >
            {busy ? COPY.pleaseWait : mode === 'signin' ? COPY.signInCta.toUpperCase() : COPY.signUpCta.toUpperCase()}
          </button>
        </form>

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-700" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="px-3 bg-slate-900 text-slate-500">or</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={busy}
          className="w-full flex items-center justify-center gap-3 py-4 bg-slate-800 text-slate-200 font-bold rounded-2xl border border-slate-700 hover:bg-slate-750 transition-colors disabled:opacity-50"
        >
          <i className="fab fa-google text-red-400 text-xl"></i>
          {COPY.continueWithGoogle}
        </button>

        <p className="mt-6 text-center text-slate-500 text-sm">
          {mode === 'signin' ? COPY.noAccount : COPY.haveAccount}{' '}
          <button
            type="button"
            onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(''); }}
            className="text-cyan-400 font-bold hover:underline"
          >
            {mode === 'signin' ? COPY.signUpLink : COPY.signInLink}
          </button>
        </p>
      </div>
    </div>
  );
};

export default AuthScreen;
