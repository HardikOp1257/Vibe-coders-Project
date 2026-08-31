import React, { useEffect, useState, useCallback } from 'react';
import { receiptsApi, ApiError } from '../services/api';
import { Receipt } from '../types';
import { Calendar, Trash2, Eye, Filter, Loader2, AlertCircle, ShoppingBag, X } from 'lucide-react';

export const HistoryTab: React.FC = () => {
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 1 });
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<Receipt | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchReceipts = useCallback(async (pageNum: number = 1, categoryFilter: string = '') => {
    setLoading(true);
    setError(null);
    try {
      const res = await receiptsApi.getAll({
        page: pageNum,
        limit: 10,
        category: categoryFilter || undefined,
      });

      if (res.receipts) {
        setReceipts(res.receipts);
        setPagination(res.pagination);
      }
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

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this receipt record?')) return;

    setDeletingId(id);
    try {
      await receiptsApi.delete(id);
      if (activeReceipt && (activeReceipt._id === id || activeReceipt.id === id)) {
        setActiveReceipt(null);
      }
      fetchReceipts(pagination.page, selectedCategory);
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Failed to delete receipt');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Filter */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 rounded-2xl bg-[#0F1D2E] border border-[#8FA6BC]/20">
        <div>
          <span className="text-xs font-mono uppercase text-[#4CD9E0] tracking-wider">
            User Receipt Database
          </span>
          <h1 className="text-2xl font-bold font-[#Space_Grotesk] text-[#E9F1F7] mt-1">
            Receipt History
          </h1>
          <p className="text-xs text-[#8FA6BC] mt-0.5">
            View, filter, and inspect detailed carbon breakdowns for your recorded receipts.
          </p>
        </div>

        {/* Filter */}
        <div className="flex items-center gap-2 bg-[#0D1826] px-3 py-2 rounded-xl border border-[#8FA6BC]/20 shrink-0">
          <Filter className="w-4 h-4 text-[#8FA6BC]" />
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-transparent text-xs text-[#E9F1F7] focus:outline-none cursor-pointer"
          >
            <option value="" className="bg-[#0D1826]">All Categories</option>
            <option value="groceries" className="bg-[#0D1826]">Groceries</option>
            <option value="dairy" className="bg-[#0D1826]">Dairy</option>
            <option value="meat" className="bg-[#0D1826]">Meat</option>
            <option value="electronics" className="bg-[#0D1826]">Electronics</option>
            <option value="beverages" className="bg-[#0D1826]">Beverages</option>
            <option value="other" className="bg-[#0D1826]">Other</option>
          </select>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Loading state */}
      {loading ? (
        <div className="flex flex-col items-center justify-center min-h-[300px] gap-3">
          <Loader2 className="w-8 h-8 text-[#4CD9E0] animate-spin" />
          <p className="text-sm text-[#8FA6BC]">Loading receipts...</p>
        </div>
      ) : receipts.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-[#0F1D2E] border border-[#8FA6BC]/15 space-y-3">
          <ShoppingBag className="w-12 h-12 text-[#8FA6BC] mx-auto opacity-50" />
          <h3 className="text-base font-semibold text-[#E9F1F7]">No Receipts Found</h3>
          <p className="text-xs text-[#8FA6BC] max-w-sm mx-auto">
            {selectedCategory
              ? `No receipts found matching category "${selectedCategory}".`
              : 'You have not uploaded any receipts yet. Go to the Upload tab to get started!'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {receipts.map((r) => {
              const id = r._id || r.id || '';
              return (
                <div
                  key={id}
                  className="p-5 rounded-2xl bg-[#0F1D2E] border border-[#8FA6BC]/15 hover:border-[#4CD9E0]/40 transition-all space-y-3 relative group"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-semibold text-sm text-[#E9F1F7]">{r.merchant}</h4>
                      <div className="flex items-center gap-1.5 text-xs text-[#8FA6BC] mt-0.5">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{new Date(r.date).toLocaleDateString()}</span>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono uppercase bg-[#4CD9E0]/10 text-[#4CD9E0] px-2 py-0.5 rounded border border-[#4CD9E0]/20 capitalize">
                      {r.category}
                    </span>
                  </div>

                  <div className="flex justify-between items-end pt-2 border-t border-[#8FA6BC]/10">
                    <div>
                      <span className="text-[10px] text-[#8FA6BC] block">Cost</span>
                      <span className="text-sm font-mono font-bold text-[#E9F1F7]">${r.total.toFixed(2)}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] text-[#8FA6BC] block">Emissions</span>
                      <span className="text-sm font-mono font-bold text-[#FF9F1C]">{r.totalCarbonFootprint} kg</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2">
                    <button
                      onClick={() => setActiveReceipt(r)}
                      className="flex-1 py-1.5 rounded-lg bg-[#0D1826] hover:bg-[#122238] border border-[#8FA6BC]/20 text-xs text-[#E9F1F7] flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#4CD9E0]" />
                      Details
                    </button>
                    <button
                      onClick={() => handleDelete(id)}
                      disabled={deletingId === id}
                      className="p-1.5 rounded-lg bg-[#0D1826] hover:bg-red-500/10 border border-[#8FA6BC]/20 text-[#8FA6BC] hover:text-red-400 transition-colors"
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
            <div className="flex items-center justify-between p-4 rounded-xl bg-[#0F1D2E] border border-[#8FA6BC]/15 text-xs">
              <span className="text-[#8FA6BC]">
                Showing page {pagination.page} of {pagination.pages} ({pagination.total} total)
              </span>
              <div className="flex gap-2">
                <button
                  disabled={pagination.page <= 1}
                  onClick={() => fetchReceipts(pagination.page - 1, selectedCategory)}
                  className="px-3 py-1.5 rounded-lg bg-[#0D1826] hover:bg-[#122238] disabled:opacity-40 text-[#E9F1F7] border border-[#8FA6BC]/15"
                >
                  Previous
                </button>
                <button
                  disabled={pagination.page >= pagination.pages}
                  onClick={() => fetchReceipts(pagination.page + 1, selectedCategory)}
                  className="px-3 py-1.5 rounded-lg bg-[#0D1826] hover:bg-[#122238] disabled:opacity-40 text-[#E9F1F7] border border-[#8FA6BC]/15"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Receipt Detail Modal */}
      {activeReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-[#0F1D2E] border border-[#8FA6BC]/20 rounded-2xl max-w-lg w-full p-6 relative shadow-2xl space-y-4">
            <button
              onClick={() => setActiveReceipt(null)}
              className="absolute top-4 right-4 text-[#8FA6BC] hover:text-[#E9F1F7] p-1 rounded-lg hover:bg-[#122238]"
            >
              <X className="w-5 h-5" />
            </button>

            <div>
              <span className="text-xs font-mono uppercase text-[#4CD9E0]">{activeReceipt.category}</span>
              <h3 className="text-xl font-bold font-[#Space_Grotesk] text-[#E9F1F7]">{activeReceipt.merchant}</h3>
              <p className="text-xs text-[#8FA6BC]">{new Date(activeReceipt.date).toLocaleDateString()}</p>
            </div>

            <div className="p-3 rounded-xl bg-[#0D1826] border border-[#8FA6BC]/10 flex justify-between items-center text-xs">
              <div>
                <span className="text-[#8FA6BC] block">Total Spent</span>
                <span className="font-mono font-bold text-[#E9F1F7] text-base">${activeReceipt.total.toFixed(2)}</span>
              </div>
              <div className="text-right">
                <span className="text-[#8FA6BC] block">Total Carbon</span>
                <span className="font-mono font-bold text-[#FF9F1C] text-base">{activeReceipt.totalCarbonFootprint} kg CO₂e</span>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-[#8FA6BC] uppercase mb-2">Items & Carbon Breakdown</h4>
              <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
                {activeReceipt.items.map((item, i) => (
                  <div key={i} className="p-2.5 rounded-lg bg-[#0D1826] text-xs flex justify-between items-center">
                    <div>
                      <div className="font-medium text-[#E9F1F7]">{item.name}</div>
                      <div className="text-[10px] text-[#8FA6BC] capitalize">
                        {item.category} • qty: {item.quantity} {item.unit || ''} • ${item.price.toFixed(2)}
                      </div>
                    </div>
                    <div className="font-mono text-[#FF9F1C] font-semibold">{item.carbonFootprint} kg</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
