import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Boxes,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  analyticsApi,
  customerApi,
  inventoryApi,
  orderApi,
  type AuthSession,
} from './services/api';
import type { AnalyticsSummary, Category, Customer, Order, Product, WindowAnalytics } from './types';
import { DashboardTab } from './components/DashboardTab';
import { CustomersTab } from './components/CustomersTab';
import { InventoryTab } from './components/InventoryTab';
import { OrdersTab } from './components/OrdersTab';
import { LoginView } from './components/LoginView';

type Tab = 'dashboard' | 'customers' | 'inventory' | 'orders';

export function App() {
  const [session, setSession] = useState<AuthSession | null>(() => {
    const raw = localStorage.getItem('auth_user');
    return raw ? JSON.parse(raw) : null;
  });
  const [tab, setTab] = useState<Tab>('dashboard');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [windows, setWindows] = useState<WindowAnalytics[]>([]);
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [simulating, setSimulating] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('auth_user');
    setSession(null);
  };

  const loadAll = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    try {
      const [custRes, catRes, prodRes, ordRes, winRes, sumRes] = await Promise.allSettled([
        customerApi.getAll(),
        inventoryApi.getCategories(),
        inventoryApi.getProducts(),
        orderApi.getAll(),
        analyticsApi.getWindows(),
        analyticsApi.getSummary(),
      ]);
      if (custRes.status === 'fulfilled') setCustomers(custRes.value);
      if (catRes.status === 'fulfilled') setCategories(catRes.value);
      if (prodRes.status === 'fulfilled') setProducts(prodRes.value);
      if (ordRes.status === 'fulfilled') setOrders(ordRes.value);
      if (winRes.status === 'fulfilled') setWindows(winRes.value);
      if (sumRes.status === 'fulfilled') setSummary(sumRes.value);
    } finally {
      setLoading(false);
    }
  }, [session]);

  useEffect(() => {
    if (!session) return;
    loadAll();
    const interval = setInterval(async () => {
      try {
        const [w, s] = await Promise.all([analyticsApi.getWindows(), analyticsApi.getSummary()]);
        setWindows(w);
        setSummary(s);
      } catch {
        // silent poll fallback
      }
    }, 2500);
    return () => clearInterval(interval);
  }, [loadAll, session]);

  const handleSimulateBurst = async () => {
    if (customers.length === 0 || products.length === 0) return;
    setSimulating(true);
    try {
      for (let i = 0; i < 3; i++) {
        const cust = customers[i % customers.length];
        const prod = products[i % products.length];
        await orderApi.create({
          customerId: cust.id,
          adresseLivraison: cust.adresse,
          orderLines: [
            {
              productId: prod.id,
              quantite: (i % 3) + 1,
              prixUnitaire: prod.prix,
              remise: i === 1 ? 5 : 0,
            },
          ],
        });
      }
      setTimeout(() => loadAll(), 1000);
    } finally {
      setSimulating(false);
    }
  };

  if (!session) {
    return <LoginView onSuccess={(s) => setSession(s)} />;
  }

  const navItems: {
    id: Tab;
    label: string;
    badge?: number;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: 'dashboard', label: 'Dashboard & Analytics', icon: LayoutDashboard },
    { id: 'customers', label: 'Clients', badge: customers.length, icon: Users },
    { id: 'inventory', label: 'Inventaire & Produits', badge: products.length, icon: Boxes },
    { id: 'orders', label: 'Commandes', badge: orders.length, icon: ShoppingCart },
  ];

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/40 text-slate-900">
      {/* Light Frosted Sidebar */}
      <aside className="hidden w-72 flex-col border-r border-slate-200/80 bg-white/85 backdrop-blur-xl lg:flex">
        <div className="border-b border-slate-100 px-6 py-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-tr from-indigo-600 to-sky-500 text-white shadow-md shadow-indigo-500/20">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-slate-900">
                OrderFlow CQRS
              </h1>
              <p className="text-[11px] font-medium text-slate-500">
                Axon • Kafka Streams • Cloud
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5 px-4 py-5">
          <p className="px-3 pb-2 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
            Navigation
          </p>
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex w-full items-center justify-between rounded-2xl px-4 py-3 text-sm font-semibold transition ${
                  active
                    ? 'bg-gradient-to-r from-indigo-600 to-sky-600 text-white shadow-md shadow-indigo-500/20'
                    : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3">
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </span>
                {typeof item.badge === 'number' && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-100 p-4">
          <div className="mb-3 flex items-center justify-between rounded-2xl border border-slate-200/70 bg-slate-50/80 px-3.5 py-2.5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-100 text-xs font-bold text-indigo-700">
                {session.username.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">{session.username}</p>
                <p className="text-[10px] font-medium text-emerald-600">
                  JWT Actif • {session.role}
                </p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              title="Déconnexion"
              className="rounded-xl p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
          <div className="rounded-xl bg-indigo-50/60 px-3 py-2 text-[11px]">
            <p className="font-bold text-indigo-900">Imane Mekkaoui</p>
            <p className="text-indigo-700/80">Master SDIA — Systèmes Distribués</p>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col">
        <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 bg-white/80 px-6 py-4 backdrop-blur-md">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
                {navItems.find((n) => n.id === tab)?.label}
              </h2>
              <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                <Sparkles className="h-3 w-3" />
                Live EDA
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Architecture Événementielle Micro-Services • Event Sourcing &amp; CQRS
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex gap-1 lg:hidden">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  onClick={() => setTab(item.id)}
                  className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold ${
                    tab === item.id
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {item.label.split(' ')[0]}
                </button>
              ))}
            </div>
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 sm:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5" />
              Gateway JWT Protégé
            </span>
            <button
              onClick={loadAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Actualiser
            </button>
          </div>
        </header>

        <main className="flex-1 p-6 lg:p-8">
          {tab === 'dashboard' && (
            <DashboardTab
              customers={customers}
              products={products}
              orders={orders}
              windows={windows}
              summary={summary}
              onSimulateBurst={handleSimulateBurst}
              simulating={simulating}
            />
          )}
          {tab === 'customers' && <CustomersTab customers={customers} onRefresh={loadAll} />}
          {tab === 'inventory' && (
            <InventoryTab categories={categories} products={products} onRefresh={loadAll} />
          )}
          {tab === 'orders' && (
            <OrdersTab
              orders={orders}
              customers={customers}
              products={products}
              onRefresh={loadAll}
            />
          )}
        </main>
      </div>
    </div>
  );
}

export default App;
