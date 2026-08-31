import React, { useEffect, useState } from 'react';
import { recommendationsApi, ApiError } from '../services/api';
import { Recommendation } from '../types';
import { Lightbulb, ArrowRight, Loader2, AlertCircle, Sparkles } from 'lucide-react';

export const RecommendationsTab: React.FC = () => {
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[350px] gap-3">
        <Loader2 className="w-8 h-8 text-[#4CD9E0] animate-spin" />
        <p className="text-sm text-[#8FA6BC]">Analyzing purchase history for sustainable alternatives...</p>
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
          Configured Carbon Factor Analysis
        </span>
        <h1 className="text-2xl font-bold font-[#Space_Grotesk] text-[#E9F1F7] mt-1">
          Sustainable Shopping Recommendations
        </h1>
        <p className="text-xs text-[#8FA6BC] mt-0.5">
          Deterministic lower-carbon product swaps derived directly from your purchase history and carbon factors.
        </p>
      </div>

      {/* Recommendations Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {recommendations.map((rec) => (
          <div
            key={rec.id}
            className="p-6 rounded-2xl bg-[#0F1D2E] border border-[#8FA6BC]/20 hover:border-[#4CD9E0]/40 transition-all space-y-4 flex flex-col justify-between"
          >
            <div className="space-y-2">
              <div className="flex justify-between items-start">
                <span className="text-[10px] font-mono uppercase bg-[#4CD9E0]/10 text-[#4CD9E0] px-2.5 py-0.5 rounded border border-[#4CD9E0]/20 capitalize">
                  {rec.category}
                </span>
                <span
                  className={`text-[10px] font-mono uppercase px-2 py-0.5 rounded ${
                    rec.impactLevel === 'high'
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : rec.impactLevel === 'medium'
                      ? 'bg-amber-500/15 text-amber-400'
                      : 'bg-blue-500/15 text-blue-400'
                  }`}
                >
                  {rec.impactLevel} impact
                </span>
              </div>

              <h3 className="text-base font-semibold font-[#Space_Grotesk] text-[#E9F1F7] flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-[#FF9F1C] shrink-0" />
                {rec.title}
              </h3>
              <p className="text-xs text-[#8FA6BC] leading-relaxed">{rec.description}</p>
            </div>

            {/* Comparison Metrics */}
            {rec.currentProduct && rec.alternativeProduct && (
              <div className="p-3 rounded-xl bg-[#0D1826] border border-[#8FA6BC]/10 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <div className="text-center">
                    <span className="text-[10px] text-[#8FA6BC] block capitalize">{rec.currentProduct}</span>
                    <span className="font-mono text-red-400 font-bold">{rec.currentFactor} kg</span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#4CD9E0]" />
                  <div className="text-center">
                    <span className="text-[10px] text-[#8FA6BC] block capitalize">{rec.alternativeProduct}</span>
                    <span className="font-mono text-emerald-400 font-bold">{rec.alternativeFactor} kg</span>
                  </div>
                </div>

                {rec.potentialSavingsKgPerUnit && (
                  <div className="pt-2 border-t border-[#8FA6BC]/10 text-center text-xs font-mono text-[#4CD9E0] font-semibold flex items-center justify-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    <span>Potential Savings: {rec.potentialSavingsKgPerUnit} kg CO₂e / unit</span>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
