import React, { useState } from 'react';
import { receiptsApi, ApiError } from '../services/api';
import { UploadResponse } from '../types';
import { Upload, FileImage, CheckCircle, AlertCircle, Loader2, Sparkles } from 'lucide-react';

export const UploadTab: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<UploadResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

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
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setUploading(true);
    setError(null);
    setResult(null);

    try {
      const res = await receiptsApi.upload(selectedFile);
      setResult(res);
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'An error occurred during receipt upload';
      setError(msg);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Title */}
      <div className="p-6 rounded-2xl bg-[#0F1D2E] border border-[#8FA6BC]/20">
        <span className="text-xs font-mono uppercase text-[#4CD9E0] tracking-wider">
          OCR Image Recognition & Carbon Factor Calculation
        </span>
        <h1 className="text-2xl font-bold font-[#Space_Grotesk] text-[#E9F1F7] mt-1">
          Upload Grocery Receipt
        </h1>
        <p className="text-xs text-[#8FA6BC] mt-0.5">
          Upload a receipt image to automatically extract items and calculate your carbon footprint.
        </p>
      </div>

      {/* Upload Drag & Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleFileDrop}
        className={`p-8 rounded-2xl border-2 border-dashed transition-all text-center flex flex-col items-center justify-center min-h-[220px] ${
          dragOver
            ? 'border-[#4CD9E0] bg-[#4CD9E0]/5'
            : 'border-[#8FA6BC]/25 hover:border-[#4CD9E0]/50 bg-[#0F1D2E]'
        }`}
      >
        <input
          type="file"
          id="receipt-image-input"
          accept="image/jpeg,image/jpg,image/png"
          onChange={handleFileSelect}
          className="hidden"
        />

        {selectedFile ? (
          <div className="space-y-3">
            <FileImage className="w-12 h-12 text-[#4CD9E0] mx-auto" />
            <div>
              <p className="text-sm font-semibold text-[#E9F1F7]">{selectedFile.name}</p>
              <p className="text-xs text-[#8FA6BC]">{(selectedFile.size / 1024).toFixed(1)} KB</p>
            </div>
            <label
              htmlFor="receipt-image-input"
              className="text-xs text-[#4CD9E0] hover:underline cursor-pointer inline-block"
            >
              Choose a different image
            </label>
          </div>
        ) : (
          <label htmlFor="receipt-image-input" className="cursor-pointer space-y-3 block">
            <div className="w-14 h-14 rounded-2xl bg-[#0D1826] border border-[#8FA6BC]/20 flex items-center justify-center text-[#4CD9E0] mx-auto">
              <Upload className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[#E9F1F7]">Drag and drop your receipt image here</p>
              <p className="text-xs text-[#8FA6BC] mt-1">Supports JPG, JPEG, PNG up to 5MB</p>
            </div>
          </label>
        )}
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Process Button */}
      {selectedFile && !result && (
        <button
          onClick={handleUpload}
          disabled={uploading}
          className="w-full py-3.5 rounded-xl bg-[#4CD9E0] hover:bg-[#3ec4cb] disabled:opacity-50 text-[#0A121C] font-bold text-sm transition-all flex items-center justify-center gap-2 shadow-xl shadow-[#4CD9E0]/15"
        >
          {uploading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Running OCR & Carbon Calculation...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5" />
              <span>Process Receipt with OCR</span>
            </>
          )}
        </button>
      )}

      {/* OCR Result Display */}
      {result && result.data && (
        <div className="space-y-6 animate-fade-in">
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm flex items-center gap-2">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>Receipt processed and saved successfully!</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Extracted Details */}
            <div className="p-6 rounded-2xl bg-[#0F1D2E] border border-[#8FA6BC]/20 space-y-4">
              <h3 className="text-sm font-semibold font-[#Space_Grotesk] text-[#E9F1F7]">
                OCR Extracted Information
              </h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-[#8FA6BC]/10">
                  <span className="text-[#8FA6BC]">Merchant</span>
                  <span className="text-[#E9F1F7] font-semibold">{result.data.ocr?.merchant || result.data.receipt.merchant}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#8FA6BC]/10">
                  <span className="text-[#8FA6BC]">Date</span>
                  <span className="text-[#E9F1F7] font-mono">{new Date(result.data.receipt.date).toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#8FA6BC]/10">
                  <span className="text-[#8FA6BC]">Total Cost</span>
                  <span className="text-[#E9F1F7] font-mono font-bold">${result.data.receipt.total.toFixed(2)}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#8FA6BC]/10">
                  <span className="text-[#8FA6BC]">OCR Quality Score</span>
                  <span className="text-[#4CD9E0] font-mono">{((result.data.ocr?.ocrQuality || 0.85) * 100).toFixed(0)}%</span>
                </div>
              </div>
            </div>

            {/* Carbon Footprint Report */}
            <div className="p-6 rounded-2xl bg-[#0F1D2E] border border-[#8FA6BC]/20 space-y-4">
              <h3 className="text-sm font-semibold font-[#Space_Grotesk] text-[#E9F1F7]">
                Carbon Footprint Summary
              </h3>
              <div className="p-4 rounded-xl bg-[#0D1826] border border-[#8FA6BC]/10 text-center">
                <div className="text-3xl font-bold font-mono text-[#4CD9E0]">
                  {result.data.carbonFootprint.totalCO2} <span className="text-sm font-normal text-[#8FA6BC]">kg CO₂e</span>
                </div>
                <p className="text-xs text-[#8FA6BC] mt-1">Total emissions for this receipt</p>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-[#8FA6BC]">Item Breakdown</span>
                <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1">
                  {result.data.carbonFootprint.itemBreakdown.map((item, idx) => (
                    <div key={idx} className="p-2 rounded-lg bg-[#0D1826] text-xs flex justify-between items-center">
                      <div>
                        <div className="font-medium text-[#E9F1F7]">{item.name}</div>
                        <div className="text-[10px] text-[#8FA6BC] capitalize">{item.category} • qty: {item.quantity}</div>
                      </div>
                      <div className="font-mono text-[#FF9F1C] font-semibold">{item.carbonFootprint} kg</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
