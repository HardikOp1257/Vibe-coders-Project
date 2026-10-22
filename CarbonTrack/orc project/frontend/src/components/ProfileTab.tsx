import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { userApi, dashboardApi, receiptsApi, ecoTipsApi, ApiError } from '../services/api';
import { User, Receipt, DashboardCategory, EnvironmentalImpact, EcoTip } from '../types';
import { formatCO2e } from '../utils/format';
import {
  User as UserIcon,
  Mail,
  Lock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Shield,
  Sparkles,
  FileText,
  Leaf,
  TrendingDown,
  PieChart,
  Activity,
  Receipt as ReceiptIcon,
  Bookmark,
} from 'lucide-react';

export const ProfileTab: React.FC = () => {
  const { user, isDemoUser, updateUser } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [nameSaving, setNameSaving] = useState(false);
  const [nameSuccess, setNameSuccess] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [impact, setImpact] = useState<EnvironmentalImpact | null>(null);
  const [categories, setCategories] = useState<DashboardCategory[]>([]);
  const [receipts, setReceipts] = useState<Receipt[]>([]);
  const [totalReceipts, setTotalReceipts] = useState(0);
  const [totalLifetimeCarbon, setTotalLifetimeCarbon] = useState(0);
  const [ecoTips, setEcoTips] = useState<EcoTip[]>([]);
  const [statsLoading, setStatsLoading] = useState(true);
  const [statsError, setStatsError] = useState<string | null>(null);

  const DEMO_EMAIL = 'demo@carbontrack.app';
  const isDemo = isDemoUser;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setStatsLoading(true);
      setStatsError(null);
      try {
        const [impactRes, catRes, recRes, tipsRes] = await Promise.all([
          dashboardApi.getImpact().catch(() => null),
          dashboardApi.getCategories().catch(() => null),
          receiptsApi.getAll({ limit: 8 }).catch(() => null),
          ecoTipsApi.getAll().catch(() => null),
        ]);

        if (cancelled) return;

        if (impactRes?.data) setImpact(impactRes.data);
        const catData = catRes?.data as unknown as { categories?: DashboardCategory[] } | DashboardCategory[] | undefined;
        if (Array.isArray(catData)) setCategories(catData);
        else if (catData && 'categories' in catData && Array.isArray(catData.categories)) setCategories(catData.categories);

        if (recRes?.data) {
          const d = recRes.data as {
            receipts?: Receipt[];
            data?: { receipts?: Receipt[]; pagination?: { total?: number } };
            pagination?: { total?: number };
            totalCarbonFootprint?: number;
          };
          const list = (d.receipts ?? d.data?.receipts) || [];
          setReceipts(list);
          setTotalReceipts(d.pagination?.total ?? d.data?.pagination?.total ?? list.length);
          setTotalLifetimeCarbon(
            typeof d.totalCarbonFootprint === 'number'
              ? d.totalCarbonFootprint
              : list.reduce((sum, r) => sum + (r.totalCarbonFootprint ?? 0), 0)
          );
        }

        if (tipsRes?.data?.tips) setEcoTips(tipsRes.data.tips.slice(0, 3));
      } catch (err) {
        setStatsError(err instanceof ApiError ? err.message : 'Unable to load your impact summary');
      } finally {
        if (!cancelled) setStatsLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [user?.id]);

  const handleNameSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setNameError('Name cannot be empty');
      return;
    }
    setNameSaving(true);
    setNameError(null);
    setNameSuccess(false);
    try {
      const res = await userApi.updateProfile(name.trim());
      if (res.success && res.user) {
        updateUser(res.user as User);
        setNameSuccess(true);
        setTimeout(() => setNameSuccess(false), 3000);
      } else {
        setNameError(res.message || 'Failed to update name');
      }
    } catch (err) {
      setNameError(err instanceof ApiError ? err.message : 'Failed to update name');
    } finally {
      setNameSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(false);

    if (isDemo) {
      setPasswordError('Demo account cannot change password');
      return;
    }

    if (!currentPassword) {
      setPasswordError('Current password is required');
      return;
    }
    if (!newPassword) {
      setPasswordError('New password is required');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError('New password must be at least 8 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New passwords do not match');
      return;
    }

    setPasswordSaving(true);
    try {
      const res = await userApi.changePassword({
        currentPassword,
        newPassword,
        confirmNewPassword: confirmPassword,
      });
      if (res.success) {
        setPasswordSuccess(true);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setTimeout(() => setPasswordSuccess(false), 3000);
      } else {
        setPasswordError(res.message || 'Failed to change password');
      }
    } catch (err) {
      setPasswordError(err instanceof ApiError ? err.message : 'Failed to change password');
    } finally {
      setPasswordSaving(false);
    }
  };

  const topCategories = [...categories].sort((a, b) => b.carbonFootprint - a.carbonFootprint).slice(0, 5);
  const maxCatCarbon = topCategories.length > 0 ? topCategories[0].carbonFootprint : 0;
  const hasReceipts = totalReceipts > 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#091120]/85 border border-white/[0.08] backdrop-blur-2xl shadow-glass">
        <div className="flex items-center gap-3 mb-1">
          <span className="text-[11px] font-mono uppercase bg-cyan-500/10 text-cyan-300 px-3 py-1 rounded-full border border-cyan-500/25 font-bold tracking-wider flex items-center gap-1.5">
            <UserIcon className="w-3.5 h-3.5" />
            Account Settings
          </span>
          {isDemo && (
            <span className="text-[10px] font-mono uppercase bg-amber-500/15 text-amber-300 px-2.5 py-0.5 rounded-full border border-amber-500/30 font-semibold flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              Demo Mode
            </span>
          )}
        </div>
        <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-white mt-2 tracking-tight">
          Profile & Impact
        </h1>
        <p className="text-xs sm:text-sm text-slate-300 mt-1">
          Your account details, carbon statistics and sustainability actions in one place.
        </p>
      </div>

      {/* Impact Summary */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#091120]/85 border border-white/[0.08] backdrop-blur-2xl shadow-glass space-y-6">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-emerald-400" />
          <h2 className="font-heading font-extrabold text-base text-white tracking-tight">
            Your Carbon Impact Summary
          </h2>
        </div>

        {statsLoading ? (
          <div className="flex items-center justify-center py-8 gap-2 text-xs text-slate-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Loading your statistics...</span>
          </div>
        ) : statsError ? (
          <div className="flex items-center gap-2 text-xs text-red-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{statsError}</span>
          </div>
        ) : (
          <>
            {/* Stat Cards */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-2xl bg-[#060D1A]/90 border border-white/[0.08]">
                <span className="text-[10px] uppercase font-mono text-slate-400 block tracking-wider">Saved Receipts</span>
                <p className="text-2xl font-black font-mono text-white mt-1">{totalReceipts}</p>
              </div>
              <div className="p-4 rounded-2xl bg-[#060D1A]/90 border border-white/[0.08]">
                <span className="text-[10px] uppercase font-mono text-slate-400 block tracking-wider">Lifetime CO₂e</span>
                <p className="text-2xl font-black font-mono text-emerald-400 mt-1">{formatCO2e(totalLifetimeCarbon)} kg</p>
              </div>
              <div className="p-4 rounded-2xl bg-[#060D1A]/90 border border-white/[0.08]">
                <span className="text-[10px] uppercase font-mono text-slate-400 block tracking-wider">This Month</span>
                <p className="text-2xl font-black font-mono text-cyan-400 mt-1">{formatCO2e(impact?.currentMonthCarbonKg ?? 0)} kg</p>
              </div>
              <div className="p-4 rounded-2xl bg-[#060D1A]/90 border border-white/[0.08]">
                <span className="text-[10px] uppercase font-mono text-slate-400 block tracking-wider">Carbon Score</span>
                <p className="text-2xl font-black font-mono text-white mt-1">
                  {impact?.carbonScore?.score != null ? `${impact.carbonScore.score}/100` : '—'}
                </p>
                <p className="text-[10px] font-mono text-slate-400 mt-0.5 capitalize">{impact?.carbonScore?.level ?? 'no_data'}</p>
              </div>
            </div>

            {!hasReceipts && (
              <div className="p-4 rounded-2xl bg-[#060D1A]/80 border border-white/[0.06] text-xs text-slate-400 leading-relaxed">
                You have not saved any receipts yet. Upload your first receipt to unlock your carbon statistics.
              </div>
            )}

            {/* Category Breakdown */}
            {hasReceipts && topCategories.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <PieChart className="w-4 h-4 text-cyan-400" />
                  <h3 className="font-heading font-bold text-sm text-white tracking-tight">Category Breakdown</h3>
                </div>
                <div className="space-y-2">
                  {topCategories.map((cat) => (
                    <div key={cat.category} className="flex items-center gap-3 text-xs">
                      <span className="w-28 shrink-0 capitalize text-slate-300 font-mono">{cat.category}</span>
                      <div className="flex-1 h-2 rounded-full bg-white/[0.06] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400"
                          style={{ width: `${maxCatCarbon > 0 ? Math.max(4, (cat.carbonFootprint / maxCatCarbon) * 100) : 0}%` }}
                        />
                      </div>
                      <span className="w-20 text-right font-mono text-emerald-400">{formatCO2e(cat.carbonFootprint)} kg</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recent Activity */}
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <ReceiptIcon className="w-4 h-4 text-amber-400" />
                <h3 className="font-heading font-bold text-sm text-white tracking-tight">Recent Activity</h3>
              </div>
              {receipts.length === 0 ? (
                <p className="text-xs text-slate-400">No receipts recorded yet. Your most recent uploads will appear here.</p>
              ) : (
                <div className="space-y-2">
                  {receipts.map((r) => (
                    <div key={r._id || r.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#060D1A]/80 border border-white/[0.05] text-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <FileText className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        <span className="truncate text-slate-200 font-medium">{r.merchant}</span>
                        <span className="text-slate-500 font-mono shrink-0 capitalize">{r.category}</span>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-slate-500 font-mono">{r.date ? new Date(r.date).toLocaleDateString() : ''}</span>
                        <span className="font-mono text-emerald-400">
                          {r.totalCarbonFootprint != null ? `${formatCO2e(r.totalCarbonFootprint)} kg CO₂e` : '—'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Profile Info Section */}
        <div className="p-6 sm:p-8 rounded-3xl bg-[#091120]/85 border border-white/[0.08] backdrop-blur-2xl shadow-glass space-y-6">
          <div className="flex items-center gap-2">
            <UserIcon className="w-4 h-4 text-cyan-400" />
            <h2 className="font-heading font-extrabold text-base text-white tracking-tight">
              Profile Information
            </h2>
          </div>

          {/* Avatar */}
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-emerald-400 to-cyan-400 flex items-center justify-center text-[#060A12] font-bold text-2xl ring-4 ring-emerald-500/20">
              {user?.name ? user.name[0].toUpperCase() : 'U'}
            </div>
            <div>
              <p className="text-sm font-semibold text-white">{user?.name || 'Unknown'}</p>
              <p className="text-xs text-slate-400 font-mono flex items-center gap-1 mt-0.5">
                <Mail className="w-3 h-3" />
                {user?.email || 'No email'}
              </p>
              {isDemo && (
                <p className="text-[10px] text-amber-400 font-mono mt-1">
                  Shared demo account — real users have private accounts
                </p>
              )}
            </div>
          </div>

          {/* Name Form */}
          <form onSubmit={handleNameSave} className="space-y-3">
            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1.5 tracking-wider">
                Display Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setNameError(null);
                  setNameSuccess(false);
                }}
                disabled={nameSaving || isDemo}
                className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition-colors disabled:opacity-50"
                placeholder="Your display name"
              />
            </div>

            {nameError && (
              <div className="flex items-center gap-2 text-[11px] text-red-400">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                {nameError}
              </div>
            )}

            {nameSuccess && (
              <div className="flex items-center gap-2 text-[11px] text-emerald-400">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                Name updated successfully
              </div>
            )}

            <button
              type="submit"
              disabled={nameSaving || name === user?.name || isDemo}
              className="w-full py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-400 to-emerald-400 hover:brightness-110 text-[#060A12] font-bold disabled:opacity-40 disabled:cursor-not-allowed shadow-md shadow-cyan-500/20"
            >
              {nameSaving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Saving...
                </>
              ) : (
                'Save Name'
              )}
            </button>
          </form>
        </div>

        {/* Password Change Section */}
        <div className="p-6 sm:p-8 rounded-3xl bg-[#091120]/85 border border-white/[0.08] backdrop-blur-2xl shadow-glass space-y-6">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-cyan-400" />
            <h2 className="font-heading font-extrabold text-base text-white tracking-tight">
              Change Password
            </h2>
          </div>

          {isDemo ? (
            <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-300 space-y-2">
              <p className="flex items-center gap-2 font-semibold">
                <Shield className="w-4 h-4" />
                Demo Account Restriction
              </p>
              <p>The demo account password is shared and cannot be changed. Create a private account to manage your own password.</p>
            </div>
          ) : (
            <form onSubmit={handlePasswordChange} className="space-y-3">
              <div>
                <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1.5 tracking-wider">
                  Current Password
                </label>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    setPasswordError(null);
                    setPasswordSuccess(false);
                  }}
                  disabled={passwordSaving}
                  className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition-colors disabled:opacity-50"
                  placeholder="Enter current password"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1.5 tracking-wider">
                  New Password
                </label>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    setPasswordError(null);
                    setPasswordSuccess(false);
                  }}
                  disabled={passwordSaving}
                  className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition-colors disabled:opacity-50"
                  placeholder="Enter new password (min 8 characters)"
                />
              </div>

              <div>
                <label className="block text-[11px] font-mono uppercase text-slate-400 mb-1.5 tracking-wider">
                  Confirm New Password
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    setPasswordError(null);
                    setPasswordSuccess(false);
                  }}
                  disabled={passwordSaving}
                  className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/[0.08] text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 transition-colors disabled:opacity-50"
                  placeholder="Confirm new password"
                />
              </div>

              {passwordError && (
                <div className="flex items-center gap-2 text-[11px] text-red-400">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  {passwordError}
                </div>
              )}

              {passwordSuccess && (
                <div className="flex items-center gap-2 text-[11px] text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  Password changed successfully
                </div>
              )}

              <button
                type="submit"
                disabled={passwordSaving}
                className="w-full py-2.5 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-2 bg-gradient-to-r from-cyan-400 to-emerald-400 hover:brightness-110 text-[#060A12] font-bold disabled:opacity-40 disabled:cursor-not-allowed shadow-md shadow-cyan-500/20"
              >
                {passwordSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Updating Password...
                  </>
                ) : (
                  'Update Password'
                )}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Compact Eco-Tips */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#091120]/85 border border-white/[0.08] backdrop-blur-2xl shadow-glass space-y-4">
        <div className="flex items-center gap-2">
          <Leaf className="w-4 h-4 text-emerald-400" />
          <h2 className="font-heading font-extrabold text-base text-white tracking-tight">
            Quick Eco-Tips
          </h2>
        </div>
        <p className="text-[11px] text-slate-400 font-mono">
          General sustainability guidance for every account.
        </p>
        {ecoTips.length === 0 ? (
          <p className="text-xs text-slate-400">Eco-tips are loading — check the Eco-Tips tab for the full library.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {ecoTips.map((tip) => (
              <div key={tip.id} className="p-4 rounded-2xl bg-[#060D1A]/80 border border-white/[0.06] space-y-2">
                <span className="text-[10px] font-mono uppercase bg-cyan-500/10 text-cyan-300 px-2 py-0.5 rounded-full border border-cyan-500/25 capitalize font-bold">
                  {tip.category}
                </span>
                <h4 className="font-heading font-bold text-sm text-white leading-snug">{tip.title}</h4>
                <p className="text-[11px] text-slate-400 leading-relaxed line-clamp-3">{tip.description}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
