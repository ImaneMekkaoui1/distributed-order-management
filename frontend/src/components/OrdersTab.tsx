import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import type { Customer, Order, OrderLine, OrderStatus, Product } from '../types';
import { orderApi } from '../services/api';

interface Props {
  orders: Order[];
  customers: Customer[];
  products: Product[];
  onRefresh: () => Promise<void>;
}

const statusBadges: Record<OrderStatus, string> = {
  CREE: 'bg-slate-100 text-slate-700 border-slate-200',
  ACTIVEE: 'bg-sky-100 text-sky-800 border-sky-200',
  EN_PREPARATION: 'bg-amber-100 text-amber-800 border-amber-200',
  EXPEDIEE: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  LIVREE: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  ABANDONNEE: 'bg-rose-100 text-rose-800 border-rose-200',
};

const ALL_STATUSES: OrderStatus[] = [
  'CREE',
  'ACTIVEE',
  'EN_PREPARATION',
  'EXPEDIEE',
  'LIVREE',
  'ABANDONNEE',
];

export const OrdersTab: React.FC<Props> = ({ orders, customers, products, onRefresh }) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [customerId, setCustomerId] = useState('');
  const [adresseLivraison, setAdresseLivraison] = useState('');
  const [lines, setLines] = useState<OrderLine[]>([]);

  const customerMap = new Map(customers.map((c) => [c.id, c]));
  const productMap = new Map(products.map((p) => [p.id, p]));

  const openForm = () => {
    const firstCust = customers[0];
    const firstProd = products[0];
    setCustomerId(firstCust?.id || '');
    setAdresseLivraison(firstCust?.adresse || 'Casablanca, Maroc');
    setLines(
      firstProd
        ? [{ productId: firstProd.id, quantite: 1, prixUnitaire: firstProd.prix, remise: 0 }]
        : []
    );
    setShowForm(true);
  };

  const addLine = () => {
    const prod = products[0];
    if (!prod) return;
    setLines([...lines, { productId: prod.id, quantite: 1, prixUnitaire: prod.prix, remise: 0 }]);
  };

  const updateLine = (idx: number, patch: Partial<OrderLine>) => {
    setLines(lines.map((l, i) => (i === idx ? { ...l, ...patch } : l)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerId || lines.length === 0) return;
    await orderApi.create({
      customerId,
      adresseLivraison,
      orderLines: lines,
    });
    setShowForm(false);
    setTimeout(() => onRefresh(), 450);
  };

  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    try {
      await orderApi.updateStatus(orderId, status);
      setTimeout(() => onRefresh(), 300);
    } catch (err) {
      console.error(err);
    }
  };

  const draftTotal = lines.reduce(
    (sum, l) => sum + l.quantite * l.prixUnitaire * (1 - l.remise / 100),
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Gestion des Commandes (Order-Service)</h2>
          <p className="text-xs text-slate-500">
            Chaque commande créée émet un événement Axon et alimente Kafka Streams en temps réel
          </p>
        </div>
        <button
          onClick={openForm}
          disabled={customers.length === 0 || products.length === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" />
          Nouvelle Commande
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center gap-2 text-indigo-700">
            <ShoppingBag className="h-5 w-5" />
            <h3 className="font-bold">Créer une Commande (CreateOrderCommand)</h3>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">Client</label>
              <select
                required
                value={customerId}
                onChange={(e) => {
                  const cid = e.target.value;
                  setCustomerId(cid);
                  const cust = customerMap.get(cid);
                  if (cust) setAdresseLivraison(cust.adresse);
                }}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nom} ({c.email})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-600">
                Adresse de livraison
              </label>
              <input
                required
                value={adresseLivraison}
                onChange={(e) => setAdresseLivraison(e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600 uppercase">
                Lignes de commande
              </span>
              <button
                type="button"
                onClick={addLine}
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                + Ajouter un produit
              </button>
            </div>
            {lines.map((line, idx) => (
              <div key={idx} className="grid grid-cols-12 items-center gap-2">
                <select
                  value={line.productId}
                  onChange={(e) => {
                    const pid = e.target.value;
                    const p = productMap.get(pid);
                    updateLine(idx, {
                      productId: pid,
                      prixUnitaire: p ? p.prix : line.prixUnitaire,
                    });
                  }}
                  className="col-span-5 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nom} ({p.prix} MAD)
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  value={line.quantite}
                  onChange={(e) => updateLine(idx, { quantite: Number(e.target.value) })}
                  placeholder="Qté"
                  className="col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={line.prixUnitaire}
                  onChange={(e) => updateLine(idx, { prixUnitaire: Number(e.target.value) })}
                  placeholder="Prix"
                  className="col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={line.remise}
                  onChange={(e) => updateLine(idx, { remise: Number(e.target.value) })}
                  placeholder="Remise %"
                  className="col-span-2 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setLines(lines.filter((_, i) => i !== idx))}
                  disabled={lines.length === 1}
                  className="col-span-1 flex justify-center text-slate-400 hover:text-red-600 disabled:opacity-30"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <span className="text-sm font-bold text-slate-900">
              Total estimé : {draftTotal.toLocaleString('fr-FR')} MAD
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm text-slate-600"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Valider la Commande
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="space-y-3">
        {orders.map((order) => {
          const customer = customerMap.get(order.customerId);
          const expanded = expandedId === order.id;
          return (
            <div
              key={order.id}
              className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                <div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-slate-900">
                      {customer?.nom || order.customerId}
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                        statusBadges[order.statut]
                      }`}
                    >
                      {order.statut}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap gap-3 text-xs text-slate-500">
                    <span className="font-mono">{order.id}</span>
                    <span>• Livraison : {order.adresseLivraison}</span>
                    <span>
                      • Date : {new Date(order.dateCommande).toLocaleString('fr-FR')}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="text-base font-bold text-slate-900">
                    {order.totalAmount.toLocaleString('fr-FR')} MAD
                  </span>
                  <select
                    value={order.statut}
                    disabled={order.statut === 'LIVREE' || order.statut === 'ABANDONNEE'}
                    onChange={(e) =>
                      handleStatusChange(order.id, e.target.value as OrderStatus)
                    }
                    className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-50"
                  >
                    {ALL_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={() => setExpandedId(expanded ? null : order.id)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                  >
                    {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {expanded && (
                <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-3">
                  <p className="mb-2 text-xs font-semibold text-slate-500 uppercase">
                    Lignes de commande ({order.orderLines.length})
                  </p>
                  <div className="space-y-1.5">
                    {order.orderLines.map((line, i) => {
                      const prod = productMap.get(line.productId);
                      const sub = line.quantite * line.prixUnitaire * (1 - line.remise / 100);
                      return (
                        <div
                          key={line.id || i}
                          className="flex items-center justify-between rounded-xl bg-white px-3.5 py-2 text-xs"
                        >
                          <span className="font-semibold text-slate-800">
                            {prod?.nom || line.productId}
                          </span>
                          <span className="text-slate-600">
                            {line.quantite} × {line.prixUnitaire.toLocaleString('fr-FR')} MAD
                            {line.remise > 0 ? ` (-${line.remise}%)` : ''}
                          </span>
                          <span className="font-bold text-slate-900">
                            {sub.toLocaleString('fr-FR')} MAD
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
