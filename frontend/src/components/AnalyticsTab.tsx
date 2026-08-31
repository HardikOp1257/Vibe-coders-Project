import React, { useEffect, useState } from 'react';
import { dashboardApi, ApiError } from '../services/api';
import { EnvironmentalImpact, DashboardCategory } from '../types';
import { TreeDeciduous, Car, Smartphone, Award, Loader2, AlertCircle, PieChart, ShieldCheck } from 'lucide-react';

export const AnalyticsTab: React.FC = () => {
  const [impact, setImpact] = useState<EnvironmentalImpact | null>(null);
  const [categories, setCategories] = useState<DashboardCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      setLoading(true);
      setError(null);
      try {
        const [impactRes, catRes] = await Promise.all([
          dashboardApi.getImpact(),
          dashboardApi.getCategories(),
        ]);
        if (impactRes.data) setImpact(impactRes.data);
        // Backend returns { data: { categories: [] } }
        const catData = catRes.data as unknown as { categories?: DashboardCategory[] } | DashboardCategory[];
        if (Array.isArray(catData)) setCategories(catData);
        else if (catData && 'categories' in catData && Array.isArray(catData.categories)) setCategories(catData.categories);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Failed to fetch analytics');
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[350px] gap-3">
        <Loader2 className="w-8 h-8 text-[#4CD9E0] animate-spin" />
        <p className="text-sm text-[#8FA6BC]">Loading environmental impact analytics...</p>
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

  const score = impact?.carbonScore;
  const totalCatCarbon = categories.reduce((sum, c) => sum + c.carbonFootprint, 0);

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="p-6 rounded-2xl bg-[#0F1D2E] border border-[#8FA6BC]/20">
        <span className="text-xs font-mono uppercase text-[#4CD9E0] tracking-wider">
          Environmental Science & Impact Metrics
        </span>
        <h1 className="text-2xl font-bold font-[#Space_Grotesk] text-[#E9F1F7] mt-1">
          Environmental Impact Summary
        </h1>
        <p className="text-xs text-[#8FA6BC] mt-0.5">
          Detailed metrics converting your receipt carbon output into real-world environmental equivalents.
        </p>
      </div>

      {/* Carbon Score Breakdown */}
      {score && (
        <div className="p-6 rounded-2xl bg-[#0F1D2E] border border-[#8FA6BC]/20 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-[#4CD9E0]" />
              <h3 className="font-semibold text-[#E9F1F7] text-sm">Carbon Rating</h3>
            </div>
            <div className="text-3xl font-bold font-mono text-[#4CD9E0] mt-2">
              {score.score} <span className="text-sm text-[#8FA6BC]">/ 100</span>
            </div>
            <span className="inline-block px-2.5 py-0.5 rounded text-xs font-mono uppercase bg-[#4CD9E0]/15 text-[#4CD9E0] border border-[#4CD9E0]/30 mt-1">
              Level: {score.level.replace('_', ' ')}
            </span>
          </div>

          <div className="md:col-span-2 p-4 rounded-xl bg-[#0D1826] border border-[#8FA6BC]/10 space-y-2">
            <div className="flex items-center gap-2 text-xs text-[#E9F1F7] font-semibold">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Explanation & Rating Criteria</span>
            </div>
            <p className="text-xs text-[#8FA6BC] leading-relaxed">{score.explanation}</p>
          </div>
        </div>
      )}

      {/* Environmental Conversions */}
      {impact?.equivalencies && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-[#0F1D2E] border border-[#8FA6BC]/20 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <TreeDeciduous className="w-5 h-5" />
            </div>
            <div>
              <div className="text-2xl font-bold font-mono text-[#E9F1F7]">{impact.equivalencies.treeYearsToAbsorb}</div>
              <div className="text-xs font-semibold text-[#E9F1F7] mt-0.5">Tree-Years Required</div>
              <p className="text-[11px] text-[#8FA6BC] mt-1">
                Number of tree growth years needed to offset total emissions (~21.77 kg CO₂/tree/year).
              </p>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-[#0F1D2E] border border-[#8FA6BC]/20 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <Car className="w-5 h-5" />
            </div>
            <div>
              <div className="text-2xl font-bold font-mono text-[#E9F1F7]">{impact.equivalencies.kmDrivenByCar} km</div>
              <div className="text-xs font-semibold text-[#E9F1F7] mt-0.5">Car Distance Equivalent</div>
              <p className="text-[11px] text-[#8FA6BC] mt-1">
                Equivalent kilometers driven in a standard passenger gasoline vehicle (~0.17 kg CO₂/km).
              </p>
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-[#0F1D2E] border border-[#8FA6BC]/20 space-y-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <div className="text-2xl font-bold font-mono text-[#E9F1F7]">{impact.equivalencies.smartphoneCharges.toLocaleString()}</div>
              <div className="text-xs font-semibold text-[#E9F1F7] mt-0.5">Smartphone Battery Charges</div>
              <p className="text-[11px] text-[#8FA6BC] mt-1">
                Equivalent full battery charges for an average smartphone (~0.00823 kg CO₂/charge).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Category Footprint Breakdown */}
      <div className="p-6 rounded-2xl bg-[#0F1D2E] border border-[#8FA6BC]/20 space-y-4">
        <div className="flex items-center gap-2">
          <PieChart className="w-5 h-5 text-[#4CD9E0]" />
          <h3 className="font-semibold text-[#E9F1F7] text-sm font-[#Space_Grotesk]">Category Carbon Distribution</h3>
        </div>

        {categories.length > 0 ? (
          <div className="space-y-3">
            {categories.map((c) => {
              const pct = totalCatCarbon > 0 ? Math.round((c.carbonFootprint / totalCatCarbon) * 100) : 0;
              return (
                <div key={c.category} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#E9F1F7] font-medium capitalize">{c.category}</span>
                    <span className="font-mono text-[#4CD9E0]">{c.carbonFootprint} kg ({pct}%)</span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[#0D1826] overflow-hidden border border-[#8FA6BC]/10">
                    <div
                      className="h-full rounded-full bg-[#4CD9E0] transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-[#8FA6BC] py-4 text-center">No categories recorded yet.</p>
        )}
      </div>
    </div>
  );
};
