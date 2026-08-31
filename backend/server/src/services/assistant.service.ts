import Receipt from '../models/Receipt';
import { getDashboardSummary, getDashboardCategories } from './receipt.service';
import { getEnvironmentalImpact } from './carbon-score.service';
import { getRecommendations } from './recommendation.service';

export interface AssistantResponse {
  message: string;
  intent:
    | 'monthly_carbon'
    | 'total_carbon'
    | 'carbon_score'
    | 'top_category'
    | 'receipt_count'
    | 'reduction_advice'
    | 'greeting'
    | 'unknown';
  data?: Record<string, unknown>;
}

/**
 * Handles natural language chatbot requests deterministically using actual user MongoDB data.
 */
export async function processAssistantMessage(
  userId: string,
  message: string
): Promise<AssistantResponse> {
  const query = message.toLowerCase().trim();

  if (!query) {
    return {
      message: 'Please ask a valid question about your carbon footprint.',
      intent: 'unknown',
    };
  }

  // Greeting check
  if (query === 'hi' || query === 'hello' || query === 'hey' || query.includes('help')) {
    return {
      message:
        'Hello! I am your Carbon Tracker AI assistant. Ask me about your monthly carbon footprint, total emissions, carbon score, top category, receipt count, or recommendations to reduce emissions.',
      intent: 'greeting',
      data: {
        suggestedQuestions: [
          'What is my carbon footprint this month?',
          'What is my total carbon footprint?',
          'What is my carbon score?',
          'Which category produces the most emissions?',
          'How many receipts did I upload?',
          'How can I reduce my carbon footprint?',
        ],
      },
    };
  }

  // Monthly carbon intent
  if (
    query.includes('this month') ||
    query.includes('monthly') ||
    query.includes('current month') ||
    query.includes('footprint this month')
  ) {
    const summary = await getDashboardSummary(userId);
    return {
      message: `Your carbon footprint for the current month is ${summary.currentMonthCarbon} kg CO2e across ${summary.totalReceipts} receipt(s).`,
      intent: 'monthly_carbon',
      data: {
        currentMonthCarbon: summary.currentMonthCarbon,
        previousMonthCarbon: summary.previousMonthCarbon,
        carbonChangePercentage: summary.carbonChangePercentage,
        totalReceipts: summary.totalReceipts,
      },
    };
  }

  // Carbon score intent
  if (query.includes('score') || query.includes('rating') || query.includes('rank')) {
    const impact = await getEnvironmentalImpact(userId);
    const { score, level, explanation } = impact.carbonScore;
    return {
      message: `Your current carbon score is ${score}/100 (${level.toUpperCase()}). ${explanation}`,
      intent: 'carbon_score',
      data: {
        score,
        level,
        explanation,
        totalCarbonKg: impact.totalCarbonKg,
      },
    };
  }

  // Highest / Top category intent
  if (
    query.includes('category') ||
    query.includes('categories') ||
    query.includes('highest') ||
    query.includes('most emission') ||
    query.includes('top emission')
  ) {
    const categories = await getDashboardCategories(userId);
    if (categories.length === 0) {
      return {
        message: 'No receipt item categories found yet. Upload a receipt to analyze emission breakdown.',
        intent: 'top_category',
        data: { topCategory: null, categories: [] },
      };
    }
    const topCategory = categories[0];
    return {
      message: `Your highest emission category is "${topCategory.category}" with ${topCategory.carbonFootprint} kg CO2e in total.`,
      intent: 'top_category',
      data: {
        topCategory,
        categories,
      },
    };
  }

  // Receipt count intent
  if (
    query.includes('how many receipt') ||
    query.includes('receipt count') ||
    query.includes('receipts uploaded') ||
    query.includes('number of receipts')
  ) {
    const totalReceipts = await Receipt.countDocuments({ userId });
    return {
      message: `You have uploaded ${totalReceipts} receipt(s) in total.`,
      intent: 'receipt_count',
      data: { totalReceipts },
    };
  }

  // Total carbon intent
  if (
    query.includes('total carbon') ||
    query.includes('total footprint') ||
    query.includes('overall') ||
    query.includes('all time')
  ) {
    const summary = await getDashboardSummary(userId);
    return {
      message: `Your overall total carbon footprint is ${summary.totalCarbonFootprint} kg CO2e across ${summary.totalReceipts} receipt(s).`,
      intent: 'total_carbon',
      data: {
        totalCarbonFootprint: summary.totalCarbonFootprint,
        totalReceipts: summary.totalReceipts,
        averageCarbonPerReceipt: summary.averageCarbonPerReceipt,
      },
    };
  }

  // Reduction advice / Recommendations intent
  if (
    query.includes('reduce') ||
    query.includes('lower') ||
    query.includes('recommend') ||
    query.includes('tip') ||
    query.includes('advice')
  ) {
    const recs = await getRecommendations(userId);
    const topRec = recs[0];
    return {
      message: `Here is a recommendation: ${topRec.title} - ${topRec.description}`,
      intent: 'reduction_advice',
      data: {
        recommendation: topRec,
        allRecommendations: recs,
      },
    };
  }

  // Fallback for unmatched query
  const defaultSummary = await getDashboardSummary(userId);
  return {
    message: `I analyzed your request. Your current monthly carbon footprint is ${defaultSummary.currentMonthCarbon} kg CO2e across ${defaultSummary.totalReceipts} receipt(s). Ask me specifically about your score, highest category, receipt count, or reduction tips!`,
    intent: 'unknown',
    data: {
      totalReceipts: defaultSummary.totalReceipts,
      currentMonthCarbon: defaultSummary.currentMonthCarbon,
    },
  };
}
