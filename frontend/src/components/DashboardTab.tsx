import React from 'react';
import {
  Activity,
  ArrowRight,
  BarChart3,
  Boxes,
  CheckCircle2,
  Database,
  Layers,
  Radio,
  ShoppingCart,
  Users,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AnalyticsSummary, Customer, Order, Product, WindowAnalytics } from '../types';

interface Props {
  customers: Customer[];
  products: Product[];
  orders: Order[];
  windows: WindowAnalytics[];
  summary: AnalyticsSummary | null;
  onSimulateBurst: () => Promise<void>;
  simulating: boolean;
}

export const DashboardTab: React.FC<Props> = ({
  customers,
  products,
  orders,
  windows,
  summary,
  onSimulateBurst,
  simulating,
}) => {
  const totalRevenue = orders.reduce((acc, o) => acc + (o.totalAmount || 0), 0);

  const chartData = windows.slice(-14).map((w) => ({
    time: new Date(w.windowStart).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }),
    commandes: w.orderCount,
    montant: w.totalAmount,
  }));

  const stats = [
    {
      label: 'Clients Enregistrés',
      value: customers.length,
      sub: 'Customer-Service (CQRS)',
      icon: Users,
      accent: 'from-indigo-500 to-violet-500',
      pill: 'text-indigo-700 bg-indigo-50 border-indigo-100',
    },
    {
      label: 'Produits Catalogue',
      value: products.length,
      sub: `${products.filter((p) => p.etat === 'DISPONIBLE').length} disponibles`,
      icon: Boxes,
      accent: 'from-emerald-500 to-teal-500',
      pill: 'text-emerald-700 bg-emerald-50 border-emerald-100',
    },
    {
      label: 'Total Commandes',
      value: orders.length,
      sub: `${totalRevenue.toLocaleString('fr-FR')} MAD`,
      icon: ShoppingCart,
      accent: 'from-sky-500 to-cyan-500',
      pill: 'text-sky-700 bg-sky-50 border-sky-100',
    },
    {
      label: 'Fenêtre Kafka Streams (5s)',
      value: summary?.latestWindow?.orderCount ?? 0,
      sub: `${(summary?.latestWindow?.totalAmount ?? 0).toLocaleString('fr-FR')} MAD / 5s`,
      icon: Activity,
      accent: 'from-amber-500 to-orange-500',
      pill: 'text-amber-700 bg-amber-50 border-amber-100',
    },
  ];

  const pipelineSteps = [
    { title: 'Command REST', sub: 'API Gateway :8080', icon: Zap },
    { title: 'Axon Event Store', sub: 'Event Sourcing :8124', icon: Database },
    { title: 'Read Projection', sub: 'MySQL 8.0 :3306', icon: Layers },
    { title: 'Kafka Streams', sub: 'Fenêtre 5s :8084', icon: Radio },
  ];

  return (
    <div className="space-y-6">
      {/* Innovative Event-Driven Pipeline Flow Banner */}
      <div className="rounded-3xl border border-indigo-100/80 bg-gradient-to-r from-indigo-50/80 via-white to-sky-50/80 p-5 shadow-xs">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold tracking-wide text-indigo-700 uppercase">
            Pipeline Événementiel CQRS &amp; Streaming Actif
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100/80 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
            <span className="h-1.5 w-1.5 animate-ping rounded-full bg-emerald-600" />
            Synchronisation temps réel
          </span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {pipelineSteps.map((step, idx) => (
            <div key={step.title} className="flex items-center gap-2">
              <div className="flex flex-1 items-center gap-3 rounded-2xl border border-slate-200/70 bg-white/95 px-4 py-3 shadow-2xs">
                <div className="rounded-xl bg-indigo-50 p-2 text-indigo-600">
                  <step.icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900">{step.title}</p>
                  <p className="text-[11px] text-slate-500">{step.sub}</p>
                </div>
              </div>
              {idx < pipelineSteps.length - 1 && (
                <ArrowRight className="hidden h-4 w-4 shrink-0 text-indigo-300 lg:block" />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="group relative overflow-hidden rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:shadow-md"
          >
            <div className={`absolute top-0 left-0 h-1 w-full bg-gradient-to-r ${s.accent}`} />
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  {s.label}
                </p>
                <p className="mt-2 text-3xl font-extrabold text-slate-900">{s.value}</p>
                <p className="mt-1 text-xs font-medium text-slate-500">{s.sub}</p>
              </div>
              <div className={`rounded-2xl border p-3 ${s.pill}`}>
                <s.icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Real-Time Kafka Streams Section */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="inline-flex h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500" />
              <h2 className="text-lg font-extrabold text-slate-900">
                Real-Time Data Analytics — Kafka Streams (Fenêtre Tumbling 5s)
              </h2>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              Agrégation continue du nombre et du montant des commandes par fenêtre de 5 secondes
              (topic <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">orders-events</code>)
            </p>
          </div>
          <button
            onClick={onSimulateBurst}
            disabled={simulating || customers.length === 0 || products.length === 0}
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:from-indigo-700 hover:to-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Zap className="h-4 w-4" />
            {simulating ? 'Envoi en cours...' : 'Simuler Trafic (3 Commandes)'}
          </button>
        </div>

        {chartData.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 text-center">
            <BarChart3 className="h-10 w-10 text-slate-400" />
            <p className="mt-3 text-sm font-medium text-slate-700">
              En attente d&apos;événements de commande sur Kafka...
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Créez une commande ou cliquez sur &quot;Simuler Trafic&quot; pour observer la fenêtre de 5s.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="h-68 rounded-2xl border border-slate-100 bg-slate-50/60 p-4">
              <p className="mb-2 text-xs font-bold tracking-wide text-slate-600 uppercase">
                Nombre de commandes / fenêtre 5s
              </p>
              <ResponsiveContainer width="100%" height="90%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="time" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="commandes" fill="#4f46e5" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="h-68 rounded-2xl border border-slate-100 bg-slate-50/60 p-4">
              <p className="mb-2 text-xs font-bold tracking-wide text-slate-600 uppercase">
                Montant total (MAD) / fenêtre 5s
              </p>
              <ResponsiveContainer width="100%" height="90%">
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="time" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="montant"
                    stroke="#0284c7"
                    fill="#bae6fd"
                    strokeWidth={2.5}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* Infrastructure & Pattern Health Summary */}
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="mb-4 flex items-center gap-2">
          <Layers className="h-5 w-5 text-indigo-600" />
          <h3 className="text-base font-bold text-slate-900">
            Topologie Micro-Services &amp; Services Techniques
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { name: 'Axon Server (CQRS & Event Store)', port: '8024 / 8124' },
            { name: 'Apache Kafka & Kafka Streams', port: '9092 / 8084' },
            { name: 'Spring Cloud Gateway & Eureka', port: '8080 / 8761' },
            { name: 'Spring Cloud Config & JWT Auth', port: '8888 / 8085' },
            { name: 'Customer / Inventory / Order', port: '8081 / 8082 / 8083' },
            { name: 'MySQL 8.0 Read Projections', port: '3306' },
          ].map((item) => (
            <div
              key={item.name}
              className="flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3"
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span className="text-sm font-medium text-slate-800">{item.name}</span>
              </div>
              <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-0.5 font-mono text-xs text-slate-600">
                {item.port}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
