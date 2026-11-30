import React, { useState } from 'react';
import {
  Activity,
  KeyRound,
  Layers,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
  User,
  UserPlus,
} from 'lucide-react';
import { authApi, type AuthSession } from '../services/api';

interface Props {
  onSuccess: (session: AuthSession) => void;
}

export const LoginView: React.FC<Props> = ({ onSuccess }) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('imane');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const session =
        mode === 'login'
          ? await authApi.login(username, password)
          : await authApi.register(username, email, password, 'ADMIN');
      localStorage.setItem('auth_token', session.token);
      localStorage.setItem('auth_user', JSON.stringify(session));
      onSuccess(session);
    } catch (err: any) {
      setError(err?.response?.data?.error || 'Authentification échouée');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-gradient-to-br from-slate-50 via-indigo-50/70 to-sky-50 p-6">
      {/* Ambient light blobs */}
      <div className="pointer-events-none absolute -top-24 -left-24 h-96 w-96 rounded-full bg-indigo-200/40 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 -bottom-24 h-96 w-96 rounded-full bg-sky-200/40 blur-3xl" />

      <div className="relative grid w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-200/80 bg-white/90 shadow-xl shadow-indigo-100/60 backdrop-blur-xl lg:grid-cols-12">
        {/* Left light showcase panel */}
        <div className="flex flex-col justify-between bg-gradient-to-br from-indigo-50 via-white to-sky-50 p-8 lg:col-span-5 lg:border-r lg:border-slate-100">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-white px-3 py-1 text-xs font-semibold text-indigo-700 shadow-2xs">
              <Sparkles className="h-3.5 w-3.5" />
              Master SDIA • Systèmes Distribués
            </div>

            <div className="mt-6 flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 to-sky-500 text-white shadow-md shadow-indigo-500/25">
                <Activity className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
                  OrderFlow CQRS
                </h1>
                <p className="text-xs font-medium text-slate-500">
                  Plateforme Événementielle Distribuée
                </p>
              </div>
            </div>

            <p className="mt-6 text-sm leading-relaxed text-slate-600">
              Gestion distribuée des clients, catalogues et commandes reposant sur{' '}
              <span className="font-semibold text-slate-800">CQRS &amp; Event Sourcing</span>,
              streaming temps réel et passerelle sécurisée par JWT.
            </p>
          </div>

          <div className="mt-8 space-y-2.5">
            {[
              { label: 'Axon Server Event Store', tag: 'CQRS / ES' },
              { label: 'Kafka Streams Fenêtre 5s', tag: 'Analytics' },
              { label: 'Spring Cloud & JWT Gateway', tag: 'Security' },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white/90 px-3.5 py-2.5 shadow-2xs"
              >
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-indigo-600" />
                  <span className="text-xs font-semibold text-slate-700">{item.label}</span>
                </div>
                <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                  {item.tag}
                </span>
              </div>
            ))}
            <p className="pt-2 text-xs text-slate-500">
              Réalisé par <span className="font-semibold text-slate-800">Imane Mekkaoui</span>
            </p>
          </div>
        </div>

        {/* Right Login/Register form */}
        <form onSubmit={handleSubmit} className="space-y-5 p-8 lg:col-span-7 lg:p-10">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {mode === 'login' ? 'Connexion à l’espace sécurisé' : 'Créer un compte'}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Authentification via <code className="rounded bg-slate-100 px-1.5 py-0.5">auth-service</code> (Spring Security + JWT)
            </p>
          </div>

          <div className="flex rounded-xl border border-slate-200 bg-slate-50 p-1">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'login'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Connexion
            </button>
            <button
              type="button"
              onClick={() => setMode('register')}
              className={`flex-1 rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'register'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Inscription
            </button>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Nom d&apos;utilisateur
            </label>
            <div className="relative">
              <User className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pr-3.5 pl-10 text-sm text-slate-900 transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                placeholder="imane"
              />
            </div>
          </div>

          {mode === 'register' && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Adresse email
              </label>
              <div className="relative">
                <Mail className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pr-3.5 pl-10 text-sm text-slate-900 transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                  placeholder="imane@enset.ma"
                />
              </div>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Mot de passe
            </label>
            <div className="relative">
              <Lock className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pr-3.5 pl-10 text-sm text-slate-900 transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 focus:outline-none"
                placeholder="••••••••"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-sky-600 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:from-indigo-700 hover:to-sky-700 disabled:opacity-50"
          >
            {mode === 'login' ? (
              <>
                <KeyRound className="h-4 w-4" />
                {loading ? 'Génération JWT...' : 'Se connecter avec JWT'}
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" />
                {loading ? 'Création...' : 'Créer un compte'}
              </>
            )}
          </button>

          <div className="flex items-center justify-between rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-4 py-3 text-xs text-slate-700">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>
                Compte démo pré-rempli : <b>imane</b> / <b>password123</b>
              </span>
            </div>
            <span className="rounded-md bg-emerald-100 px-2 py-0.5 font-mono text-[10px] font-bold text-emerald-800">
              ADMIN
            </span>
          </div>
        </form>
      </div>
    </div>
  );
};
