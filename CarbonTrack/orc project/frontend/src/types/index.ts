export interface User {
  id: string;
  name: string;
  email: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProfileUpdateResponse {
  success: boolean;
  message?: string;
  user?: User;
}

export interface ChangePasswordResponse {
  success: boolean;
  message?: string;
}

export interface AuthResponse {
  success: boolean;
  message?: string;
  token?: string;
  user?: User;
}

export interface ReceiptItem {
  name: string;
  normalizedName?: string;
  quantity: number;
  quantityEstimated?: boolean;
  unit?: string;
  unitAmount?: number | null;
  price: number;
  category: string;
  matchedProduct?: string;
  carbonFactor?: number | null;
  matchingConfidence?: number;
  carbonFootprint: number | null;
  reviewReason?: string | null;
}

export interface Receipt {
  _id: string;
  id?: string;
  userId: string;
  merchant: string;
  date: string;
  total: number;
  currency?: string;
  category: string;
  items: ReceiptItem[];
  totalCarbonFootprint: number | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CarbonFootprintReport {
  totalCO2: number | null;
  itemBreakdown: Array<{
    name: string;
    normalizedName?: string;
    category: string;
    quantity: number;
    unit?: string;
    unitAmount?: number | null;
    matchedProduct?: string;
    carbonFactor?: number | null;
    matchingConfidence?: number;
    quantityEstimated?: boolean;
    carbonFootprint: number | null;
    reviewReason?: string | null;
  }>;
  knownItemCount?: number;
  reviewItemCount?: number;
}

export interface OcrQuality {
  score?: number;
  level?: string;
  warnings?: string[];
}

export interface UploadResponse {
  success: boolean;
  message?: string;
  code?: string;
  data?: {
    receipt: Receipt;
    carbonFootprint?: CarbonFootprintReport;
    ocr?: {
      merchant: string;
      date: string;
      total: number;
      items: Array<{ name: string; quantity: number; price: number; category: string }>;
      rawText?: string;
      mock?: boolean;
      ocrQuality?: OcrQuality | number;
      fieldConfidence?: Record<string, unknown>;
      receiptValidation?: { is_receipt: boolean; confidence: number; warnings: string[] };
      analytics?: {
        itemCount: number;
        quantityTotal: number;
        receiptCompleteness: number;
        currency: string | null;
        parsedReceiptTotal: number | null;
        totalDetected: boolean;
        qualityScore: number;
        qualityLevel: string;
        validationWarnings: string[];
        extractionSuccess: boolean;
      };
    };
  };
}

export interface DashboardSummary {
  totalReceipts: number;
  totalCarbonFootprint: number;
  averageCarbonPerReceipt: number;
  totalItems: number;
  currentMonthCarbon: number;
  previousMonthCarbon: number;
  carbonChangePercentage: number;
}

export interface DashboardMonthlyBucket {
  month: string;
  carbonFootprint: number;
  receiptCount: number;
}

export interface DashboardCategory {
  category: string;
  carbonFootprint: number;
}

export type CarbonScoreLevel = 'excellent' | 'good' | 'fair' | 'needs_improvement' | 'no_data';

export interface EnvironmentalImpact {
  totalCarbonKg: number;
  averageCarbonKg: number;
  receiptCount: number;
  period: string;
  currentMonthCarbonKg: number;
  carbonScore: {
    score: number | null;
    level: CarbonScoreLevel;
    explanation: string;
    baselineKg: number;
  };
  equivalencies: {
    treeYearsToAbsorb: number;
    kmDrivenByCar: number;
    smartphoneCharges: number;
  };
}

export interface Recommendation {
  id: string;
  category: string;
  title: string;
  description: string;
  impactLevel: 'high' | 'medium' | 'low';
  currentProduct?: string;
  currentFactor?: number;
  alternativeProduct?: string;
  alternativeFactor?: number;
  potentialSavingsKgPerUnit?: number;
  basedOnData?: boolean;
}

export interface EcoTip {
  id: string;
  title: string;
  description: string;
  category: string;
  type?: 'carbon-reduction' | 'sustainable-shopping' | 'lifestyle';
  impactLevel?: 'high' | 'medium' | 'low';
}

export interface AssistantChatResponse {
  message: string;
  intent: string;
  data?: Record<string, unknown>;
}

export interface DatabaseStatus {
  connected: boolean;
  persistent: boolean;
  mode: 'configured' | 'memory' | 'disconnected';
  name: string | null;
}

export interface HealthResponse {
  success: boolean;
  message: string;
  database?: DatabaseStatus;
}
