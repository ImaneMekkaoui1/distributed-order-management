import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Boxes,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  ShieldCheck,
  ShoppingCart,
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

  const navItems: { id: Tab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Dashboard & Analytics', icon: LayoutDashboard },
    { id: 'customers', label: 'Clients', icon: Users },
    { id: 'inventory', label: 'Inventaire & Produits', icon: Boxes },
    { id: 'orders', label: 'Commandes', icon: ShoppingCart },
  ];

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-68 flex-col border-r border-slate-200 bg-slate-900 text-slate-100 lg:flex">
        <div className="border-b border-slate-800 px-6 py-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 font-bold text-white">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-bold tracking-tight">OrderFlow CQRS</h1>
              <p className="text-[11px] text-slate-400">Axon • Kafka Streams • Cloud</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-800 p-4 text-xs">
          <div className="mb-3 flex items-center justify-between rounded-xl bg-slate-800/80 px-3 py-2.5">
            <div>
              <p className="font-semibold text-white">{session.username}</p>
              <p className="text-[10px] text-emerald-400">JWT Actif • {session.role}</p>
            </div>
            <button
              onClick={handleLogout}
              title="Déconnexion"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-700 hover:text-white"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
          <p className="font-semibold text-slate-200">Imane Mekkaoui</p>
          <p className="text-slate-400">Master SDIA — Systèmes Distribués</p>
        </div>
      </aside>

      <div className="flex flex-1 flex-col">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {navItems.find((n) => n.id === tab)?.label}
            </h2>
            <p className="text-xs text-slate-500">
              Architecture Événementielle Micro-Services • CQRS & Event Sourcing
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 sm:inline-flex">
              <ShieldCheck className="h-3.5 w-3.5" />
              JWT Bearer Protégé
            </span>
            <button
              onClick={loadAll}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Actualiser
            </button>
          </div>
        </header>

        <main className="flex-1 p-6">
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
