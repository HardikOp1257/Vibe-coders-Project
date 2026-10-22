import React, { useEffect, useState } from 'react';
import { dashboardApi, ApiError } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { formatCO2e } from '../utils/format';
import {
  DashboardSummary,
  DashboardMonthlyBucket,
  DashboardCategory,
  EnvironmentalImpact,
} from '../types';
import {
  Activity,
  FileText,
  TrendingDown,
  TrendingUp,
  AlertTriangle,
  TreeDeciduous,
  Car,
  Smartphone,
  Loader2,
  RefreshCw,
  Sparkles,
  ArrowUpRight,
  ShieldCheck,
  Zap,
  ShoppingBag,
} from 'lucide-react';

export const DashboardTab: React.FC<{ onNavigateToUpload: () => void }> = ({ onNavigateToUpload }) => {
  const { user, isAuthenticated } = useAuth();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [monthly, setMonthly] = useState<DashboardMonthlyBucket[]>([]);
  const [categories, setCategories] = useState<DashboardCategory[]>([]);
  const [impact, setImpact] = useState<EnvironmentalImpact | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeMonthHover, setActiveMonthHover] = useState<DashboardMonthlyBucket | null>(null);

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [sumRes, monthRes, catRes, impactRes] = await Promise.all([
        dashboardApi.getSummary(),
        dashboardApi.getMonthly(),
        dashboardApi.getCategories(),
        dashboardApi.getImpact(),
      ]);

      if (sumRes.data) setSummary(sumRes.data);
      // Backend returns { data: { months: [] } }
      const monthData = monthRes.data as unknown as { months?: DashboardMonthlyBucket[] } | DashboardMonthlyBucket[];
      if (Array.isArray(monthData)) setMonthly(monthData);
      else if (monthData && 'months' in monthData && Array.isArray(monthData.months)) setMonthly(monthData.months);
      
      // Backend returns { data: { categories: [] } }
      const catData = catRes.data as unknown as { categories?: DashboardCategory[] } | DashboardCategory[];
      if (Array.isArray(catData)) setCategories(catData);
      else if (catData && 'categories' in catData && Array.isArray(catData.categories)) setCategories(catData.categories);
      
      if (impactRes.data) setImpact(impactRes.data);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Failed to load dashboard statistics';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [isAuthenticated, user]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[460px] gap-4">
        <div className="relative">
          <div className="w-16 h-16 rounded-full border-2 border-[#4CD9E0]/20 border-t-[#4CD9E0] animate-spin" />
          <div className="w-10 h-10 rounded-full border-2 border-[#10B981]/20 border-t-[#10B981] animate-spin absolute inset-3" style={{ animationDirection: 'reverse' }} />
        </div>
        <div className="text-center">
          <p className="text-sm font-semibold text-[#E9F1F7]">Compiling Carbon Dashboard</p>
          <p className="text-xs text-[#8FA6BC] mt-1">Aggregating OCR receipts, emission factors & equivalencies...</p>
        </div>
      </div>
    );
  }

  if (error && (error.includes('token') || error.includes('Unauthorized') || !isAuthenticated)) {
    return (
      <div className="p-8 sm:p-12 rounded-3xl bg-[#0D1A2D]/90 border border-[#4CD9E0]/30 text-center max-w-xl mx-auto my-12 backdrop-blur-md shadow-glow-cyan space-y-5 animate-fade-in">
        <div className="w-16 h-16 rounded-2xl bg-cyan-500/15 text-[#4CD9E0] flex items-center justify-center mx-auto shadow-glow-cyan">
          <Sparkles className="w-8 h-8 text-[#FF9F1C]" />
        </div>
        <div className="space-y-1.5">
          <h3 className="font-heading font-extrabold text-2xl text-[#E9F1F7]">
            Please Sign In
          </h3>
          <p className="text-xs sm:text-sm text-[#8FA6BC] max-w-md mx-auto leading-relaxed">
            Sign in to your account or choose Try Demo from the header to view the dashboard.
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 rounded-3xl bg-red-500/10 border border-red-500/30 text-center max-w-xl mx-auto my-12 backdrop-blur-md">
        <div className="w-12 h-12 rounded-2xl bg-red-500/20 text-red-400 flex items-center justify-center mx-auto mb-3">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h3 className="font-heading font-bold text-lg text-red-300">Unable to load Dashboard Analytics</h3>
        <p className="text-xs text-red-400/80 mt-1.5 mb-5 max-w-md mx-auto">{error}</p>
        <button
          onClick={fetchData}
          className="px-5 py-2.5 rounded-xl bg-[#0F1D30] hover:bg-[#162D4A] border border-[#8FA6BC]/20 text-xs font-semibold text-[#E9F1F7] inline-flex items-center gap-2 transition-all shadow-md active:scale-95"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry Connection
        </button>
      </div>
    );
  }

  const scoreInfo = impact?.carbonScore;
  const isPositiveChange = (summary?.carbonChangePercentage || 0) <= 0;
  const hasNoData = !scoreInfo || scoreInfo.level === 'no_data' || scoreInfo.score === null;
  const scoreVal = hasNoData ? 0 : (scoreInfo?.score ?? 0);

  // Circular gauge calculations (circumference for radius 44 = ~276.46)
  const radius = 44;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = hasNoData ? circumference : circumference - (scoreVal / 100) * circumference;

  // Category color mapper
  const getCategoryColor = (cat: string) => {
    switch (cat.toLowerCase()) {
      case 'groceries':
        return { bar: 'bg-[#10B981]', text: 'text-[#10B981]', border: 'border-[#10B981]/30', bg: 'bg-[#10B981]/10' };
      case 'dairy':
        return { bar: 'bg-[#4CD9E0]', text: 'text-[#4CD9E0]', border: 'border-[#4CD9E0]/30', bg: 'bg-[#4CD9E0]/10' };
      case 'meat':
        return { bar: 'bg-rose-500', text: 'text-rose-400', border: 'border-rose-500/30', bg: 'bg-rose-500/10' };
      case 'electronics':
        return { bar: 'bg-purple-500', text: 'text-purple-400', border: 'border-purple-500/30', bg: 'bg-purple-500/10' };
      case 'beverages':
        return { bar: 'bg-amber-500', text: 'text-amber-400', border: 'border-amber-500/30', bg: 'bg-amber-500/10' };
      default:
        return { bar: 'bg-sky-400', text: 'text-sky-300', border: 'border-sky-400/30', bg: 'bg-sky-400/10' };
    }
  };

  const totalCatSum = categories.reduce((s, c) => s + c.carbonFootprint, 0);

  return (
    <div className="space-y-6">
      {/* Enterprise Executive Hero Banner */}
      <div className="relative overflow-hidden p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-[#08101E] via-[#0C172C] to-[#111F3B] border border-white/[0.09] shadow-2xl shadow-black/40">
        <div className="absolute -top-16 -right-16 w-80 h-80 bg-cyan-500/[0.12] rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-16 right-48 w-64 h-64 bg-emerald-500/[0.1] rounded-full blur-2xl pointer-events-none" />
        <div className="absolute inset-0 tech-grid-pattern opacity-40 pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono uppercase bg-cyan-500/10 text-cyan-300 px-3 py-1 rounded-full border border-cyan-500/25 font-semibold tracking-wider flex items-center gap-1.5 shadow-sm">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                Receipt-based carbon estimation
              </span>
              <span className="text-xs text-slate-400 hidden sm:inline">• from your records</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-white tracking-tight leading-tight">
              Personal Carbon Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Greenhouse gas estimates from receipt OCR and clearly-identified illustrative
              emission factors, calculated from your recorded receipts.
            </p>
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <button
              onClick={onNavigateToUpload}
              className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 hover:brightness-110 text-[#060A12] font-extrabold text-xs sm:text-sm transition-all shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 group active:scale-95"
            >
              <FileText className="w-4 h-4 text-[#060A12]" />
              <span>Scan New Receipt</span>
              <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Carbon Score Interactive Banner with Luxury Circular Gauge */}
      {scoreInfo && (
        <div className="p-6 sm:p-8 rounded-3xl bg-[#091120]/85 border border-white/[0.08] backdrop-blur-2xl relative overflow-hidden shadow-glass">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            {/* Circular Gauge */}
            <div className="md:col-span-5 flex items-center justify-center sm:justify-start gap-6">
              <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
                <svg className="w-full h-full transform -rotate-90 drop-shadow-[0_0_15px_rgba(6,182,212,0.25)]" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    className="stroke-[#0D182B]"
                    strokeWidth="8"
                    fill="transparent"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    stroke="url(#luxuryScoreGradient)"
                    strokeWidth="8"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                    fill="transparent"
                    className="transition-all duration-1000 ease-out"
                  />
                  <defs>
                    <linearGradient id="luxuryScoreGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#10B981" />
                      <stop offset="50%" stopColor="#06B6D4" />
                      <stop offset="100%" stopColor="#F59E0B" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-3xl font-mono font-black text-white leading-none tracking-tight">
                    {hasNoData ? '—' : scoreInfo.score}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono mt-1 uppercase tracking-widest font-semibold">{hasNoData ? 'No data' : 'Eco Score'}</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono uppercase text-slate-400 tracking-wider">Rating</span>
                  <span
                    className={`text-[10px] font-mono uppercase px-2.5 py-0.5 rounded-full font-bold border ${
                      hasNoData
                        ? 'bg-slate-500/15 text-slate-300 border-slate-500/30'
                        : scoreInfo.level === 'excellent'
                        ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30 shadow-glow-emerald'
                        : scoreInfo.level === 'good'
                        ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30 shadow-glow-cyan'
                        : scoreInfo.level === 'fair'
                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30 shadow-glow-amber'
                        : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                    }`}
                  >
                    {hasNoData ? 'No data recorded' : scoreInfo.level.replace('_', ' ')}
                  </span>
                </div>
                <h3 className="font-heading font-extrabold text-base text-white">
                  {hasNoData
                    ? 'No Data Recorded'
                    : (scoreInfo.score ?? 0) >= 80
                    ? 'Low-Footprint Shopping'
                    : (scoreInfo.score ?? 0) >= 60
                    ? 'Moderate Footprint'
                    : 'High Footprint — Optimization Possible'}
                </h3>
                <p className="text-xs text-slate-300 max-w-xs leading-relaxed">{scoreInfo.explanation}</p>
              </div>
            </div>

            {/* Target vs Baseline progress bar */}
            <div className="md:col-span-7 p-5 rounded-2xl bg-[#060D1A]/80 border border-white/[0.06] space-y-3.5">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span className="text-white font-semibold">Monthly Carbon Target Budget</span>
                </div>
                <div className="font-mono text-xs">
                  <span className="text-cyan-400 font-bold">{summary?.currentMonthCarbon || 0} kg</span>
                  <span className="text-slate-400"> / {scoreInfo.baselineKg} kg baseline</span>
                </div>
              </div>

              {/* Progress track */}
              {(() => {
                const current = summary?.currentMonthCarbon || 0;
                const baseline = scoreInfo.baselineKg || 120;
                const ratio = Math.min(100, Math.round((current / baseline) * 100));
                return (
                  <div className="space-y-2">
                    <div className="w-full h-3 rounded-full bg-[#0B1424] overflow-hidden border border-white/[0.08] p-0.5">
                      <div
                        className={`h-full rounded-full transition-all duration-700 ${
                          ratio < 60
                            ? 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                            : ratio < 90
                            ? 'bg-gradient-to-r from-cyan-400 to-amber-400'
                            : 'bg-gradient-to-r from-amber-400 to-rose-500'
                        }`}
                        style={{ width: `${ratio}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-400 font-mono">
                      <span>0 kg (Target Zero)</span>
                      <span className="text-cyan-300 font-medium">{ratio}% of monthly budget allocated</span>
                      <span>{baseline} kg (Budget Cap)</span>
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* 4 Summary Metric Cards (Luxury Glass Bento) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Emissions */}
        <div className="p-6 rounded-2xl bg-[#091120]/80 border border-white/[0.08] hover:border-cyan-500/40 transition-all space-y-3 relative group hover:-translate-y-1 duration-200 shadow-glass">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-medium tracking-wide">Lifetime CO₂e Total</span>
            <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 group-hover:scale-110 transition-transform shadow-glow-cyan">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-extrabold font-mono text-white tracking-tight">
            {formatCO2e(summary?.totalCarbonFootprint ?? 0)}
            <span className="text-xs font-normal text-slate-400 ml-1.5 font-sans">kg CO₂e</span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
            <span>Sum of estimated emissions across your receipts</span>
          </div>
        </div>

        {/* Current Month */}
        <div className="p-6 rounded-2xl bg-[#091120]/80 border border-white/[0.08] hover:border-emerald-500/40 transition-all space-y-3 relative group hover:-translate-y-1 duration-200 shadow-glass">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-medium tracking-wide">Current Month</span>
            <div
              className={`p-2.5 rounded-xl border group-hover:scale-110 transition-transform ${
                isPositiveChange
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-glow-emerald'
                  : 'bg-rose-500/10 text-rose-400 border-rose-500/20'
              }`}
            >
              {isPositiveChange ? <TrendingDown className="w-4 h-4" /> : <TrendingUp className="w-4 h-4" />}
            </div>
          </div>
          <div className="text-3xl font-extrabold font-mono text-white tracking-tight">
            {summary?.currentMonthCarbon || 0}
            <span className="text-xs font-normal text-slate-400 ml-1.5 font-sans">kg CO₂e</span>
          </div>
          <div className="flex items-center gap-2 text-[11px]">
            <span
              className={`font-bold px-2 py-0.5 rounded-md text-[10px] font-mono border ${
                isPositiveChange
                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-400 border-rose-500/30'
              }`}
            >
              {summary?.carbonChangePercentage || 0}%
            </span>
            <span className="text-slate-400 truncate">vs prev ({summary?.previousMonthCarbon || 0} kg)</span>
          </div>
        </div>

        {/* Average per Receipt */}
        <div className="p-6 rounded-2xl bg-[#091120]/80 border border-white/[0.08] hover:border-amber-500/40 transition-all space-y-3 relative group hover:-translate-y-1 duration-200 shadow-glass">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-medium tracking-wide">Average / Receipt</span>
            <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20 group-hover:scale-110 transition-transform shadow-glow-amber">
              <Zap className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-extrabold font-mono text-white tracking-tight">
            {summary?.averageCarbonPerReceipt || 0}
            <span className="text-xs font-normal text-slate-400 ml-1.5 font-sans">kg CO₂e</span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            <span>Mean footprint per transaction</span>
          </div>
        </div>

        {/* Total Receipts Logged */}
        <div className="p-6 rounded-2xl bg-[#091120]/80 border border-white/[0.08] hover:border-cyan-500/40 transition-all space-y-3 relative group hover:-translate-y-1 duration-200 shadow-glass">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-medium tracking-wide">Total Receipts</span>
            <div className="p-2.5 rounded-xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 group-hover:scale-110 transition-transform shadow-glow-cyan">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-3xl font-extrabold font-mono text-white tracking-tight">
            {summary?.totalReceipts || 0}
            <span className="text-xs font-normal text-slate-400 ml-1.5 font-sans">receipts</span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <span className="text-cyan-400 font-mono font-semibold">{summary?.totalItems || 0}</span>
            <span>items extracted and scored</span>
          </div>
        </div>
      </div>

      {/* Environmental Equivalencies Bento Section */}
      {impact?.equivalencies && (
        <div className="p-6 sm:p-8 rounded-3xl bg-[#091120]/80 border border-white/[0.08] backdrop-blur-2xl space-y-5 shadow-glass">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <TreeDeciduous className="w-5 h-5 text-emerald-400" />
              <h3 className="font-heading font-extrabold text-base text-white tracking-tight">
                Real-World Environmental Equivalencies
              </h3>
            </div>
            <span className="text-[11px] font-mono text-slate-400 uppercase tracking-wider bg-white/[0.04] px-2.5 py-1 rounded-md border border-white/[0.06]">
              Calculated Offsets
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {/* Tree Years */}
            <div className="p-6 rounded-2xl bg-gradient-to-br from-[#060D1A] to-[#0A1629] border border-emerald-500/20 hover:border-emerald-500/45 transition-all space-y-3.5 relative overflow-hidden group shadow-sm hover:-translate-y-0.5">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center group-hover:scale-110 transition-transform shadow-glow-emerald">
                <TreeDeciduous className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl font-mono font-extrabold text-white">
                  {impact.equivalencies.treeYearsToAbsorb}
                  <span className="text-xs font-sans text-emerald-400 font-semibold ml-2">Tree-Years</span>
                </div>
                <p className="text-xs font-semibold text-slate-200 mt-1.5">Urban trees needed to sequester</p>
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                  Based on ~21.77 kg CO₂ absorbed per tree per year.
                </p>
              </div>
            </div>

            {/* Car Kilometers */}
            <div className="p-6 rounded-2xl bg-gradient-to-br from-[#060D1A] to-[#0A1629] border border-cyan-500/20 hover:border-cyan-500/45 transition-all space-y-3.5 relative overflow-hidden group shadow-sm hover:-translate-y-0.5">
              <div className="w-12 h-12 rounded-xl bg-cyan-500/15 border border-cyan-500/30 text-cyan-400 flex items-center justify-center group-hover:scale-110 transition-transform shadow-glow-cyan">
                <Car className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl font-mono font-extrabold text-white">
                  {impact.equivalencies.kmDrivenByCar}
                  <span className="text-xs font-sans text-cyan-400 font-semibold ml-2">km</span>
                </div>
                <p className="text-xs font-semibold text-slate-200 mt-1.5">Passenger vehicle distance</p>
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                  Equivalent to driving an average gasoline sedan ~0.17 kg CO₂/km.
                </p>
              </div>
            </div>

            {/* Smartphone Charges */}
            <div className="p-6 rounded-2xl bg-gradient-to-br from-[#060D1A] to-[#0A1629] border border-amber-500/20 hover:border-amber-500/45 transition-all space-y-3.5 relative overflow-hidden group shadow-sm hover:-translate-y-0.5">
              <div className="w-12 h-12 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center group-hover:scale-110 transition-transform shadow-glow-amber">
                <Smartphone className="w-6 h-6" />
              </div>
              <div>
                <div className="text-2xl font-mono font-extrabold text-white">
                  {impact.equivalencies.smartphoneCharges.toLocaleString()}
                  <span className="text-xs font-sans text-amber-400 font-semibold ml-2">charges</span>
                </div>
                <p className="text-xs font-semibold text-slate-200 mt-1.5">Full smartphone battery cycles</p>
                <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">
                  Equivalent to recharging mobile devices ~0.0082 kg CO₂/charge.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Monthly Chart & Category Breakdown Bento */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Trend Chart */}
        <div className="lg:col-span-2 p-6 sm:p-8 rounded-3xl bg-[#091120]/80 border border-white/[0.08] backdrop-blur-2xl space-y-6 shadow-glass">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-heading font-extrabold text-base text-white tracking-tight">
                Monthly Footprint Trajectory
              </h3>
              <p className="text-xs text-slate-400 mt-1">Chronological CO₂e output across recorded months</p>
            </div>
            {activeMonthHover && (
              <div className="text-right text-xs bg-[#060D1A] px-3.5 py-1.5 rounded-xl border border-cyan-500/30 animate-fade-in shadow-sm">
                <span className="font-mono text-cyan-400 font-bold">{formatCO2e(activeMonthHover.carbonFootprint)} kg</span>
                <span className="text-slate-400 ml-1.5">({activeMonthHover.receiptCount} receipts)</span>
              </div>
            )}
          </div>

          {monthly.length > 0 ? (
            <div className="space-y-4">
              {/* Visual Bars Container */}
              <div className="flex items-end gap-3 sm:gap-4 h-52 pt-8 pb-3 border-b border-white/[0.08] px-3">
                {monthly.slice(-6).map((m) => {
                  const maxVal = Math.max(...monthly.map((x) => x.carbonFootprint), 1);
                  const heightPercent = Math.min(100, Math.max(14, (m.carbonFootprint / maxVal) * 100));
                  const isHovered = activeMonthHover?.month === m.month;

                  return (
                    <div
                      key={m.month}
                      onMouseEnter={() => setActiveMonthHover(m)}
                      onMouseLeave={() => setActiveMonthHover(null)}
                      className="flex-1 flex flex-col items-center h-full justify-end group cursor-pointer"
                    >
                      {/* Value label on top */}
                      <span className="text-[10px] font-mono text-slate-400 group-hover:text-cyan-400 transition-colors mb-1.5 font-semibold">
                        {m.carbonFootprint}k
                      </span>

                      {/* Bar Pillar */}
                      <div className="w-full max-w-[44px] h-full flex items-end">
                        <div
                          className={`w-full rounded-t-xl transition-all duration-300 relative ${
                            isHovered
                              ? 'bg-gradient-to-t from-cyan-500 via-teal-400 to-emerald-400 shadow-glow-cyan'
                              : 'bg-gradient-to-t from-[#101F36] to-cyan-500/70 group-hover:to-cyan-400'
                          }`}
                          style={{ height: `${heightPercent}%` }}
                        >
                          <div className="w-full h-1 bg-white/40 rounded-t-xl" />
                        </div>
                      </div>

                      {/* Month label below */}
                      <span className="text-[11px] font-mono text-slate-400 group-hover:text-white transition-colors mt-2.5 whitespace-nowrap font-medium">
                        {m.month.slice(5) || m.month}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400 px-2 font-mono">
                <span className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-sm bg-cyan-400" />
                  <span>Emissions (kg CO₂e)</span>
                </span>
                <span>Hover any month bar to inspect details</span>
              </div>
            </div>
          ) : (
            <div className="text-center py-14 text-slate-400 text-xs">
              No historical data available yet. Start by uploading a receipt!
            </div>
          )}
        </div>

        {/* Category Breakdown Card */}
        <div className="p-6 sm:p-8 rounded-3xl bg-[#091120]/80 border border-white/[0.08] backdrop-blur-2xl space-y-5 shadow-glass flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-heading font-extrabold text-base text-white tracking-tight">
                  Category Share
                </h3>
                <p className="text-xs text-slate-400 mt-1">Emission distribution across sectors</p>
              </div>
            </div>

            {categories.length > 0 ? (
              <div className="space-y-3">
                {categories.slice(0, 5).map((cat) => {
                  const style = getCategoryColor(cat.category);
                  const pct = totalCatSum > 0 ? Math.round((cat.carbonFootprint / totalCatSum) * 100) : 0;
                  return (
                    <div
                      key={cat.category}
                      className="p-3.5 rounded-2xl bg-[#060D1A]/80 border border-white/[0.06] space-y-2 hover:border-white/[0.15] transition-all"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold capitalize text-white flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${style.bar}`} />
                          {cat.category}
                        </span>
                        <span className="font-mono text-slate-200 font-bold">
                          {formatCO2e(cat.carbonFootprint)} kg <span className="text-slate-400 text-[10px]">({pct}%)</span>
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[#0D182B] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${style.bar} transition-all duration-500`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-12 text-slate-400 text-xs">
                No categories registered yet.
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-white/[0.06] text-center">
            <span className="text-[11px] text-slate-400 font-mono">
              Calibrated with configured emission factors
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

