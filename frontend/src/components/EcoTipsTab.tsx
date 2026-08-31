import React, { useEffect, useState } from 'react';
import { ecoTipsApi, ApiError } from '../services/api';
import { EcoTip } from '../types';
import { Sparkles, Tag, Compass, Loader2, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const EcoTipsTab: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [dailyTip, setDailyTip] = useState<EcoTip | null>(null);
  const [tips, setTips] = useState<EcoTip[]>([]);
  const [personalizedTips, setPersonalizedTips] = useState<EcoTip[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[350px] gap-3">
        <Loader2 className="w-8 h-8 text-[#4CD9E0] animate-spin" />
        <p className="text-sm text-[#8FA6BC]">Fetching environmental eco-tips...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-center gap-2">
        <AlertCircle className="w-4 h-4 shrink-0" />
        <span>{error}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="p-6 rounded-2xl bg-[#0F1D2E] border border-[#8FA6BC]/20">
        <span className="text-xs font-mono uppercase text-[#4CD9E0] tracking-wider">
          Daily Actionable Advice & Sustainable Practices
        </span>
        <h1 className="text-2xl font-bold font-[#Space_Grotesk] text-[#E9F1F7] mt-1">
          Eco-Tips & Sustainability Guide
        </h1>
        <p className="text-xs text-[#8FA6BC] mt-0.5">
          Curated carbon reduction strategies, eco-friendly lifestyle tips, and shopping guidelines.
        </p>
      </div>

      {/* Featured Daily Tip */}
      {dailyTip && (
        <div className="p-6 rounded-2xl bg-gradient-to-r from-[#0F1D2E] to-[#122238] border border-[#4CD9E0]/30 space-y-3 relative overflow-hidden">
          <div className="flex items-center gap-2 text-xs font-mono text-[#4CD9E0] uppercase font-bold">
            <Sparkles className="w-4 h-4" />
            <span>Featured Daily Eco-Tip</span>
          </div>
          <h2 className="text-xl font-bold font-[#Space_Grotesk] text-[#E9F1F7]">{dailyTip.title}</h2>
          <p className="text-sm text-[#8FA6BC] leading-relaxed">{dailyTip.description}</p>
          <div className="flex items-center gap-2 pt-2">
            <span className="text-[10px] font-mono uppercase bg-[#4CD9E0]/15 text-[#4CD9E0] px-2.5 py-0.5 rounded border border-[#4CD9E0]/30 capitalize">
              {dailyTip.category}
            </span>
            <span className="text-[10px] font-mono uppercase bg-[#FF9F1C]/15 text-[#FF9F1C] px-2.5 py-0.5 rounded border border-[#FF9F1C]/30">
              {dailyTip.type || 'carbon-reduction'}
            </span>
          </div>
        </div>
      )}

      {/* Personalized Section if authenticated */}
      {isAuthenticated && personalizedTips.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Compass className="w-4 h-4 text-[#FF9F1C]" />
            <h3 className="text-sm font-semibold font-[#Space_Grotesk] text-[#E9F1F7]">
              Personalized Eco-Tips (Based on Your Receipt History)
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {personalizedTips.map((tip) => (
              <div key={tip.id} className="p-4 rounded-xl bg-[#0F1D2E] border border-[#8FA6BC]/20 space-y-2">
                <span className="text-[10px] font-mono uppercase text-[#4CD9E0] capitalize">{tip.category}</span>
                <h4 className="text-sm font-semibold text-[#E9F1F7]">{tip.title}</h4>
                <p className="text-xs text-[#8FA6BC] line-clamp-3">{tip.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Category Filter & All Tips */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold font-[#Space_Grotesk] text-[#E9F1F7]">All Environmental Tips</h3>
          {categories.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                onClick={() => setSelectedCategory('')}
                className={`px-3 py-1 rounded-lg text-xs font-mono transition-all ${
                  selectedCategory === ''
                    ? 'bg-[#4CD9E0] text-[#0A121C] font-bold'
                    : 'bg-[#0F1D2E] text-[#8FA6BC] border border-[#8FA6BC]/15'
                }`}
              >
                All
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1 rounded-lg text-xs font-mono capitalize transition-all ${
                    selectedCategory === cat
                      ? 'bg-[#4CD9E0] text-[#0A121C] font-bold'
                      : 'bg-[#0F1D2E] text-[#8FA6BC] border border-[#8FA6BC]/15'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tips.map((tip) => (
            <div key={tip.id} className="p-5 rounded-2xl bg-[#0F1D2E] border border-[#8FA6BC]/15 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="font-mono text-[#4CD9E0] uppercase flex items-center gap-1">
                  <Tag className="w-3 h-3" />
                  {tip.category}
                </span>
                <span className="text-[10px] text-[#8FA6BC] uppercase font-mono">{tip.impactLevel || 'medium'} impact</span>
              </div>
              <h4 className="text-base font-semibold text-[#E9F1F7]">{tip.title}</h4>
              <p className="text-xs text-[#8FA6BC] leading-relaxed">{tip.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
