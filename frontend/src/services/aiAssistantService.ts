import campusAssistantData from '../data/campusAssistant.json';

export interface AssistantResponse {
  text: string;
  amharicText: string;
  effectiveLanguage?: 'en' | 'am';
  action: 'REGISTER' | 'LOGIN' | null;
  matchedIntentId?: string;
  confidence?: number;
  model?: string;
  poweredBy?: 'PYTHON_ML' | 'LOCAL_FALLBACK';
  responseTimeMs?: number;
}

export interface QuickSuggestion {
  id: string;
  labelEn: string;
  labelAm: string;
  queryEn: string;
  queryAm: string;
}

export interface MlMaintenancePrediction {
  id: string;
  block: string;
  blockAm?: string;
  systemEn: string;
  systemAm: string;
  risk: number;
  riskLevel: 'HIGH' | 'MEDIUM' | 'LOW';
  confidence?: number;
  category: string;
  analysisEn: string;
  analysisAm: string;
  recommendationEn: string;
  recommendationAm: string;
}

const BACKEND_API = 'http://localhost:5000';
const DIRECT_PYTHON_ML_API = 'http://127.0.0.1:8000';

/**
 * Hybrid Campus AI Service:
 * Primary inference runs against live Python 3.12 + scikit-learn ML models
 * (via Node Backend :5000 or direct FastAPI :8000), with offline local fallback.
 */
class AiAssistantService {
  private data = campusAssistantData;

  public getSystemInfo() {
    return this.data.system;
  }

  public getQuickSuggestions(): QuickSuggestion[] {
    return this.data.quickSuggestions;
  }

  /**
   * Call real Python scikit-learn NLP model for natural-language understanding
   */
  public async queryMlAssistant(
    query: string,
    language: 'en' | 'am' = 'en',
    context?: Record<string, unknown>
  ): Promise<AssistantResponse> {
    const endpoints = [`${BACKEND_API}/api/ai/chat`, `${DIRECT_PYTHON_ML_API}/api/ml/chat`];

    for (const url of endpoints) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 3500);
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query, language, context }),
          signal: controller.signal,
        });
        clearTimeout(timer);

        if (res.ok) {
          const payload = await res.json();
          if (payload && payload.text && payload.poweredBy !== 'OFFLINE_FALLBACK') {
            const hasEthiopic = /[\u1200-\u137F]/.test(query);
            return {
              text: payload.text,
              amharicText: payload.amharicText || payload.text,
              effectiveLanguage: payload.effectiveLanguage || (hasEthiopic ? 'am' : language),
              action: payload.action ?? null,
              matchedIntentId: payload.intent,
              confidence: payload.confidence,
              model: payload.model,
              poweredBy: 'PYTHON_ML',
              responseTimeMs: payload.responseTimeMs,
            };
          }
        }
      } catch {
        // Try next endpoint
      }
    }

    const hasEthiopic = /[\u1200-\u137F]/.test(query);
    const effectiveLanguage = hasEthiopic ? 'am' : language;
    const fallback = this.getReply(query, effectiveLanguage);
    return { ...fallback, effectiveLanguage, poweredBy: 'LOCAL_FALLBACK' };
  }

  /**
   * Call real Python RandomForest predictive maintenance risk scorer
   */
  public async fetchPredictiveMaintenance(
    dormitories: unknown[],
    complaints: unknown[]
  ): Promise<{ predictions: MlMaintenancePrediction[]; model: string; poweredBy: 'PYTHON_ML' } | null> {
    const endpoints = [
      `${BACKEND_API}/api/ai/predict-maintenance`,
      `${DIRECT_PYTHON_ML_API}/api/ml/predict-maintenance`
    ];

    for (const url of endpoints) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4000);
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dormitories, complaints }),
          signal: controller.signal,
        });
        clearTimeout(timer);
        if (res.ok) {
          const payload = await res.json();
          if (payload && Array.isArray(payload.predictions)) {
            return {
              predictions: payload.predictions,
              model: payload.model || 'RandomForestClassifier',
              poweredBy: 'PYTHON_ML',
            };
          }
        }
      } catch {
        // Try next endpoint
      }
    }
    return null;
  }

  public async fetchMlHealth(): Promise<Record<string, unknown> | null> {
    for (const url of [`${BACKEND_API}/api/ai/health`, `${DIRECT_PYTHON_ML_API}/api/ml/health`]) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 2500);
        const res = await fetch(url, { signal: controller.signal });
        clearTimeout(timer);
        if (res.ok) return await res.json();
      } catch {
        // Try next
      }
    }
    return null;
  }

  public async retrainMlModels(): Promise<Record<string, unknown> | null> {
    for (const url of [`${BACKEND_API}/api/ai/retrain`, `${DIRECT_PYTHON_ML_API}/api/ml/retrain`]) {
      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 6000);
        const res = await fetch(url, { method: 'POST', signal: controller.signal });
        clearTimeout(timer);
        if (res.ok) return await res.json();
      } catch {
        // Try next
      }
    }
    return null;
  }

  /**
   * Offline keyword fallback when local servers are unreachable
   */
  public getReply(query: string, language: 'en' | 'am' = 'en'): AssistantResponse {
    const cleanQuery = query.toLowerCase().trim();

    if (!cleanQuery) {
      return {
        text: this.data.defaultResponse.responseEn,
        amharicText: this.data.defaultResponse.responseAm,
        action: (this.data.defaultResponse.action as any) || null,
        poweredBy: 'LOCAL_FALLBACK'
      };
    }

    let bestMatchIntent: typeof this.data.intents[0] | null = null;
    let highestScore = 0;

    for (const intent of this.data.intents) {
      let score = 0;
      for (const keyword of intent.keywords) {
        const kwLower = keyword.toLowerCase();
        if (cleanQuery.includes(kwLower)) {
          score += kwLower.split(' ').length * 2;
        }
      }

      if (score > highestScore) {
        highestScore = score;
        bestMatchIntent = intent;
      }
    }

    if (bestMatchIntent && highestScore > 0) {
      return {
        text: bestMatchIntent.responseEn,
        amharicText: bestMatchIntent.responseAm,
        action: (bestMatchIntent.action as any) || null,
        matchedIntentId: bestMatchIntent.id,
        poweredBy: 'LOCAL_FALLBACK'
      };
    }

    return {
      text: this.data.defaultResponse.responseEn,
      amharicText: this.data.defaultResponse.responseAm,
      action: (this.data.defaultResponse.action as any) || null,
      poweredBy: 'LOCAL_FALLBACK'
    };
  }
}

export const aiAssistantService = new AiAssistantService();
