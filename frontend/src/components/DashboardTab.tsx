import React from 'react';
import {
  Activity,
  BarChart3,
  Boxes,
  CheckCircle2,
  Layers,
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
      color: 'text-indigo-600 bg-indigo-50 border-indigo-100',
    },
    {
      label: 'Produits Catalogue',
      value: products.length,
      sub: `${products.filter((p) => p.etat === 'DISPONIBLE').length} disponibles`,
      icon: Boxes,
      color: 'text-emerald-600 bg-emerald-50 border-emerald-100',
    },
    {
      label: 'Total Commandes',
      value: orders.length,
      sub: `${totalRevenue.toLocaleString('fr-FR')} MAD`,
      icon: ShoppingCart,
      color: 'text-sky-600 bg-sky-50 border-sky-100',
    },
    {
      label: 'Fenêtre Kafka Streams (5s)',
      value: summary?.latestWindow?.orderCount ?? 0,
      sub: `${(summary?.latestWindow?.totalAmount ?? 0).toLocaleString('fr-FR')} MAD / 5s`,
      icon: Activity,
      color: 'text-amber-600 bg-amber-50 border-amber-100',
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:shadow-md"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  {s.label}
                </p>
                <p className="mt-2 text-3xl font-bold text-slate-900">{s.value}</p>
                <p className="mt-1 text-xs text-slate-500">{s.sub}</p>
              </div>
              <div className={`rounded-xl border p-3 ${s.color}`}>
                <s.icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Real-Time Kafka Streams Section */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex h-2.5 w-2.5 animate-pulse rounded-full bg-emerald-500" />
              <h2 className="text-lg font-bold text-slate-900">
                Real-Time Data Analytics — Kafka Streams (Fenêtre Tumbling 5s)
              </h2>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              Agrégation en temps réel du nombre et du montant total des commandes par fenêtre de 5
              secondes (topic <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">orders-events</code>)
            </p>
          </div>
          <button
            onClick={onSimulateBurst}
            disabled={simulating || customers.length === 0 || products.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Zap className="h-4 w-4" />
            {simulating ? 'Envoi en cours...' : 'Simuler Trafic (3 Commandes)'}
          </button>
        </div>

        {chartData.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 text-center">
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
            <div className="h-64 rounded-xl border border-slate-100 bg-slate-50/50 p-4">
              <p className="mb-2 text-xs font-semibold text-slate-600 uppercase">
                Nombre de commandes / fenêtre 5s
              </p>
              <ResponsiveContainer width="100%" height="90%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="time" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="commandes" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="h-64 rounded-xl border border-slate-100 bg-slate-50/50 p-4">
              <p className="mb-2 text-xs font-semibold text-slate-600 uppercase">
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
                    stroke="#0ea5e9"
                    fill="#bae6fd"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </div>

      {/* Infrastructure & Pattern Health Summary */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="mb-4 flex items-center gap-2">
          <Layers className="h-5 w-5 text-indigo-600" />
          <h3 className="text-base font-bold text-slate-900">
            Topologie Micro-Services & Patterns Actifs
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
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3"
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span className="text-sm font-medium text-slate-800">{item.name}</span>
              </div>
              <span className="rounded-md bg-white px-2 py-0.5 text-xs font-mono text-slate-500 shadow-2xs">
                {item.port}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
