import React, { useState } from 'react';
import { receiptsApi, ApiError } from '../services/api';
import { UploadResponse, CarbonFootprintReport } from '../types';
import { formatCO2e } from '../utils/format';
import {
  Upload,
  FileImage,
  CheckCircle,
  AlertCircle,
  Loader2,
  Sparkles,
  Zap,
  Tag,
  Calendar,
  Building2,
  Check,
  RefreshCw,
  PlusCircle,
} from 'lucide-react';

function formatMoney(amount: number, currency?: string): string {
  const code = (currency || 'INR').toUpperCase();
  if (code === 'INR') return `₹${Number(amount).toFixed(2)}`;
  if (code === 'EUR') return `€${Number(amount).toFixed(2)}`;
  return `$${Number(amount).toFixed(2)}`;
}

export const UploadTab: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<UploadResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeStep, setActiveStep] = useState<number>(0);
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);

  // Manual Receipt State
  const [manualMerchant, setManualMerchant] = useState('Reliance Fresh');
  const [manualDate, setManualDate] = useState(new Date().toISOString().split('T')[0]);
  const [manualCategory, setManualCategory] = useState('groceries');
  const [manualItems, setManualItems] = useState([
    { name: 'Oat Milk 1L', quantity: 2, price: 130, category: 'dairy' },
    { name: 'Organic Apples 1kg', quantity: 1, price: 180, category: 'groceries' },
  ]);
  const [manualSubmitting, setManualSubmitting] = useState(false);

  // Returns the OCR quality as a percentage (0-100), or null when unavailable.
  const getQualityPercentage = (ocrMeta?: any): number | null => {
    if (!ocrMeta) return null;
    const raw = ocrMeta.ocrQuality;
    let score: number | null = null;
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      score = raw > 1 ? raw : raw * 100;
    } else if (raw && typeof raw === 'object' && typeof raw.score === 'number' && Number.isFinite(raw.score)) {
      score = raw.score > 1 ? raw.score : raw.score * 100;
    } else if (ocrMeta.analytics && typeof ocrMeta.analytics.qualityScore === 'number' && Number.isFinite(ocrMeta.analytics.qualityScore)) {
      const q = ocrMeta.analytics.qualityScore;
      score = q > 1 ? q : q * 100;
    }
    if (score === null || Number.isNaN(score)) return null;
    return Math.max(0, Math.min(100, Math.round(score)));
  };

  const handleFileDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      validateAndSetFile(file);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      validateAndSetFile(file);
    }
  };

  const validateAndSetFile = (file: File) => {
    setError(null);
    setResult(null);

    const validTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!validTypes.includes(file.type)) {
      setError('Invalid file type. Please upload a JPEG or PNG image.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('File is too large. Maximum file size is 5MB.');
      return;
    }

    setSelectedFile(file);
    const objectUrl = URL.createObjectURL(file);
    setFilePreview(objectUrl);
  };

  // Generate a sample synthetic receipt canvas as File
  const handleLoadSampleReceipt = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 800;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // White paper background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Thermal receipt text styling
    ctx.fillStyle = '#111111';
    ctx.font = 'bold 28px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('GREEN GROCER MARKET', 300, 60);

    ctx.font = '16px monospace';
    ctx.fillText('104 Eco Way, Sustainable City', 300, 95);
    ctx.fillText(`DATE: ${new Date().toLocaleDateString()}`, 300, 125);
    ctx.fillText('====================================', 300, 150);

    ctx.textAlign = 'left';
    ctx.font = 'bold 18px monospace';
    ctx.fillText('ITEMS', 60, 185);
    ctx.fillText('PRICE', 480, 185);
    ctx.fillText('------------------------------------', 60, 205);

    const sampleLines = [
      { name: 'OAT MILK 1L', qty: '2x', price: '130.00' },
      { name: 'ORGANIC APPLES 1KG', qty: '1x', price: '180.00' },
      { name: 'WHOLE CHICKEN 1KG', qty: '1x', price: '240.00' },
      { name: 'BASMATI RICE 2KG', qty: '1x', price: '150.00' },
      { name: 'CHEDDAR CHEESE 200G', qty: '1x', price: '120.00' },
    ];

    let y = 240;
    sampleLines.forEach((item) => {
      ctx.font = '16px monospace';
      ctx.fillText(`${item.name} (${item.qty})`, 60, y);
      ctx.fillText(`INR ${item.price}`, 440, y);
      y += 45;
    });

    ctx.fillText('------------------------------------', 60, y);
    y += 40;
    ctx.font = 'bold 22px monospace';
    ctx.fillText('TOTAL:', 60, y);
    ctx.fillText('INR 950.00', 440, y);

    y += 70;
    ctx.textAlign = 'center';
    ctx.font = '14px monospace';
    ctx.fillText('THANK YOU FOR SHOPPING SUSTAINABLY!', 300, y);
    ctx.fillText('*** SAMPLE RECEIPT (DEMO) ***', 300, y + 30);

    canvas.toBlob((blob) => {
      if (blob) {
        const file = new File([blob], 'sample_grocery_receipt.png', { type: 'image/png' });
        validateAndSetFile(file);
      }
    }, 'image/png');
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setUploading(true);
    setError(null);
    setResult(null);
    setActiveStep(1);

    const stepInterval = setInterval(() => {
      setActiveStep((prev) => (prev < 4 ? prev + 1 : prev));
    }, 600);

    try {
      const res = await receiptsApi.upload(selectedFile);
      setResult(res);
      setActiveStep(4);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'An error occurred during receipt upload';
      setError(msg);
      setActiveStep(0);
    } finally {
      clearInterval(stepInterval);
      setUploading(false);
    }
  };

  const handleManualAddRow = () => {
    setManualItems([...manualItems, { name: '', quantity: 1, price: 0, category: 'groceries' }]);
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualMerchant || manualItems.length === 0) return;

    setManualSubmitting(true);
    setError(null);
    try {
      const calculatedTotal = manualItems.reduce((s, i) => s + (i.price || 0) * (i.quantity || 1), 0);
      const res = await receiptsApi.create({
        merchant: manualMerchant,
        date: manualDate,
        total: calculatedTotal || 10,
        category: manualCategory,
        currency: 'INR',
        items: manualItems.map((item) => ({
          name: item.name,
          quantity: item.quantity,
          price: item.price,
          category: item.category,
        })),
      });

      // Display the receipt using the backend's real carbon report (no fabrication).
      if (res.data) {
        const serverReport: CarbonFootprintReport | undefined = res.data.carbonFootprint;
        const report: CarbonFootprintReport = serverReport ?? {
          totalCO2: res.data.receipt.totalCarbonFootprint,
          itemBreakdown: res.data.receipt.items.map((it) => ({
            name: it.name,
            category: it.category,
            quantity: it.quantity,
            unit: it.unit,
            unitAmount: it.unitAmount ?? null,
            carbonFootprint: it.carbonFootprint,
            reviewReason: it.reviewReason ?? null,
          })),
        };
        setResult({
          success: true,
          data: {
            receipt: res.data.receipt,
            carbonFootprint: report,
          },
        });
      }
      setIsManualModalOpen(false);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Failed to create manual receipt');
    } finally {
      setManualSubmitting(false);
    }
  };

  const steps = [
    'Image Upload & Format Validation',
    'OCR Image Pre-processing & Noise Reduction',
    'Tesseract OCR Line Extraction',
    'Carbon Factor Matching & Storage',
  ];

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Title Banner */}
      <div className="p-6 sm:p-8 rounded-3xl bg-[#091120]/85 border border-white/[0.08] backdrop-blur-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 shadow-glass">
        <div>
          <span className="text-[11px] font-mono uppercase bg-cyan-500/10 text-cyan-300 px-3 py-1 rounded-full border border-cyan-500/25 font-semibold tracking-wider">
            Dual Engine: Tesseract OCR + Illustrative Emission Factors
          </span>
          <h1 className="text-2xl sm:text-3xl font-heading font-extrabold text-white mt-2.5 tracking-tight">
            Scan & Parse Receipt
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            Upload an image of your grocery receipt or paper bill to extract items and compute footprint.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button
            onClick={() => setIsManualModalOpen(!isManualModalOpen)}
            className="px-4 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.1] text-xs font-semibold text-white transition-all flex items-center gap-2 active:scale-95"
          >
            <PlusCircle className="w-4 h-4 text-cyan-400" />
            <span>Manual Entry</span>
          </button>
          <button
            onClick={handleLoadSampleReceipt}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500/20 to-emerald-500/20 hover:from-amber-500/30 hover:to-emerald-500/30 border border-amber-500/35 text-xs font-bold text-amber-300 transition-all flex items-center gap-2 shadow-sm shadow-amber-500/10 active:scale-95"
            title="Creates a sample receipt image ready for testing"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            <span>Load Demo Receipt</span>
          </button>
        </div>
      </div>

      {/* Manual Entry Form Collapsible */}
      {isManualModalOpen && (
        <form
          onSubmit={handleManualSubmit}
          className="p-6 sm:p-8 rounded-3xl bg-[#091120]/95 border border-cyan-500/30 space-y-5 animate-fade-in shadow-2xl shadow-black/50"
        >
          <div className="flex justify-between items-center pb-3 border-b border-white/[0.08]">
            <h3 className="font-heading font-extrabold text-base text-white flex items-center gap-2.5">
              <PlusCircle className="w-4 h-4 text-cyan-400" />
              Manual Transaction Entry
            </h3>
            <span className="text-xs text-slate-400 font-mono">For paperless or digital records</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-xs text-slate-400 font-medium block mb-1.5">Store / Merchant</label>
              <input
                type="text"
                value={manualMerchant}
                onChange={(e) => setManualMerchant(e.target.value)}
                className="w-full bg-[#060D1A] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-400 font-medium"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 font-medium block mb-1.5">Receipt Date</label>
              <input
                type="date"
                value={manualDate}
                onChange={(e) => setManualDate(e.target.value)}
                className="w-full bg-[#060D1A] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-400 font-medium"
              />
            </div>
            <div>
              <label className="text-xs text-slate-400 font-medium block mb-1.5">Primary Category</label>
              <select
                value={manualCategory}
                onChange={(e) => setManualCategory(e.target.value)}
                className="w-full bg-[#060D1A] border border-white/[0.1] rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-400 font-medium"
              >
                <option value="groceries">Groceries</option>
                <option value="dairy">Dairy</option>
                <option value="meat">Meat</option>
                <option value="electronics">Electronics</option>
                <option value="beverages">Beverages</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div className="space-y-2.5">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-slate-300">Purchased Line Items</label>
              <button
                type="button"
                onClick={handleManualAddRow}
                className="text-xs text-cyan-400 hover:text-cyan-300 font-medium flex items-center gap-1 transition-colors"
              >
                + Add Another Item
              </button>
            </div>

            {manualItems.map((item, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2.5 items-center">
                <input
                  type="text"
                  placeholder="Item name (e.g. Milk 1L, Rice 1kg)"
                  value={item.name}
                  onChange={(e) => {
                    const clone = [...manualItems];
                    clone[idx].name = e.target.value;
                    setManualItems(clone);
                  }}
                  className="col-span-5 bg-[#060D1A] border border-white/[0.1] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
                <input
                  type="number"
                  min="0.1"
                  step="0.5"
                  placeholder="Qty"
                  value={item.quantity}
                  onChange={(e) => {
                    const clone = [...manualItems];
                    clone[idx].quantity = parseFloat(e.target.value) || 1;
                    setManualItems(clone);
                  }}
                  className="col-span-2 bg-[#060D1A] border border-white/[0.1] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400 font-mono"
                />
                <input
                  type="number"
                  step="0.1"
                  placeholder="Price"
                  value={item.price}
                  onChange={(e) => {
                    const clone = [...manualItems];
                    clone[idx].price = parseFloat(e.target.value) || 0;
                    setManualItems(clone);
                  }}
                  className="col-span-2 bg-[#060D1A] border border-white/[0.1] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400 font-mono"
                />
                <select
                  value={item.category}
                  onChange={(e) => {
                    const clone = [...manualItems];
                    clone[idx].category = e.target.value;
                    setManualItems(clone);
                  }}
                  className="col-span-3 bg-[#060D1A] border border-white/[0.1] rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                >
                  <option value="groceries">Groceries</option>
                  <option value="dairy">Dairy</option>
                  <option value="meat">Meat</option>
                  <option value="beverages">Beverages</option>
                  <option value="electronics">Electronics</option>
                  <option value="other">Other</option>
                </select>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-3 pt-3 border-t border-white/[0.08]">
            <button
              type="button"
              onClick={() => setIsManualModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-white/[0.04] text-xs text-slate-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={manualSubmitting}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-[#060A12] font-bold text-xs shadow-md shadow-cyan-500/20 active:scale-95"
            >
              {manualSubmitting ? 'Calculating...' : 'Calculate & Commit'}
            </button>
          </div>
        </form>
      )}

      {/* Upload Drag & Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleFileDrop}
        className={`p-10 sm:p-12 rounded-3xl border-2 border-dashed transition-all relative overflow-hidden flex flex-col items-center justify-center min-h-[280px] shadow-glass ${
          dragOver
            ? 'border-cyan-400 bg-cyan-500/10 shadow-glow-cyan'
            : 'border-white/[0.12] hover:border-cyan-400/60 bg-[#091120]/80 backdrop-blur-2xl'
        }`}
      >
        <input
          type="file"
          id="receipt-image-input"
          accept="image/jpeg,image/jpg,image/png"
          onChange={handleFileSelect}
          className="hidden"
        />

        {uploading && (
          <div className="absolute inset-0 bg-[#060D1A]/85 backdrop-blur-md flex flex-col items-center justify-center z-20 space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 flex items-center justify-center shadow-glow-cyan">
              <Loader2 className="w-8 h-8 animate-spin" />
            </div>
            <div className="text-center">
              <span className="text-base font-extrabold text-white tracking-tight">Running OCR & Carbon Analysis</span>
              <p className="text-xs text-cyan-300 font-mono mt-1">
                {steps[activeStep] || 'Extracting receipt tokens and matching emission factors...'}
              </p>
            </div>
            {/* Animated laser line */}
            <div className="w-48 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent animate-laser" />
          </div>
        )}

        {selectedFile ? (
          <div className="flex flex-col sm:flex-row items-center gap-6 z-10">
            {filePreview && (
              <div className="w-36 h-48 rounded-2xl overflow-hidden border border-white/[0.15] bg-[#060D1A] shadow-2xl shrink-0 relative group">
                <img
                  src={filePreview}
                  alt="Receipt Preview"
                  className="w-full h-full object-cover object-top"
                />
                <div className="absolute inset-0 bg-cyan-500/15 opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            )}

            <div className="space-y-2.5 text-center sm:text-left">
              <span className="text-[10px] font-mono uppercase bg-emerald-500/15 text-emerald-400 px-2.5 py-0.5 rounded-full border border-emerald-500/30 font-semibold tracking-wider">
                Ready to Process
              </span>
              <h3 className="text-lg font-heading font-extrabold text-white">{selectedFile.name}</h3>
              <p className="text-xs text-slate-400 font-mono">
                Payload: {(selectedFile.size / 1024).toFixed(1)} KB • {selectedFile.type}
              </p>

              <div className="pt-2 flex items-center gap-3 justify-center sm:justify-start">
                <label
                  htmlFor="receipt-image-input"
                  className="text-xs text-cyan-400 hover:text-cyan-300 hover:underline cursor-pointer flex items-center gap-1.5 font-medium"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Choose different image</span>
                </label>
              </div>
            </div>
          </div>
        ) : (
          <label htmlFor="receipt-image-input" className="cursor-pointer space-y-4 text-center block z-10">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-cyan-500/15 to-emerald-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400 mx-auto shadow-glow-cyan hover:scale-110 transition-transform">
              <Upload className="w-7 h-7" />
            </div>
            <div>
              <p className="text-base font-heading font-extrabold text-white">
                Drag & drop receipt image here or <span className="text-cyan-400 hover:underline">browse files</span>
              </p>
              <p className="text-xs text-slate-400 mt-1 font-mono">
                Direct JPG, JPEG, PNG ingestion • Up to 5MB payload limit
              </p>
            </div>
          </label>
        )}
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-2xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs sm:text-sm flex items-center gap-3 animate-fade-in">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Process CTA Button */}
      {selectedFile && !result && (
        <button
          onClick={handleUpload}
          disabled={uploading}
          className="w-full py-4 rounded-2xl bg-gradient-to-r from-cyan-400 via-teal-400 to-emerald-400 hover:brightness-110 disabled:opacity-50 text-[#060A12] font-black text-sm transition-all flex items-center justify-center gap-2.5 shadow-xl shadow-cyan-500/25 active:scale-[0.99]"
        >
          {uploading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin text-[#060A12]" />
              <span>Analyzing receipt tokens with OCR engine...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5 text-[#060A12]" />
              <span>Extract Receipt & Compute Footprint</span>
            </>
          )}
        </button>
      )}

      {/* OCR Result Presentation: Stylized Digital Eco-Receipt */}
      {result && result.data && (
        <div className="space-y-6 animate-fade-in">
          <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs sm:text-sm flex items-center justify-between shadow-glow-emerald">
            <div className="flex items-center gap-2.5">
              <CheckCircle className="w-5 h-5 shrink-0" />
              <span className="font-bold">Receipt parsed and saved to your ledger</span>
            </div>
            <span className="text-xs font-mono font-bold bg-emerald-500/20 px-3 py-1 rounded-lg">
              Saved
            </span>
          </div>

          {result.data.ocr?.mock && (
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs">
              OCR ran in mock mode (Tesseract is not installed). The parsed values below are synthetic test data.
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
            {/* Left Column: Digital Receipt Slip */}
            <div className="md:col-span-6 p-6 sm:p-7 rounded-3xl bg-[#070D19] border border-white/[0.08] space-y-4 shadow-glass font-mono relative">
              <div className="border-b border-dashed border-white/[0.15] pb-4 text-center">
                <span className="text-[10px] uppercase text-cyan-400 font-bold tracking-widest">
                  Digital Receipt
                </span>
                <h3 className="text-xl font-heading font-extrabold text-white mt-1">
                  {result.data.ocr?.merchant || result.data.receipt.merchant}
                </h3>
                <div className="flex items-center justify-center gap-3 text-xs text-slate-400 mt-1">
                  <span>{new Date(result.data.receipt.date).toLocaleDateString()}</span>
                  <span>•</span>
                  <span className="capitalize">{result.data.receipt.category || 'groceries'}</span>
                </div>
              </div>

              {/* Items List */}
              <div className="space-y-2 py-2 max-h-64 overflow-y-auto pr-1">
                {(result.data.carbonFootprint?.itemBreakdown ?? []).map((item, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] flex items-center justify-between text-xs hover:border-white/[0.12] transition-colors"
                  >
                    <div>
                      <div className="font-semibold text-slate-200">{item.name}</div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        qty: {item.quantity}
                        {item.carbonFactor != null ? ` • factor: ${item.carbonFactor} kg/unit` : ''}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-amber-400 font-mono block text-sm">
                        {item.carbonFootprint === null ? 'Review' : `${formatCO2e(item.carbonFootprint)} kg`}
                      </span>
                      <span className="text-[9px] text-slate-400 uppercase font-mono">{item.category}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Totals */}
              <div className="border-t border-dashed border-white/[0.15] pt-4 space-y-2.5 text-xs">
                <div className="flex justify-between text-slate-400 font-mono">
                  <span>Total Financial Spend:</span>
                  <span className="text-white font-bold">
                    {formatMoney(result.data.receipt.total, result.data.receipt.currency)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400 font-mono">
                  <span>OCR Quality Confidence:</span>
                  <span className="text-cyan-400 font-bold">
                    {(() => {
                      const q = getQualityPercentage(result.data.ocr);
                      return q === null ? 'Unavailable' : `${q}%`;
                    })()}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2.5 border-t border-white/[0.1] text-sm">
                  <span className="font-heading font-extrabold text-white">Total Carbon Footprint:</span>
                  <span className="font-mono font-black text-lg text-cyan-400">
                    {result.data.carbonFootprint?.totalCO2 == null
                      ? 'Review needed'
                      : `${formatCO2e(result.data.carbonFootprint.totalCO2)} kg CO₂e`}
                  </span>
                </div>
              </div>
            </div>

            {/* Right Column: Environmental Analysis */}
            <div className="md:col-span-6 p-6 sm:p-7 rounded-3xl bg-[#091120]/80 border border-white/[0.08] backdrop-blur-2xl space-y-5 shadow-glass flex flex-col justify-between">
              <div>
                <h3 className="font-heading font-extrabold text-base text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  Trip Environmental Analysis
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  How this transaction impacts your climate trajectory:
                </p>

                <div className="p-6 rounded-2xl bg-[#060D1A]/80 border border-white/[0.06] mt-4 text-center space-y-1">
                  <span className="text-xs text-slate-400 uppercase font-mono tracking-wider">Transaction Footprint</span>
                  <div className="text-4xl font-extrabold font-mono text-cyan-400 tracking-tight">
                    {result.data.carbonFootprint?.totalCO2 == null
                      ? 'Review needed'
                      : formatCO2e(result.data.carbonFootprint.totalCO2)}{' '}
                    {result.data.carbonFootprint?.totalCO2 != null && (
                      <span className="text-sm font-sans font-normal text-slate-400">kg CO₂e</span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {result.data.carbonFootprint?.itemBreakdown?.length ?? 0} line items parsed and matched
                  </p>
                </div>

                {result.data.carbonFootprint?.totalCO2 != null && (
                  <div className="grid grid-cols-2 gap-3 mt-4">
                    <div className="p-4 rounded-xl bg-[#060D1A]/60 border border-white/[0.06] text-center">
                      <span className="text-[10px] text-slate-400 block font-mono">Car Distance Eq.</span>
                      <span className="font-mono font-bold text-sm text-slate-200">
                        {(result.data.carbonFootprint.totalCO2 / 0.17).toFixed(1)} km
                      </span>
                    </div>
                    <div className="p-4 rounded-xl bg-[#060D1A]/60 border border-white/[0.06] text-center">
                      <span className="text-[10px] text-slate-400 block font-mono">Phone Charges Eq.</span>
                      <span className="font-mono font-bold text-sm text-slate-200">
                        {Math.round(result.data.carbonFootprint.totalCO2 / 0.0082)} cycles
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={() => {
                  setSelectedFile(null);
                  setResult(null);
                  setFilePreview(null);
                }}
                className="w-full py-3.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.1] text-xs font-bold text-white transition-all flex items-center justify-center gap-2 active:scale-95"
              >
                <Upload className="w-4 h-4 text-cyan-400" />
                <span>Upload Another Receipt</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

