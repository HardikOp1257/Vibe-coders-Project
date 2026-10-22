import React, { useEffect, useState, useMemo } from 'react';
import { ecoTipsApi, preferencesApi, ApiError } from '../services/api';
import { EcoTip } from '../types';
import { useAuth } from '../context/AuthContext';
import {
  Sparkles,
  Tag,
  Compass,
  Loader2,
  AlertCircle,
  Bookmark,
  BookmarkCheck,
  Leaf,
  Share2,
  ThumbsUp,
  Search,
  X,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';

export const EcoTipsTab: React.FC = () => {
  const { user, isAuthenticated } = useAuth();
  const userId = user?.id;
  const [dailyTip, setDailyTip] = useState<EcoTip | null>(null);
  const [tips, setTips] = useState<EcoTip[]>([]);
  const [personalizedTips, setPersonalizedTips] = useState<EcoTip[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [bookmarkedTips, setBookmarkedTips] = useState<Record<string, boolean>>({});
  const [likedTips, setLikedTips] = useState<Record<string, boolean>>({});
  const [completedTips, setCompletedTips] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Local fallback (per-user) so the UI still remembers choices even if the
  // preferences endpoint is momentarily unreachable.
  useEffect(() => {
    if (userId) {
      try {
        const savedBookmarks = localStorage.getItem(`carbontrack_bookmarks_${userId}`);
        if (savedBookmarks) setBookmarkedTips(JSON.parse(savedBookmarks));
        const savedLikes = localStorage.getItem(`carbontrack_likes_${userId}`);
        if (savedLikes) setLikedTips(JSON.parse(savedLikes));
        const savedCompleted = localStorage.getItem(`carbontrack_completed_${userId}`);
        if (savedCompleted) setCompletedTips(JSON.parse(savedCompleted));
      } catch {}
    }
  }, [userId]);

  // Restore persisted account-scoped interactions.
  useEffect(() => {
    if (!isAuthenticated || !userId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await preferencesApi.get();
        if (cancelled || !res.data?.ecoTipActions) return;
        const b: Record<string, boolean> = {};
        const l: Record<string, boolean> = {};
        const c: Record<string, boolean> = {};
        for (const a of res.data.ecoTipActions) {
          b[a.id] = a.bookmark;
          l[a.id] = a.like;
          c[a.id] = a.completed;
        }
        setBookmarkedTips((prev) => ({ ...b, ...prev }));
        setLikedTips((prev) => ({ ...l, ...prev }));
        setCompletedTips((prev) => ({ ...c, ...prev }));
      } catch {
        // fall back to local state
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, isAuthenticated]);

  useEffect(() => {
    const fetchTipsData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [dailyRes, tipsRes, catRes] = await Promise.all([
          ecoTipsApi.getDaily(),
          ecoTipsApi.getAll(selectedCategory || undefined),
          ecoTipsApi.getCategories(),
        ]);

        if (dailyRes.data?.tip) setDailyTip(dailyRes.data.tip);
        if (tipsRes.data?.tips) setTips(tipsRes.data.tips);
        if (catRes.data?.categories) setCategories(catRes.data.categories);

        if (isAuthenticated) {
          const pRes = await ecoTipsApi.getPersonalized().catch(() => null);
          if (pRes?.data?.tips) setPersonalizedTips(pRes.data.tips);
        }
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to load eco-tips');
      } finally {
        setLoading(false);
      }
    };

    fetchTipsData();
  }, [selectedCategory, isAuthenticated]);

  const persistEcoTip = async (id: string, flags: { bookmark?: boolean; like?: boolean; completed?: boolean }) => {
    if (!isAuthenticated || !userId) return;
    setSyncError(null);
    try {
      const res = await preferencesApi.setEcoTip(id, flags);
      if (res.data?.ecoTipActions) {
        const b: Record<string, boolean> = {};
        const l: Record<string, boolean> = {};
        const c: Record<string, boolean> = {};
        for (const a of res.data.ecoTipActions) {
          b[a.id] = a.bookmark;
          l[a.id] = a.like;
          c[a.id] = a.completed;
        }
        setBookmarkedTips((prev) => ({ ...b, ...prev }));
        setLikedTips((prev) => ({ ...l, ...prev }));
        setCompletedTips((prev) => ({ ...c, ...prev }));
      }
    } catch (err) {
      setSyncError(err instanceof ApiError ? err.message : 'Failed to save this action to your account');
    }
  };

  const toggleBookmark = (id: string) => {
    const nextVal = !bookmarkedTips[id];
    setBookmarkedTips((prev) => {
      const next = { ...prev, [id]: nextVal };
      if (userId) {
        try {
          localStorage.setItem(`carbontrack_bookmarks_${userId}`, JSON.stringify(next));
        } catch {}
      }
      return next;
    });
    persistEcoTip(id, { bookmark: nextVal });
  };

  const toggleLike = (id: string) => {
    const nextVal = !likedTips[id];
    setLikedTips((prev) => {
      const next = { ...prev, [id]: nextVal };
      if (userId) {
        try {
          localStorage.setItem(`carbontrack_likes_${userId}`, JSON.stringify(next));
        } catch {}
      }
      return next;
    });
    persistEcoTip(id, { like: nextVal });
  };

  const toggleCompleted = (id: string) => {
    const nextVal = !completedTips[id];
    setCompletedTips((prev) => {
      const next = { ...prev, [id]: nextVal };
      if (userId) {
        try {
          localStorage.setItem(`carbontrack_completed_${userId}`, JSON.stringify(next));
        } catch {}
      }
      return next;
    });
    persistEcoTip(id, { completed: nextVal });
  };

  const filteredTips = useMemo(() => {
    let result = tips;
    if (selectedCategory) {
      result = result.filter((tip) => tip.category.toLowerCase() === selectedCategory.toLowerCase());
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (tip) =>
          tip.title.toLowerCase().includes(q) ||
          tip.description.toLowerCase().includes(q) ||
          tip.category.toLowerCase().includes(q)
      );
    }
    return result;
  }, [tips, selectedCategory, searchQuery]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[360px] gap-3">
        <Loader2 className="w-8 h-8 text-[#4CD9E0] animate-spin" />
        <p className="text-xs text-[#8FA6BC]">Loading vetted sustainability advice & eco-tips...</p>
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

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#091120]/85 border border-white/[0.08] backdrop-blur-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-5 shadow-glass">
        <div>
          <span className="text-[11px] font-mono uppercase bg-emerald-500/10 text-emerald-400 px-3 py-1 rounded-full border border-emerald-500/25 font-semibold tracking-wider flex items-center gap-1.5 w-fit">
            <Leaf className="w-3.5 h-3.5" />
            Curated Sustainability Guide
          </span>
          <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-white mt-2.5 tracking-tight">
            Eco-Tips & Best Practices
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Practical lifestyle and grocery shopping strategies to lower your personal carbon emissions.
          </p>
          <p className="text-[11px] text-slate-400 mt-1 font-mono">
            Bookmarks, "Helpful" votes and completions are saved to your account.
          </p>
        </div>
      </div>

      {syncError && (
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{syncError} — your action stays on this device until the server is reachable.</span>
        </div>
      )}

      {/* Featured Daily Tip */}
      {dailyTip && (
        <div className="p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-[#081324] via-[#0C1B33] to-[#102444] border border-cyan-500/35 space-y-4 relative overflow-hidden shadow-glow-cyan">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-300 uppercase font-bold tracking-wider">
              <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
              <span>Featured Daily Eco-Tip</span>
            </div>
            <button
              onClick={() => toggleBookmark(dailyTip.id)}
              className="p-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-slate-300 hover:text-cyan-300 transition-colors border border-white/[0.08]"
              title="Bookmark tip"
            >
              {bookmarkedTips[dailyTip.id] ? (
                <BookmarkCheck className="w-4 h-4 text-emerald-400" />
              ) : (
                <Bookmark className="w-4 h-4" />
              )}
            </button>
          </div>

          <h2 className="text-xl sm:text-2xl font-heading font-extrabold text-white tracking-tight">
            {dailyTip.title}
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-3xl">
            {dailyTip.description}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <span className="text-[10px] font-mono uppercase bg-cyan-500/15 text-cyan-300 px-3 py-1 rounded-full border border-cyan-500/30 capitalize font-bold">
              Category: {dailyTip.category}
            </span>
            <span className="text-[10px] font-mono uppercase bg-amber-500/15 text-amber-300 px-3 py-1 rounded-full border border-amber-500/30 font-bold">
              Type: {dailyTip.type || 'carbon-reduction'}
            </span>
          </div>
        </div>
      )}

      {/* Personalized Section if authenticated */}
      {isAuthenticated && personalizedTips.length > 0 && (        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-amber-400" />
            <h3 className="font-heading font-extrabold text-base text-white tracking-tight">
              Tailored Eco-Tips for Your Shopping Patterns
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {personalizedTips.map((tip) => (
              <div
                key={tip.id}
                className="p-6 rounded-2xl bg-[#091120]/85 border border-white/[0.08] hover:border-cyan-500/40 transition-all space-y-3 shadow-glass"
              >
                <span className="text-[10px] font-mono uppercase bg-cyan-500/10 text-cyan-300 px-2.5 py-0.5 rounded-full border border-cyan-500/25 capitalize font-bold">
                  {tip.category}
                </span>
                <h4 className="font-heading font-extrabold text-sm text-white">{tip.title}</h4>
                <p className="text-xs text-slate-300 leading-relaxed line-clamp-3">{tip.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Category Filter & All Tips */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <h3 className="font-heading font-extrabold text-base text-white tracking-tight">
            All Sustainable Practices ({filteredTips.length})
          </h3>
          <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1">
            {/* Search Bar */}
            <div className="relative shrink-0">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search tips..."
                className="w-36 sm:w-44 pl-8 pr-7 py-1.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition-colors"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 text-slate-400 hover:text-white transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {categories.length > 0 && (
              <div className="flex items-center gap-1.5 text-xs">
                <button
                  onClick={() => setSelectedCategory('')}
                  className={`px-4 py-1.5 rounded-xl font-semibold transition-all whitespace-nowrap text-xs ${
                    selectedCategory === ''
                      ? 'bg-gradient-to-r from-cyan-400 to-emerald-400 text-[#060A12] shadow-sm'
                      : 'bg-[#091120]/80 hover:bg-[#101C33] text-slate-400 hover:text-white border border-white/[0.08]'
                  }`}
                >
                  All
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-1.5 rounded-xl font-semibold capitalize transition-all whitespace-nowrap text-xs ${
                      selectedCategory === cat
                        ? 'bg-gradient-to-r from-cyan-400 to-emerald-400 text-[#060A12] shadow-sm'
                        : 'bg-[#091120]/80 hover:bg-[#101C33] text-slate-400 hover:text-white border border-white/[0.08]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredTips.map((tip) => {
            const isBookmarked = !!bookmarkedTips[tip.id];
            const isLiked = !!likedTips[tip.id];
            const isCompleted = !!completedTips[tip.id];
            return (
              <div
                key={tip.id}
                className={`p-6 sm:p-7 rounded-3xl border transition-all duration-200 hover:-translate-y-1 space-y-4 shadow-glass flex flex-col justify-between ${
                  isCompleted
                    ? 'bg-[#06141D]/90 border-emerald-500/50 shadow-glow-emerald'
                    : 'bg-[#091120]/85 border-white/[0.08] hover:border-cyan-500/40'
                }`}
              >
                {isCompleted && (
                  <span className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase bg-emerald-500/20 text-emerald-300 px-2.5 py-1 rounded-full border border-emerald-500/40 w-fit">
                    <CheckCircle2 className="w-3 h-3" /> Completed
                  </span>
                )}
                <div className="space-y-3">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-mono text-cyan-300 uppercase flex items-center gap-1.5 text-[11px] font-bold">
                      <Tag className="w-3.5 h-3.5 text-cyan-400" />
                      {tip.category}
                    </span>
                    <span className="text-[10px] text-slate-400 uppercase font-mono px-2.5 py-0.5 rounded-full bg-[#060D1A] border border-white/[0.08]">
                      {tip.impactLevel || 'medium'} impact
                    </span>
                  </div>
                  <h4 className="font-heading font-extrabold text-base text-white">{tip.title}</h4>
                  <p className="text-xs text-slate-300 leading-relaxed">{tip.description}</p>
                </div>

                <div className="flex items-center justify-between pt-3.5 border-t border-white/[0.06] text-xs">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleLike(tip.id)}
                      className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl border transition-colors ${
                        isLiked
                          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                          : 'bg-white/[0.03] text-slate-400 hover:text-white border-white/[0.08]'
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span>{isLiked ? 'Helpful (+1)' : 'Helpful'}</span>
                    </button>

                    <button
                      onClick={() => toggleCompleted(tip.id)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-colors ${
                        isCompleted
                          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                          : 'bg-white/[0.03] text-slate-400 hover:text-white border-white/[0.08]'
                      }`}
                    >
                      {isCompleted ? <RotateCcw className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                      <span>{isCompleted ? 'Done' : 'Done?'}</span>
                    </button>
                  </div>

                  <button
                    onClick={() => toggleBookmark(tip.id)}
                    className={`p-2 rounded-xl border transition-colors ${
                      isBookmarked
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                        : 'bg-white/[0.03] text-slate-400 hover:text-white border-white/[0.08]'
                    }`}
                  >
                    {isBookmarked ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

