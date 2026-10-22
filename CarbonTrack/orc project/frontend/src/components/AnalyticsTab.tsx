import React, { useEffect, useState } from 'react';
import { dashboardApi, ApiError } from '../services/api';
import { EnvironmentalImpact, DashboardCategory } from '../types';
import { formatCO2e } from '../utils/format';
import {
  TreeDeciduous,
  Car,
  Smartphone,
  Award,
  Loader2,
  AlertCircle,
  PieChart,
  ShieldCheck,
  Globe2,
  TrendingDown,
  Sparkles,
  Leaf,
  Sliders,
} from 'lucide-react';

export const AnalyticsTab: React.FC = () => {
  const [impact, setImpact] = useState<EnvironmentalImpact | null>(null);
  const [categories, setCategories] = useState<DashboardCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reductionTargetPct, setReductionTargetPct] = useState<number>(20);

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
      <div className="flex flex-col items-center justify-center min-h-[360px] gap-3">
        <Loader2 className="w-8 h-8 text-[#4CD9E0] animate-spin" />
        <p className="text-xs text-[#8FA6BC]">Calculating environmental equivalencies & benchmarks...</p>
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

  const score = impact?.carbonScore;
  const totalCatCarbon = categories.reduce((sum, c) => sum + c.carbonFootprint, 0);

  // Carbon reduction simulator numbers
  const simulatedSavedKg = ((totalCatCarbon * reductionTargetPct) / 100).toFixed(1);
  const simulatedTreesSaved = (parseFloat(simulatedSavedKg) / 21.77).toFixed(1);
  const simulatedKmSaved = (parseFloat(simulatedSavedKg) / 0.17).toFixed(0);

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#091120]/85 border border-white/[0.08] backdrop-blur-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-5 shadow-glass">
        <div>
          <span className="text-[11px] font-mono uppercase bg-cyan-500/10 text-cyan-300 px-3 py-1 rounded-full border border-cyan-500/25 font-semibold tracking-wider flex items-center gap-1.5 w-fit">
            <Globe2 className="w-3.5 h-3.5" />
            Emission Accounting Model (Estimates)
          </span>
          <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-white mt-2.5 tracking-tight">
            Environmental Impact & Analytics
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Converting itemized receipt CO₂e metrics into actionable ecological benchmarks.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-[#060D1A]/90 border border-white/[0.08] text-center shrink-0">
          <span className="text-[10px] uppercase font-mono text-slate-400 block tracking-wider">Total Evaluated Footprint</span>
          <span className="text-2xl font-black font-mono text-cyan-400">{formatCO2e(totalCatCarbon)} kg CO₂e</span>
        </div>
      </div>

      {/* Carbon Score Rating Banner */}
      {score && score.score !== null && (
        <div className="p-6 sm:p-8 rounded-3xl bg-[#091120]/85 border border-white/[0.08] backdrop-blur-2xl shadow-glass grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-4 flex items-center gap-5">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-tr from-emerald-500/20 via-cyan-500/20 to-amber-500/20 border border-cyan-500/30 flex flex-col items-center justify-center text-center shadow-glow-cyan shrink-0">
              <span className="text-2xl font-mono font-black text-white leading-none">
                {score.score}
              </span>
              <span className="text-[10px] text-slate-400 font-mono mt-0.5">/ 100</span>
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono uppercase text-slate-400">Rating</span>
                <span
                  className={`text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full font-bold border ${
                    score.level === 'excellent'
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 shadow-glow-emerald'
                      : score.level === 'good'
                      ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                      : score.level === 'fair'
                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                      : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                  }`}
                >
                  {score.level.replace('_', ' ')}
                </span>
              </div>
              <h3 className="font-heading font-extrabold text-base text-white">
                Deterministic Carbon Rating
              </h3>
              <p className="text-[11px] text-slate-400 font-mono">Target: {score.baselineKg} kg CO₂e / month</p>
            </div>
          </div>

          <div className="md:col-span-8 p-5 rounded-2xl bg-[#060D1A]/80 border border-white/[0.06] space-y-2">
            <div className="flex items-center gap-2 text-xs text-white font-semibold">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Assessment & Scoring Methodology</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">{score.explanation}</p>
          </div>
        </div>
      )}

      {/* Environmental Conversions Grid */}
      {impact?.equivalencies && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="p-6 sm:p-7 rounded-3xl bg-gradient-to-br from-[#060D1A] to-[#0A1629] border border-emerald-500/20 shadow-glass space-y-4 hover:-translate-y-0.5 transition-transform">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shadow-glow-emerald">
              <TreeDeciduous className="w-6 h-6" />
            </div>
            <div>
              <div className="text-3xl font-mono font-extrabold text-white">
                {impact.equivalencies.treeYearsToAbsorb}
              </div>
              <div className="text-xs font-semibold text-emerald-400 mt-1">Tree-Years Required</div>
              <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
                Full tree growth seasons required to absorb this total carbon footprint (~21.77 kg CO₂/tree/year).
              </p>
            </div>
          </div>

          <div className="p-6 sm:p-7 rounded-3xl bg-gradient-to-br from-[#060D1A] to-[#0A1629] border border-cyan-500/20 shadow-glass space-y-4 hover:-translate-y-0.5 transition-transform">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 flex items-center justify-center shadow-glow-cyan">
              <Car className="w-6 h-6" />
            </div>
            <div>
              <div className="text-3xl font-mono font-extrabold text-white">
                {impact.equivalencies.kmDrivenByCar} <span className="text-sm font-sans font-normal text-slate-400">km</span>
              </div>
              <div className="text-xs font-semibold text-cyan-400 mt-1">Passenger Vehicle Distance</div>
              <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
                Equivalent kilometers driven in a standard internal combustion gasoline vehicle (~0.17 kg CO₂/km).
              </p>
            </div>
          </div>

          <div className="p-6 sm:p-7 rounded-3xl bg-gradient-to-br from-[#060D1A] to-[#0A1629] border border-amber-500/20 shadow-glass space-y-4 hover:-translate-y-0.5 transition-transform">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shadow-glow-amber">
              <Smartphone className="w-6 h-6" />
            </div>
            <div>
              <div className="text-3xl font-mono font-extrabold text-white">
                {impact.equivalencies.smartphoneCharges.toLocaleString()}
              </div>
              <div className="text-xs font-semibold text-amber-400 mt-1">Mobile Device Cycles</div>
              <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed">
                Total smartphone battery recharging cycles (~0.00823 kg CO₂/charge).
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Carbon Reduction Simulator */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#091120]/80 border border-white/[0.08] backdrop-blur-2xl space-y-5 shadow-glass">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-cyan-400" />
            <div>
              <h3 className="font-heading font-extrabold text-base text-white tracking-tight">
                Interactive Reduction Impact Simulator
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Estimate savings based on your recorded footprint.
              </p>
            </div>
          </div>

          <span className="font-mono text-sm font-black text-cyan-400 bg-[#060D1A] px-4 py-1.5 rounded-xl border border-cyan-500/30 shadow-sm">
            Target: -{reductionTargetPct}%
          </span>
        </div>

        <input
          type="range"
          min="5"
          max="50"
          step="5"
          value={reductionTargetPct}
          onChange={(e) => setReductionTargetPct(parseInt(e.target.value, 10))}
          className="w-full accent-cyan-400 cursor-pointer h-2 bg-slate-800 rounded-lg"
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <div className="p-4 rounded-2xl bg-[#060D1A]/80 border border-white/[0.06] text-center">
            <span className="text-[11px] text-slate-400 block font-mono">Projected CO₂e Avoided</span>
            <span className="text-2xl font-mono font-extrabold text-emerald-400 mt-1 block">
              -{simulatedSavedKg} kg
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-[#060D1A]/80 border border-white/[0.06] text-center">
            <span className="text-[11px] text-slate-400 block font-mono">Tree Seedlings Equivalent</span>
            <span className="text-2xl font-mono font-extrabold text-cyan-400 mt-1 block">
              ~{simulatedTreesSaved} trees
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-[#060D1A]/80 border border-white/[0.06] text-center">
            <span className="text-[11px] text-slate-400 block font-mono">Car Travel Avoided</span>
            <span className="text-2xl font-mono font-extrabold text-amber-400 mt-1 block">
              ~{simulatedKmSaved} km
            </span>
          </div>
        </div>
      </div>

      {/* Category Footprint Breakdown */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#091120]/80 border border-white/[0.08] backdrop-blur-2xl space-y-5 shadow-glass">
        <div className="flex items-center gap-2.5">
          <PieChart className="w-5 h-5 text-cyan-400" />
          <h3 className="font-heading font-extrabold text-base text-white tracking-tight">
            Category Carbon Distribution
          </h3>
        </div>

        {categories.length > 0 ? (
          <div className="space-y-3.5 pt-2">
            {categories.map((c) => {
              const pct = totalCatCarbon > 0 ? Math.round((c.carbonFootprint / totalCatCarbon) * 100) : 0;
              return (
                <div key={c.category} className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-white font-semibold capitalize">{c.category}</span>
                    <span className="font-mono text-cyan-400 font-bold">
                      {formatCO2e(c.carbonFootprint)} kg <span className="text-slate-400 font-normal">({pct}%)</span>
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[#060D1A] overflow-hidden border border-white/[0.08]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-cyan-500 via-teal-400 to-emerald-400 transition-all duration-500"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-slate-400 py-8 text-center font-mono">No categories recorded yet.</p>
        )}
      </div>
    </div>
  );
};

