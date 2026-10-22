import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { receiptsApi, ApiError } from '../services/api';
import { Receipt } from '../types';
import { formatCO2e } from '../utils/format';
import {
  Calendar,
  Trash2,
  Eye,
  Filter,
  Loader2,
  AlertCircle,
  ShoppingBag,
  X,
  Search,
  ArrowUpDown,
  Tag,
  Leaf,
  FileSpreadsheet,
  Pencil,
  Save,
  Plus,
} from 'lucide-react';

function formatMoney(amount: number, currency?: string): string {
  const code = (currency || 'INR').toUpperCase();
  if (code === 'INR') return `₹${Number(amount).toFixed(2)}`;
  if (code === 'EUR') return `€${Number(amount).toFixed(2)}`;
  return `$${Number(amount).toFixed(2)}`;
}

export const HistoryTab: React.FC = () => {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 12, total: 0, pages: 1 });
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'carbon-desc' | 'carbon-asc' | 'cost-desc'>('newest');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<Receipt | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<{
    merchant: string;
    date: string;
    category: string;
    items: Array<{ name: string; quantity: number; price: number; category: string; unit?: string }>;
  }>({
    merchant: '',
    date: '',
    category: 'groceries',
    items: [],
  });
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  const fetchReceipts = useCallback(async (pageNum: number = 1, categoryFilter: string = '') => {
    setLoading(true);
    setError(null);
    try {
      const res = await receiptsApi.getAll({
        page: pageNum,
        limit: 12,
        category: categoryFilter || undefined,
      });

      const list = res.data?.receipts || res.receipts || [];
      const pag = res.data?.pagination || res.pagination || { page: pageNum, limit: 12, total: list.length, pages: 1 };
      setReceipts(list);
      setPagination(pag);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to fetch receipts history';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReceipts(1, selectedCategory);
  }, [selectedCategory, fetchReceipts]);

  const handleStartEdit = (receipt: Receipt) => {
    setEditForm({
      merchant: receipt.merchant,
      date: new Date(receipt.date).toISOString().split('T')[0],
      category: receipt.category || 'groceries',
      items: receipt.items.map((it) => ({
        name: it.name,
        quantity: it.quantity,
        price: it.price,
        category: it.category,
        unit: it.unit,
      })),
    });
    setIsEditing(true);
    setEditError(null);
  };

  const handleSaveEdit = async () => {
    if (!activeReceipt) return;
    const receiptId = activeReceipt._id || activeReceipt.id;
    if (!receiptId) return;

    if (!editForm.merchant.trim()) {
      setEditError('Merchant name is required');
      return;
    }

    if (editForm.items.length === 0) {
      setEditError('Receipt must contain at least one item');
      return;
    }

    setSavingEdit(true);
    setEditError(null);
    try {
      const calculatedTotal = editForm.items.reduce((s, it) => s + (it.price || 0) * (it.quantity || 1), 0);
      const res = await receiptsApi.update(receiptId, {
        merchant: editForm.merchant.trim(),
        date: editForm.date,
        category: editForm.category,
        total: Math.round(calculatedTotal * 100) / 100,
        items: editForm.items,
      });

      if (res.data?.receipt) {
        setActiveReceipt(res.data.receipt);
      }
      setIsEditing(false);
      fetchReceipts(pagination.page, selectedCategory);
    } catch (err) {
      setEditError(err instanceof ApiError ? err.message : 'Failed to save receipt updates');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this receipt record from your history?')) return;

    setDeletingId(id);
    try {
      await receiptsApi.delete(id);
      if (activeReceipt && (activeReceipt._id === id || activeReceipt.id === id)) {
        setActiveReceipt(null);
        setIsEditing(false);
      }
      fetchReceipts(pagination.page, selectedCategory);
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Failed to delete receipt');
    } finally {
      setDeletingId(null);
    }
  };

  // Client-side search and sort
  const filteredReceipts = useMemo(() => {
    let list = [...receipts];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (r) =>
          r.merchant.toLowerCase().includes(q) ||
          r.category.toLowerCase().includes(q) ||
          r.items?.some((it) => it.name.toLowerCase().includes(q))
      );
    }

    if (sortBy === 'newest') {
      list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    } else if (sortBy === 'carbon-desc') {
      list.sort((a, b) => (b.totalCarbonFootprint ?? 0) - (a.totalCarbonFootprint ?? 0));
    } else if (sortBy === 'carbon-asc') {
      list.sort((a, b) => (a.totalCarbonFootprint ?? 0) - (b.totalCarbonFootprint ?? 0));
    } else if (sortBy === 'cost-desc') {
      list.sort((a, b) => b.total - a.total);
    }

    return list;
  }, [receipts, searchQuery, sortBy]);

  const getCarbonBadge = (carbon: number | null | undefined) => {
    if (carbon === null || carbon === undefined) {
      return { label: 'Needs Review', style: 'bg-amber-500/15 text-amber-300 border-amber-500/40' };
    }
    if (carbon <= 25) {
      return { label: 'Low Impact', style: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' };
    }
    if (carbon <= 60) {
      return { label: 'Moderate', style: 'bg-cyan-500/15 text-[#4CD9E0] border-cyan-500/30' };
    }
    return { label: 'High Carbon', style: 'bg-amber-500/15 text-amber-400 border-amber-500/30' };
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#091120]/85 border border-white/[0.08] backdrop-blur-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-5 shadow-glass">
        <div>
          <span className="text-[11px] font-mono uppercase bg-cyan-500/10 text-cyan-300 px-3 py-1 rounded-full border border-cyan-500/25 font-semibold tracking-wider">
            Receipt History
          </span>
          <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-white mt-2 tracking-tight">
            Receipts & Purchase Ledger
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Review your recorded receipts, filter by store, and inspect estimated carbon allocations.
          </p>
        </div>

        {/* Search and Sort Toolbar */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Search box */}
          <div className="relative flex-1 md:w-60">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              placeholder="Search store, item, or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#060D1A] border border-white/[0.1] rounded-xl pl-10 pr-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400 transition-colors font-medium"
            />
          </div>

          {/* Sort Dropdown */}
          <div className="flex items-center gap-2 bg-[#060D1A] px-3.5 py-2.5 rounded-xl border border-white/[0.1] text-xs">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-400" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent text-xs text-white focus:outline-none cursor-pointer font-medium"
            >
              <option value="newest" className="bg-[#060D1A]">Newest First</option>
              <option value="carbon-desc" className="bg-[#060D1A]">Highest Carbon</option>
              <option value="carbon-asc" className="bg-[#060D1A]">Lowest Carbon</option>
              <option value="cost-desc" className="bg-[#060D1A]">Highest Spend</option>
            </select>
          </div>
        </div>
      </div>

      {/* Category Pills Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
        {['', 'groceries', 'dairy', 'meat', 'beverages', 'electronics', 'other'].map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-4 py-2 rounded-xl font-semibold transition-all whitespace-nowrap text-xs ${
              selectedCategory === cat
                ? 'bg-gradient-to-r from-cyan-400 to-emerald-400 text-[#060A12] shadow-md shadow-cyan-500/20'
                : 'bg-[#091120]/80 hover:bg-[#101C33] text-slate-400 hover:text-white border border-white/[0.08]'
            }`}
          >
            {cat === '' ? 'All Categories' : cat.charAt(0).toUpperCase() + cat.slice(1)}
          </button>
        ))}
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs sm:text-sm flex items-center gap-3 animate-fade-in">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading state */}
      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[340px] gap-3">
          <Loader2 className="w-8 h-8 text-cyan-400 animate-spin" />
          <p className="text-xs text-slate-400 font-mono">Loading your receipts...</p>
        </div>
      ) : filteredReceipts.length === 0 ? (
        <div className="p-16 text-center rounded-3xl bg-[#091120]/60 border border-white/[0.08] backdrop-blur-2xl space-y-3 shadow-glass">
          <div className="w-16 h-16 rounded-2xl bg-[#060D1A] border border-white/[0.08] flex items-center justify-center text-slate-500 mx-auto">
            <ShoppingBag className="w-8 h-8 opacity-40" />
          </div>
          <h3 className="font-heading font-extrabold text-base text-white">No Matching Records Found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            {searchQuery || selectedCategory
              ? 'No receipts matched your current filter criteria. Try resetting search parameters.'
              : 'You have not uploaded any receipts yet. Go to the Upload tab to record your first transaction!'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredReceipts.map((r) => {
              const id = r._id || r.id || '';
              const badge = getCarbonBadge(r.totalCarbonFootprint);
              return (
                <div
                  key={id}
                  className="p-6 rounded-2xl bg-[#091120]/85 border border-white/[0.08] hover:border-cyan-500/40 transition-all duration-200 hover:-translate-y-1 space-y-4 relative group shadow-glass hover:shadow-glow-cyan"
                >
                  <div className="flex justify-between items-start gap-2">
                    <div className="space-y-1">
                      <h4 className="font-heading font-extrabold text-base text-white group-hover:text-cyan-400 transition-colors tracking-tight">
                        {r.merchant}
                      </h4>
                      <div className="flex items-center gap-2 text-xs text-slate-400 font-mono">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{new Date(r.date).toLocaleDateString()}</span>
                        <span>•</span>
                        <span className="capitalize">{r.category}</span>
                      </div>
                    </div>
                    <span className={`text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full border font-bold ${badge.style}`}>
                      {badge.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-[#060D1A]/80 border border-white/[0.06] text-xs">
                    <div>
                      <span className="text-[10px] text-slate-400 block font-mono">Total Spend</span>
                      <span className="text-sm font-mono font-bold text-white">{formatMoney(r.total, r.currency)}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block font-mono">Emissions</span>
                      <span className="text-sm font-mono font-black text-cyan-400">
                        {r.totalCarbonFootprint === null ? 'Review needed' : `${formatCO2e(r.totalCarbonFootprint)} kg`}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => setActiveReceipt(r)}
                      className="flex-1 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-xs text-white font-semibold flex items-center justify-center gap-2 transition-all active:scale-95"
                    >
                      <Eye className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Inspect Items ({r.items?.length || 0})</span>
                    </button>
                    <button
                      onClick={() => handleDelete(id)}
                      disabled={deletingId === id}
                      title="Delete receipt record"
                      className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-rose-500/15 border border-white/[0.08] text-slate-400 hover:text-rose-400 transition-colors active:scale-95"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination Bar */}
          {pagination.pages > 1 && (
            <div className="flex items-center justify-between p-4 sm:p-5 rounded-2xl bg-[#091120]/80 border border-white/[0.08] text-xs shadow-glass">
              <span className="text-slate-400 font-mono">
                Page {pagination.page} of {pagination.pages} ({pagination.total} receipts logged)
              </span>
              <div className="flex gap-2">
                <button
                  disabled={pagination.page <= 1}
                  onClick={() => fetchReceipts(pagination.page - 1, selectedCategory)}
                  className="px-4 py-2 rounded-xl bg-[#060D1A] hover:bg-[#0D182B] disabled:opacity-40 text-white font-medium border border-white/[0.08] transition-colors"
                >
                  Previous
                </button>
                <button
                  disabled={pagination.page >= pagination.pages}
                  onClick={() => fetchReceipts(pagination.page + 1, selectedCategory)}
                  className="px-4 py-2 rounded-xl bg-[#060D1A] hover:bg-[#0D182B] disabled:opacity-40 text-white font-medium border border-white/[0.08] transition-colors"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Receipt Detail & Edit Modal */}
      {activeReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl animate-fade-in">
          <div className="bg-[#091120]/95 border border-white/[0.1] rounded-3xl max-w-lg w-full p-6 sm:p-8 relative shadow-2xl shadow-black/60 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-1">
              {!isEditing ? (
                <button
                  onClick={() => handleStartEdit(activeReceipt)}
                  className="px-3.5 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-cyan-500/30 text-xs text-cyan-300 font-semibold flex items-center gap-1.5 transition-all active:scale-95"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit Transaction</span>
                </button>
              ) : (
                <span className="text-xs font-mono uppercase text-cyan-400 font-bold flex items-center gap-1.5 tracking-wider">
                  <Pencil className="w-3.5 h-3.5" />
                  Editing Transaction Ledger
                </span>
              )}
              <button
                onClick={() => {
                  setActiveReceipt(null);
                  setIsEditing(false);
                }}
                className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-white/[0.06] transition-colors ml-auto"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {editError && (
              <div className="p-3.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
                <span>{editError}</span>
              </div>
            )}

            {isEditing ? (
              /* Edit Mode */
              <div className="space-y-4">
                <div className="space-y-3">
                  <div>
                    <label className="text-xs text-slate-400 font-medium block mb-1">Store / Merchant</label>
                    <input
                      type="text"
                      value={editForm.merchant}
                      onChange={(e) => setEditForm({ ...editForm, merchant: e.target.value })}
                      className="w-full bg-[#060D1A] border border-white/[0.1] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-cyan-400 font-medium"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-slate-400 font-medium block mb-1">Date</label>
                      <input
                        type="date"
                        value={editForm.date}
                        onChange={(e) => setEditForm({ ...editForm, date: e.target.value })}
                        className="w-full bg-[#060D1A] border border-white/[0.1] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-cyan-400 font-medium"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-slate-400 font-medium block mb-1">Category</label>
                      <select
                        value={editForm.category}
                        onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                        className="w-full bg-[#060D1A] border border-white/[0.1] rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-cyan-400 font-medium"
                      >
                        <option value="groceries">Groceries</option>
                        <option value="dairy">Dairy</option>
                        <option value="meat">Meat</option>
                        <option value="beverages">Beverages</option>
                        <option value="electronics">Electronics</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-white/[0.08]">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-semibold text-slate-300">Transaction Line Items</label>
                    <button
                      type="button"
                      onClick={() =>
                        setEditForm({
                          ...editForm,
                          items: [...editForm.items, { name: '', quantity: 1, price: 0, category: 'groceries' }],
                        })
                      }
                      className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-medium"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Item</span>
                    </button>
                  </div>

                  <div className="max-h-52 overflow-y-auto space-y-2.5 pr-1">
                    {editForm.items.map((it, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-[#060D1A] border border-white/[0.06] space-y-2">
                        <div className="flex gap-2 items-center">
                          <input
                            type="text"
                            placeholder="Product name"
                            value={it.name}
                            onChange={(e) => {
                              const updated = [...editForm.items];
                              updated[idx].name = e.target.value;
                              setEditForm({ ...editForm, items: updated });
                            }}
                            className="flex-1 bg-white/[0.04] border border-white/[0.1] rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const updated = editForm.items.filter((_, i) => i !== idx);
                              setEditForm({ ...editForm, items: updated });
                            }}
                            disabled={editForm.items.length <= 1}
                            className="p-1.5 rounded-lg hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 disabled:opacity-30"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <span className="text-[10px] text-slate-400 block font-mono">Qty</span>
                            <input
                              type="number"
                              min="0.1"
                              step="0.5"
                              value={it.quantity}
                              onChange={(e) => {
                                const updated = [...editForm.items];
                                updated[idx].quantity = parseFloat(e.target.value) || 1;
                                setEditForm({ ...editForm, items: updated });
                              }}
                              className="w-full bg-white/[0.04] border border-white/[0.1] rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-cyan-400 font-mono"
                            />
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block font-mono">Price ($)</span>
                            <input
                              type="number"
                              min="0"
                              step="0.1"
                              value={it.price}
                              onChange={(e) => {
                                const updated = [...editForm.items];
                                updated[idx].price = parseFloat(e.target.value) || 0;
                                setEditForm({ ...editForm, items: updated });
                              }}
                              className="w-full bg-white/[0.04] border border-white/[0.1] rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none focus:border-cyan-400 font-mono"
                            />
                          </div>
                          <div>
                            <span className="text-[10px] text-slate-400 block font-mono">Category</span>
                            <select
                              value={it.category}
                              onChange={(e) => {
                                const updated = [...editForm.items];
                                updated[idx].category = e.target.value;
                                setEditForm({ ...editForm, items: updated });
                              }}
                              className="w-full bg-white/[0.04] border border-white/[0.1] rounded-lg px-2 py-1 text-xs text-white focus:outline-none focus:border-cyan-400"
                            >
                              <option value="groceries">Groceries</option>
                              <option value="dairy">Dairy</option>
                              <option value="meat">Meat</option>
                              <option value="grains">Grains</option>
                              <option value="beverages">Beverages</option>
                              <option value="other">Other</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <p className="text-[10px] text-slate-400 pt-1 font-mono">
                    Emissions and total spend will automatically recalculate upon commit.
                  </p>
                </div>

                <div className="flex justify-end gap-2.5 pt-3 border-t border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    disabled={savingEdit}
                    className="px-4 py-2 rounded-xl bg-white/[0.04] text-xs text-slate-400 hover:text-white"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveEdit}
                    disabled={savingEdit}
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-[#060A12] font-bold text-xs flex items-center gap-2 shadow-md shadow-cyan-500/20 active:scale-95"
                  >
                    {savingEdit ? <Loader2 className="w-3.5 h-3.5 animate-spin text-[#060A12]" /> : <Save className="w-3.5 h-3.5 text-[#060A12]" />}
                    <span>{savingEdit ? 'Recalculating...' : 'Save & Recalculate'}</span>
                  </button>
                </div>
              </div>
            ) : (
              /* View Mode */
              <>
                <div className="space-y-1.5">
                  <span className="text-[10px] font-mono uppercase bg-cyan-500/15 text-cyan-300 px-2.5 py-0.5 rounded-full border border-cyan-500/30 font-bold tracking-wider">
                    {activeReceipt.category}
                  </span>
                  <h3 className="text-2xl font-heading font-extrabold text-white mt-1.5">
                    {activeReceipt.merchant}
                  </h3>
                  <p className="text-xs text-slate-400 font-mono">
                    Logged on {new Date(activeReceipt.date).toLocaleDateString()}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-[#060D1A]/90 border border-white/[0.08] text-xs">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-mono">Total Spend</span>
                    <span className="font-mono font-bold text-white text-lg">
                      {formatMoney(activeReceipt.total, activeReceipt.currency)}
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 block font-mono">Carbon Footprint</span>
                    <span className="font-mono font-black text-cyan-400 text-lg">
                      {activeReceipt.totalCarbonFootprint === null
                        ? 'Review needed'
                        : `${formatCO2e(activeReceipt.totalCarbonFootprint)} kg CO₂e`}
                    </span>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider mb-3">
                    Itemized Carbon Breakdown
                  </h4>
                  <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                    {activeReceipt.items.map((item, i) => (
                      <div
                        key={i}
                        className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.06] text-xs flex justify-between items-center hover:border-white/[0.12] transition-colors"
                      >
                        <div>
                          <div className="font-semibold text-white">{item.name}</div>
                          <div className="text-[10px] text-slate-400 capitalize font-mono mt-0.5">
                            {item.category} • qty: {item.quantity} {item.unit || ''} • {formatMoney(item.price, activeReceipt.currency)}
                          </div>
                        </div>
                        <div className="text-right">
                          <span className="font-mono text-amber-400 font-bold block text-sm">
                            {item.carbonFootprint === null ? 'Review' : `${formatCO2e(item.carbonFootprint)} kg`}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

