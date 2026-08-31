export interface User {
  id: string;
  name: string;
  email: string;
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
  price: number;
  category: string;
  matchedProduct?: string;
  carbonFactor?: number;
  carbonFootprint: number;
  quantityEstimated?: boolean;
  unit?: string;
}

export interface Receipt {
  _id: string;
  id?: string;
  userId: string;
  merchant: string;
  date: string;
  total: number;
  category: string;
  items: ReceiptItem[];
  totalCarbonFootprint: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CarbonFootprintReport {
  totalCO2: number;
  itemBreakdown: Array<{
    name: string;
    normalizedName?: string;
    category: string;
    quantity: number;
    unit?: string;
    matchedProduct?: string;
    carbonFactor?: number;
    matchingConfidence?: number;
    carbonFootprint: number;
  }>;
}

export interface UploadResponse {
  success: boolean;
  message?: string;
  code?: string;
  data?: {
    receipt: Receipt;
    carbonFootprint: CarbonFootprintReport;
    ocr?: {
      merchant: string;
      date: string;
      total: number;
      items: Array<{ name: string; quantity: number; price: number; category: string }>;
      rawText?: string;
      mock?: boolean;
      ocrQuality?: number;
      fieldConfidence?: Record<string, number>;
      receiptValidation?: { isValid: boolean; issues: string[] };
      analytics?: { processingTimeMs: number; wordCount: number };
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

export interface EnvironmentalImpact {
  totalCarbonKg: number;
  averageCarbonKg: number;
  receiptCount: number;
  period: string;
  currentMonthCarbonKg: number;
  carbonScore: {
    score: number;
    level: 'excellent' | 'good' | 'fair' | 'needs_improvement';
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
