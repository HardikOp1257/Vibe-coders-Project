import React, { useEffect, useState } from 'react';
import { dashboardApi, ApiError } from '../services/api';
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
  Award,
  Loader2,
  RefreshCw,
} from 'lucide-react';

export const DashboardTab: React.FC<{ onNavigateToUpload: () => void }> = ({ onNavigateToUpload }) => {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [monthly, setMonthly] = useState<DashboardMonthlyBucket[]>([]);
  const [categories, setCategories] = useState<DashboardCategory[]>([]);
  const [impact, setImpact] = useState<EnvironmentalImpact | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="w-8 h-8 text-[#4CD9E0] animate-spin" />
        <p className="text-sm text-[#8FA6BC]">Loading carbon dashboard analytics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 rounded-2xl bg-red-500/10 border border-red-500/30 text-center max-w-xl mx-auto my-8">
        <AlertTriangle className="w-8 h-8 text-red-400 mx-auto mb-2" />
        <h3 className="font-semibold text-red-300">Unable to load Dashboard</h3>
        <p className="text-xs text-red-400/80 mt-1 mb-4">{error}</p>
        <button
          onClick={fetchData}
          className="px-4 py-2 rounded-lg bg-[#0F1D2E] hover:bg-[#122238] border border-[#8FA6BC]/20 text-xs text-[#E9F1F7] flex items-center gap-2 mx-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Retry
        </button>
      </div>
    );
  }

  const scoreInfo = impact?.carbonScore;
  const isPositiveChange = (summary?.carbonChangePercentage || 0) <= 0;

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Upload */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-[#0D1826] to-[#0F1D2E] border border-[#8FA6BC]/20">
        <div>
          <span className="text-xs font-mono uppercase text-[#4CD9E0] tracking-wider">
            Personal Carbon Footprint Overview
          </span>
          <h1 className="text-2xl font-bold font-[#Space_Grotesk] text-[#E9F1F7] mt-1">
            Dashboard Analytics
          </h1>
          <p className="text-xs text-[#8FA6BC] mt-0.5">
            Real-time receipt carbon calculation & environmental statistics
          </p>
        </div>
        <button
          onClick={onNavigateToUpload}
          className="px-4 py-2.5 rounded-xl bg-[#FF9F1C] hover:bg-[#e08912] text-[#0A121C] font-semibold text-sm transition-all shadow-lg shadow-[#FF9F1C]/10 flex items-center gap-2 shrink-0"
        >
          <FileText className="w-4 h-4" />
          Upload New Receipt
        </button>
      </div>

      {/* Carbon Score Card */}
      {scoreInfo && (
        <div className="p-6 rounded-2xl bg-[#0F1D2E] border border-[#8FA6BC]/20 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-[#4CD9E0]/15 border border-[#4CD9E0]/30 flex items-center justify-center shrink-0">
              <Award className="w-8 h-8 text-[#4CD9E0]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono uppercase text-[#8FA6BC]">Carbon Score</span>
                <span
                  className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded border ${
                    scoreInfo.level === 'excellent'
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                      : scoreInfo.level === 'good'
                      ? 'bg-blue-500/10 text-blue-400 border-blue-500/30'
                      : scoreInfo.level === 'fair'
                      ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                      : 'bg-red-500/10 text-red-400 border-red-500/30'
                  }`}
                >
                  {scoreInfo.level.replace('_', ' ')}
                </span>
              </div>
              <p className="text-sm text-[#8FA6BC] mt-1">{scoreInfo.explanation}</p>
            </div>
          </div>
          <div className="text-right shrink-0">
            <div className="text-4xl font-bold font-mono text-[#4CD9E0]">
              {scoreInfo.score}<span className="text-lg text-[#8FA6BC]">/100</span>
            </div>
            <p className="text-xs text-[#8FA6BC] mt-0.5">Target Baseline: {scoreInfo.baselineKg} kg CO₂e/mo</p>
          </div>
        </div>
      )}

      {/* Summary Statistics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Emissions */}
        <div className="p-5 rounded-2xl bg-[#0F1D2E] border border-[#8FA6BC]/15 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#8FA6BC]">
            <span>Total Carbon Footprint</span>
            <Activity className="w-4 h-4 text-[#4CD9E0]" />
          </div>
          <div className="text-2xl font-bold font-mono text-[#E9F1F7]">
            {summary?.totalCarbonFootprint || 0} <span className="text-xs font-normal text-[#8FA6BC]">kg CO₂e</span>
          </div>
          <p className="text-[11px] text-[#8FA6BC]">Across all recorded receipts</p>
        </div>

        {/* Current Month */}
        <div className="p-5 rounded-2xl bg-[#0F1D2E] border border-[#8FA6BC]/15 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#8FA6BC]">
            <span>Current Month</span>
            {isPositiveChange ? (
              <TrendingDown className="w-4 h-4 text-emerald-400" />
            ) : (
              <TrendingUp className="w-4 h-4 text-red-400" />
            )}
          </div>
          <div className="text-2xl font-bold font-mono text-[#E9F1F7]">
            {summary?.currentMonthCarbon || 0} <span className="text-xs font-normal text-[#8FA6BC]">kg CO₂e</span>
          </div>
          <div className="flex items-center gap-1.5 text-[11px]">
            <span className={isPositiveChange ? 'text-emerald-400' : 'text-red-400'}>
              {summary?.carbonChangePercentage || 0}%
            </span>
            <span className="text-[#8FA6BC]">vs previous month ({summary?.previousMonthCarbon || 0} kg)</span>
          </div>
        </div>

        {/* Average per Receipt */}
        <div className="p-5 rounded-2xl bg-[#0F1D2E] border border-[#8FA6BC]/15 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#8FA6BC]">
            <span>Average / Receipt</span>
            <Activity className="w-4 h-4 text-[#FF9F1C]" />
          </div>
          <div className="text-2xl font-bold font-mono text-[#E9F1F7]">
            {summary?.averageCarbonPerReceipt || 0} <span className="text-xs font-normal text-[#8FA6BC]">kg CO₂e</span>
          </div>
          <p className="text-[11px] text-[#8FA6BC]">Mean emissions per grocery trip</p>
        </div>

        {/* Total Receipts */}
        <div className="p-5 rounded-2xl bg-[#0F1D2E] border border-[#8FA6BC]/15 space-y-2">
          <div className="flex items-center justify-between text-xs text-[#8FA6BC]">
            <span>Total Receipts</span>
            <FileText className="w-4 h-4 text-[#4CD9E0]" />
          </div>
          <div className="text-2xl font-bold font-mono text-[#E9F1F7]">
            {summary?.totalReceipts || 0} <span className="text-xs font-normal text-[#8FA6BC]">receipts</span>
          </div>
          <p className="text-[11px] text-[#8FA6BC]">{summary?.totalItems || 0} total items extracted</p>
        </div>
      </div>

      {/* Environmental Equivalencies */}
      {impact?.equivalencies && (
        <div className="p-6 rounded-2xl bg-[#0F1D2E] border border-[#8FA6BC]/20">
          <h3 className="text-sm font-semibold font-[#Space_Grotesk] text-[#E9F1F7] mb-4">
            Environmental Impact Equivalencies
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-[#0D1826] border border-[#8FA6BC]/10 flex items-center gap-3">
              <div className="p-3 rounded-lg bg-emerald-500/10 text-emerald-400">
                <TreeDeciduous className="w-5 h-5" />
              </div>
              <div>
                <div className="text-lg font-bold font-mono text-[#E9F1F7]">
                  {impact.equivalencies.treeYearsToAbsorb}
                </div>
                <div className="text-xs text-[#8FA6BC]">Tree-years needed to absorb</div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#0D1826] border border-[#8FA6BC]/10 flex items-center gap-3">
              <div className="p-3 rounded-lg bg-blue-500/10 text-blue-400">
                <Car className="w-5 h-5" />
              </div>
              <div>
                <div className="text-lg font-bold font-mono text-[#E9F1F7]">
                  {impact.equivalencies.kmDrivenByCar} km
                </div>
                <div className="text-xs text-[#8FA6BC]">Equivalent passenger car distance</div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#0D1826] border border-[#8FA6BC]/10 flex items-center gap-3">
              <div className="p-3 rounded-lg bg-amber-500/10 text-amber-400">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <div className="text-lg font-bold font-mono text-[#E9F1F7]">
                  {impact.equivalencies.smartphoneCharges.toLocaleString()}
                </div>
                <div className="text-xs text-[#8FA6BC]">Smartphone battery charges</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Monthly Chart & Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Monthly Bar Chart */}
        <div className="lg:col-span-2 p-6 rounded-2xl bg-[#0F1D2E] border border-[#8FA6BC]/20">
          <h3 className="text-sm font-semibold font-[#Space_Grotesk] text-[#E9F1F7] mb-4">
            Monthly Carbon Footprint Trend
          </h3>
          {monthly.length > 0 ? (
            <div className="space-y-3">
              {monthly.slice(-6).map((m) => {
                const maxVal = Math.max(...monthly.map((x) => x.carbonFootprint), 1);
                const pct = Math.min(100, Math.max(5, (m.carbonFootprint / maxVal) * 100));
                return (
                  <div key={m.month} className="space-y-1">
                    <div className="flex justify-between text-xs text-[#8FA6BC]">
                      <span className="font-mono">{m.month}</span>
                      <span className="font-mono text-[#E9F1F7]">{m.carbonFootprint} kg CO₂e ({m.receiptCount} receipts)</span>
                    </div>
                    <div className="w-full h-3 rounded-full bg-[#0D1826] overflow-hidden border border-[#8FA6BC]/10">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#4CD9E0]/60 to-[#4CD9E0] transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-[#8FA6BC] py-6 text-center">No monthly history available yet.</p>
          )}
        </div>

        {/* Category Breakdown */}
        <div className="p-6 rounded-2xl bg-[#0F1D2E] border border-[#8FA6BC]/20">
          <h3 className="text-sm font-semibold font-[#Space_Grotesk] text-[#E9F1F7] mb-4">
            Category Breakdown
          </h3>
          {categories.length > 0 ? (
            <div className="space-y-3">
              {categories.slice(0, 5).map((cat) => (
                <div key={cat.category} className="p-3 rounded-xl bg-[#0D1826] border border-[#8FA6BC]/10 flex items-center justify-between">
                  <span className="text-xs text-[#E9F1F7] font-medium capitalize">{cat.category}</span>
                  <span className="text-xs font-mono text-[#4CD9E0] font-bold">{cat.carbonFootprint} kg</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#8FA6BC] py-6 text-center">No category data recorded yet.</p>
          )}
        </div>
      </div>
    </div>
  );
};
