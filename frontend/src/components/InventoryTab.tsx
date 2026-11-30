import React, { useState } from 'react';
import { FolderPlus, Minus, PackagePlus, Plus, Tag } from 'lucide-react';
import type { Category, Product, ProductStatus } from '../types';
import { inventoryApi } from '../services/api';

interface Props {
  categories: Category[];
  products: Product[];
  onRefresh: () => Promise<void>;
}

const statusColors: Record<ProductStatus, string> = {
  DISPONIBLE: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  RUPTURE: 'bg-rose-100 text-rose-800 border-rose-200',
  PRODUCTION: 'bg-amber-100 text-amber-800 border-amber-200',
  ABANDON: 'bg-slate-200 text-slate-700 border-slate-300',
};

export const InventoryTab: React.FC<Props> = ({ categories, products, onRefresh }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [showCatForm, setShowCatForm] = useState(false);
  const [showProdForm, setShowProdForm] = useState(false);

  const [catForm, setCatForm] = useState({ nom: '', description: '' });
  const [prodForm, setProdForm] = useState({
    nom: '',
    prix: 1000,
    quantiteEnStock: 10,
    etat: 'DISPONIBLE' as ProductStatus,
    categoryId: '',
  });

  const filteredProducts =
    selectedCategory === 'ALL'
      ? products
      : products.filter((p) => p.categoryId === selectedCategory);

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    await inventoryApi.createCategory(catForm);
    setCatForm({ nom: '', description: '' });
    setShowCatForm(false);
    setTimeout(() => onRefresh(), 350);
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const categoryId = prodForm.categoryId || categories[0]?.id;
    if (!categoryId) return;
    await inventoryApi.createProduct({ ...prodForm, categoryId });
    setProdForm({ nom: '', prix: 1000, quantiteEnStock: 10, etat: 'DISPONIBLE', categoryId: '' });
    setShowProdForm(false);
    setTimeout(() => onRefresh(), 350);
  };

  const handleStockDelta = async (id: string, delta: number) => {
    try {
      await inventoryApi.updateStock(id, delta);
      setTimeout(() => onRefresh(), 300);
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setSelectedCategory('ALL')}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              selectedCategory === 'ALL'
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            Toutes ({products.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setSelectedCategory(cat.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                selectedCategory === cat.id
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Tag className="h-3.5 w-3.5" />
              {cat.nom}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowCatForm(!showCatForm)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <FolderPlus className="h-4 w-4" />
            Catégorie
          </button>
          <button
            onClick={() => setShowProdForm(!showProdForm)}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700"
          >
            <PackagePlus className="h-4 w-4" />
            Nouveau Produit
          </button>
        </div>
      </div>

      {showCatForm && (
        <form
          onSubmit={handleCreateCategory}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
        >
          <h3 className="mb-3 font-bold text-slate-900">Nouvelle Catégorie (CreateCategoryCommand)</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              required
              placeholder="Nom de la catégorie"
              value={catForm.nom}
              onChange={(e) => setCatForm({ ...catForm, nom: e.target.value })}
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
            <input
              placeholder="Description"
              value={catForm.description}
              onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
              className="rounded-xl border border-slate-200 px-3.5 py-2 text-sm"
            />
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCatForm(false)}
              className="rounded-xl border border-slate-200 px-3.5 py-1.5 text-sm text-slate-600"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-1.5 text-sm font-semibold text-white"
            >
              Créer
            </button>
          </div>
        </form>
      )}

      {showProdForm && (
        <form
          onSubmit={handleCreateProduct}
          className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm"
        >
          <h3 className="mb-3 font-bold text-indigo-700">Nouveau Produit (CreateProductCommand)</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <input
              required
              placeholder="Nom du produit"
              value={prodForm.nom}
              onChange={(e) => setProdForm({ ...prodForm, nom: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <select
              required
              value={prodForm.categoryId || categories[0]?.id || ''}
              onChange={(e) => setProdForm({ ...prodForm, categoryId: e.target.value })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.nom}
                </option>
              ))}
            </select>
            <input
              required
              type="number"
              min="0"
              step="0.01"
              placeholder="Prix (MAD)"
              value={prodForm.prix}
              onChange={(e) => setProdForm({ ...prodForm, prix: Number(e.target.value) })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <input
              required
              type="number"
              min="0"
              placeholder="Quantité"
              value={prodForm.quantiteEnStock}
              onChange={(e) =>
                setProdForm({ ...prodForm, quantiteEnStock: Number(e.target.value) })
              }
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <select
              value={prodForm.etat}
              onChange={(e) => setProdForm({ ...prodForm, etat: e.target.value as ProductStatus })}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="DISPONIBLE">DISPONIBLE</option>
              <option value="RUPTURE">RUPTURE</option>
              <option value="PRODUCTION">PRODUCTION</option>
              <option value="ABANDON">ABANDON</option>
            </select>
          </div>
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowProdForm(false)}
              className="rounded-xl border border-slate-200 px-3.5 py-1.5 text-sm text-slate-600"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-1.5 text-sm font-semibold text-white"
            >
              Créer Produit
            </button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
            <tr>
              <th className="px-5 py-3.5">Produit</th>
              <th className="px-5 py-3.5">Catégorie</th>
              <th className="px-5 py-3.5">Prix Unitaire</th>
              <th className="px-5 py-3.5">Stock</th>
              <th className="px-5 py-3.5">État</th>
              <th className="px-5 py-3.5 text-right">Ajustement Stock</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredProducts.map((p) => (
              <tr key={p.id} className="hover:bg-slate-50/70">
                <td className="px-5 py-3.5">
                  <div className="font-semibold text-slate-900">{p.nom}</div>
                  <div className="font-mono text-[11px] text-slate-400">{p.id}</div>
                </td>
                <td className="px-5 py-3.5 text-slate-600">{p.categoryName || '—'}</td>
                <td className="px-5 py-3.5 font-semibold text-slate-900">
                  {p.prix.toLocaleString('fr-FR')} MAD
                </td>
                <td className="px-5 py-3.5 font-mono font-semibold text-slate-800">
                  {p.quantiteEnStock}
                </td>
                <td className="px-5 py-3.5">
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      statusColors[p.etat]
                    }`}
                  >
                    {p.etat}
                  </span>
                </td>
                <td className="px-5 py-3.5 text-right">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      onClick={() => handleStockDelta(p.id, -1)}
                      disabled={p.quantiteEnStock <= 0}
                      className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => handleStockDelta(p.id, 5)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                    >
                      <Plus className="h-3.5 w-3.5" />5
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
