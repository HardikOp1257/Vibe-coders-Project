import React, { useEffect, useState, useMemo } from 'react';
import { recommendationsApi, preferencesApi, ApiError, SwapStatus, SwapPreference } from '../services/api';
import { Recommendation } from '../types';
import { useAuth } from '../context/AuthContext';
import { formatCO2e } from '../utils/format';
import {
  Lightbulb,
  ArrowRight,
  Loader2,
  AlertCircle,
  Sparkles,
  TrendingDown,
  CheckCircle2,
  Tag,
  ShoppingBag,
  X,
  ClipboardCheck,
} from 'lucide-react';

export const RecommendationsTab: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const userId = user?.id;
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [swapStates, setSwapStates] = useState<Record<string, SwapStatus>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    if (userId) {
      // Backwards-compatible fallback: import any prior local-only selections.
      let local: Record<string, boolean> = {};
      try {
        const saved = localStorage.getItem(`carbontrack_tried_swaps_${userId}`);
        if (saved) local = JSON.parse(saved);
      } catch {}
      if (Object.keys(local).length > 0) {
        const statuses: Record<string, SwapStatus> = {};
        for (const [id, tried] of Object.entries(local)) {
          statuses[id] = tried ? 'planned' : statuses[id];
        }
        setSwapStates(statuses);
        try { localStorage.removeItem(`carbontrack_tried_swaps_${userId}`); } catch {}
      }
    }
  }, [userId]);

  useEffect(() => {
    const fetchRecs = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await recommendationsApi.getRecommendations();
        if (res.data?.recommendations) {
          setRecommendations(res.data.recommendations);
        }
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load recommendations');
      } finally {
        setLoading(false);
      }
    };
    fetchRecs();
  }, []);

  // Restore persisted swap selections for the current account.
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await preferencesApi.get();
        if (!cancelled && res.data?.swaps) {
          const statuses: Record<string, SwapStatus> = {};
          for (const s of res.data.swaps) {
            if (s.status !== 'removed') statuses[s.id] = s.status;
          }
          setSwapStates((prev) => ({ ...statuses, ...prev }));
        }
      } catch {
        // Prefer local fallback state if the backend is momentarily unavailable.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const totalPotentialSavings = useMemo(() => {
    const sum = recommendations.reduce((s, r) => s + (r.potentialSavingsKgPerUnit || 0), 0);
    return formatCO2e(sum);
  }, [recommendations]);

  const filteredRecs = useMemo(() => {
    if (!selectedCategory) return recommendations;
    return recommendations.filter((r) => r.category.toLowerCase() === selectedCategory.toLowerCase());
  }, [recommendations, selectedCategory]);

  const plannedCount = Object.values(swapStates).filter((s) => s === 'planned').length;
  const savedCount = Object.values(swapStates).filter((s) => s === 'saved').length;
  const completedCount = Object.values(swapStates).filter((s) => s === 'completed').length;

  const plannedSavings = useMemo(() => {
    let sum = 0;
    for (const [id, status] of Object.entries(swapStates)) {
      if (status === 'planned' || status === 'saved' || status === 'completed') {
        const rec = recommendations.find((r) => r.id === id);
        if (rec?.potentialSavingsKgPerUnit != null) sum += rec.potentialSavingsKgPerUnit;
      }
    }
    return formatCO2e(sum);
  }, [swapStates, recommendations]);

  const updateSwap = async (id: string, status: SwapStatus) => {
    setSwapStates((prev) => ({ ...prev, [id]: status }));
    setSyncError(null);
    if (!isAuthenticated || !userId) return;
    const rec = recommendations.find((r) => r.id === id);
    const projectedSavingsKg =
      rec && rec.potentialSavingsKgPerUnit != null ? rec.potentialSavingsKgPerUnit : null;
    try {
      const res = await preferencesApi.setSwap(id, status, projectedSavingsKg);
      if (res.data?.swaps) {
        const statuses: Record<string, SwapStatus> = {};
        for (const s of res.data.swaps) {
          if (s.status !== 'removed') statuses[s.id] = s.status;
        }
        setSwapStates((prev) => ({ ...statuses, ...prev }));
      }
    } catch (err) {
      setSyncError(err instanceof ApiError ? err.message : 'Failed to save your swap selection');
    }
  };

  const removeSwap = async (id: string) => {
    setSwapStates((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
    setSyncError(null);
    if (!isAuthenticated || !userId) return;
    try {
      await preferencesApi.setSwap(id, 'removed');
    } catch (err) {
      setSyncError(err instanceof ApiError ? err.message : 'Failed to remove your swap selection');
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[360px] gap-3">
        <Loader2 className="w-8 h-8 text-[#4CD9E0] animate-spin" />
        <p className="text-xs text-[#8FA6BC]">Analyzing purchase patterns to compute sustainable swaps...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 rounded-3xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs sm:text-sm flex items-center gap-3 animate-fade-in max-w-xl mx-auto my-10">
        <AlertCircle className="w-5 h-5 shrink-0" />
        <span>{error}</span>
      </div>
    );
  }

  const categories = Array.from(new Set(recommendations.map((r) => r.category)));
  const hasPersonalData = recommendations.some((r) => r.basedOnData === true);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#091120]/85 border border-white/[0.08] backdrop-blur-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-glass">
        <div>
          <span className="text-[11px] font-mono uppercase bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-full border border-emerald-500/25 font-semibold tracking-wider flex items-center gap-1.5 w-fit">
            <TrendingDown className="w-3.5 h-3.5" />
            Deterministic Carbon Swaps
          </span>
          <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-white mt-2.5 tracking-tight">
            Sustainable Shopping Swaps
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            {hasPersonalData
              ? 'Low-carbon dietary and grocery alternatives based on your recorded purchases.'
              : 'General low-carbon shopping swaps. Upload receipts to unlock recommendations based on your own purchases.'}
          </p>
          <p className="text-[11px] text-slate-400 mt-1 font-mono">
            Your planned, saved and completed swaps are stored on your account and restored after refresh.
          </p>
        </div>

        {/* Potential Savings Badge */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#060D1A]/90 border border-emerald-500/30 text-center shrink-0 w-full md:w-auto shadow-glow-emerald">
          <span className="text-[10px] uppercase font-mono text-slate-400 block tracking-wider">Total Savings Potential</span>
          <div className="text-2xl font-black font-mono text-emerald-400 mt-0.5">
            -{totalPotentialSavings} <span className="text-xs font-sans text-slate-300 font-semibold">kg CO₂e/unit</span>
          </div>
          <p className="text-[10px] text-slate-400 font-mono mt-1">Across identified food categories</p>
        </div>
      </div>

      {/* Persisted selection summary */}
      {(plannedCount > 0 || savedCount > 0 || completedCount > 0) && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-[#091120]/85 border border-white/[0.08] flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-300 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <div>
              <p className="text-lg font-black font-mono text-white leading-none">{plannedCount + savedCount}</p>
              <p className="text-[10px] uppercase font-mono text-slate-400 mt-1">Planned Swaps</p>
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-[#091120]/85 border border-white/[0.08] flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <div>
              <p className="text-lg font-black font-mono text-white leading-none">{completedCount}</p>
              <p className="text-[10px] uppercase font-mono text-slate-400 mt-1">Completed Swaps</p>
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-[#091120]/85 border border-emerald-500/25 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-cyan-500/15 text-cyan-300 flex items-center justify-center">
              <TrendingDown className="w-4 h-4" />
            </div>
            <div>
              <p className="text-lg font-black font-mono text-emerald-400 leading-none">-{plannedSavings} kg</p>
              <p className="text-[10px] uppercase font-mono text-slate-400 mt-1">Projected Savings</p>
            </div>
          </div>
        </div>
      )}

      {syncError && (
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{syncError} — your choice stays on this device until the server is reachable.</span>
        </div>
      )}

      {/* Category Pills Filter */}
      {categories.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
          <button
            onClick={() => setSelectedCategory('')}
            className={`px-4 py-2 rounded-xl font-semibold transition-all whitespace-nowrap text-xs ${
              selectedCategory === ''
                ? 'bg-gradient-to-r from-cyan-400 to-emerald-400 text-[#060A12] shadow-md shadow-cyan-500/20'
                : 'bg-[#091120]/80 hover:bg-[#101C33] text-slate-400 hover:text-white border border-white/[0.08]'
            }`}
          >
            All Categories ({recommendations.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-xl font-semibold capitalize transition-all whitespace-nowrap text-xs ${
                selectedCategory === cat
                  ? 'bg-gradient-to-r from-cyan-400 to-emerald-400 text-[#060A12] shadow-md shadow-cyan-500/20'
                  : 'bg-[#091120]/80 hover:bg-[#101C33] text-slate-400 hover:text-white border border-white/[0.08]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}

      {/* Recommendations Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {filteredRecs.map((rec) => {
          const status = swapStates[rec.id];
          const isPlanned = status === 'planned' || status === 'saved';
          const isCompleted = status === 'completed';
          return (
            <div
              key={rec.id}
              className={`p-6 sm:p-7 rounded-3xl bg-[#091120]/85 border transition-all duration-200 hover:-translate-y-1 space-y-4 flex flex-col justify-between shadow-glass ${
                isCompleted
                  ? 'border-emerald-500/60 bg-[#06141D]/90 shadow-glow-emerald'
                  : isPlanned
                  ? 'border-amber-500/50 bg-[#0A1621]/90 shadow-glow-amber'
                  : 'border-white/[0.08] hover:border-cyan-500/40'
              }`}
            >
              <div className="space-y-3">
                <div className="flex justify-between items-start gap-2">
                  <span className="text-[10px] font-mono uppercase bg-cyan-500/10 text-cyan-300 px-2.5 py-0.5 rounded-full border border-cyan-500/25 capitalize font-bold">
                    {rec.category}
                  </span>
                  <span
                    className={`text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full font-bold border ${
                      rec.impactLevel === 'high'
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 shadow-glow-emerald'
                        : rec.impactLevel === 'medium'
                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        : 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                    }`}
                  >
                    {rec.impactLevel} reduction
                  </span>
                </div>

                {isCompleted && (
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase bg-emerald-500/20 text-emerald-300 px-2.5 py-1 rounded-full border border-emerald-500/40">
                    <CheckCircle2 className="w-3 h-3" /> Completed
                  </span>
                )}
                {isPlanned && !isCompleted && (
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase bg-amber-500/15 text-amber-300 px-2.5 py-1 rounded-full border border-amber-500/30">
                    <ShoppingBag className="w-3 h-3" /> Planned
                  </span>
                )}

                <h3 className="text-lg font-heading font-extrabold text-white flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 text-amber-400 shrink-0" />
                  {rec.title}
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">{rec.description}</p>
              </div>

              {/* Before vs After Product Comparison Box */}
              {rec.currentProduct && rec.alternativeProduct && (
                <div className="p-4 sm:p-5 rounded-2xl bg-[#060D1A]/90 border border-white/[0.06] space-y-3">
                  <div className="grid grid-cols-11 items-center text-xs">
                    <div className="col-span-5 text-center p-2.5 rounded-xl bg-rose-500/[0.06] border border-rose-500/20">
                      <span className="text-[10px] text-slate-400 block uppercase font-mono">Current Item</span>
                      <span className="font-semibold text-slate-200 text-xs block capitalize truncate mt-0.5">
                        {rec.currentProduct}
                      </span>
                      <span className="font-mono text-rose-400 font-extrabold text-sm block mt-1">
                        {formatCO2e(rec.currentFactor ?? null)} kg CO₂e
                      </span>
                    </div>

                    <div className="col-span-1 flex justify-center text-cyan-400">
                      <ArrowRight className="w-4 h-4" />
                    </div>

                    <div className="col-span-5 text-center p-2.5 rounded-xl bg-emerald-500/[0.06] border border-emerald-500/25">
                      <span className="text-[10px] text-slate-400 block uppercase font-mono">Greener Swap</span>
                      <span className="font-semibold text-emerald-400 text-xs block capitalize truncate mt-0.5">
                        {rec.alternativeProduct}
                      </span>
                      <span className="font-mono text-emerald-400 font-extrabold text-sm block mt-1">
                        {formatCO2e(rec.alternativeFactor ?? null)} kg CO₂e
                      </span>
                    </div>
                  </div>

                  {rec.potentialSavingsKgPerUnit != null ? (
                    <div className="pt-2.5 border-t border-white/[0.06] flex items-center justify-between text-xs">
                      <span className="text-[11px] text-slate-400 flex items-center gap-1 font-mono">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                        <span>Carbon Savings:</span>
                      </span>
                      <span className="font-mono text-emerald-400 font-bold">
                        -{formatCO2e(rec.potentialSavingsKgPerUnit)} kg / unit
                      </span>
                    </div>
                  ) : (
                    <div className="pt-2.5 border-t border-white/[0.06] flex items-center justify-between text-xs">
                      <span className="text-[11px] text-slate-400 flex items-center gap-1 font-mono">
                        <AlertCircle className="w-3.5 h-3.5 text-slate-500" />
                        <span>Carbon Savings:</span>
                      </span>
                      <span className="font-mono text-slate-500 font-semibold">Unavailable</span>
                    </div>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                {isCompleted ? (
                  <button
                    onClick={() => updateSwap(rec.id, 'saved')}
                    className="flex-1 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-2 active:scale-95 bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 border border-white/[0.08]"
                  >
                    <ClipboardCheck className="w-4 h-4" />
                    <span>Back to Planned</span>
                  </button>
                ) : (
                  <button
                    onClick={() => updateSwap(rec.id, isPlanned ? 'saved' : 'planned')}
                    className={`flex-1 py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-2 active:scale-95 ${
                      isPlanned
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 shadow-sm'
                        : 'bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-white border border-white/[0.08]'
                    }`}
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>{isPlanned ? 'Saved / Planned' : 'Plan This Swap'}</span>
                  </button>
                )}
                {!isCompleted && (
                  <button
                    onClick={() => updateSwap(rec.id, 'completed')}
                    disabled={!isPlanned}
                    title="Mark this swap as completed"
                    className={`py-2.5 px-3 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed ${
                      isPlanned
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-white/[0.04] text-slate-400 border border-white/[0.08]'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span className="hidden sm:inline">Complete</span>
                  </button>
                )}
                <button
                  onClick={() => removeSwap(rec.id)}
                  title="Remove this swap"
                  className="p-2.5 rounded-xl bg-white/[0.04] hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 border border-white/[0.08] hover:border-rose-500/30 transition-all active:scale-95"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
