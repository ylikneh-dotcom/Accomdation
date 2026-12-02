import campusAssistantData from '../data/campusAssistant.json';

export interface AssistantResponse {
  text: string;
  amharicText: string;
  action: 'REGISTER' | 'LOGIN' | null;
  matchedIntentId?: string;
}

export interface QuickSuggestion {
  id: string;
  labelEn: string;
  labelAm: string;
  queryEn: string;
  queryAm: string;
}

/**
 * Independent, self-contained AI Campus Assistant Service
 * Does NOT depend on any external APIs or servers.
 * Purely powered by campusAssistant.json.
 */
class AiAssistantService {
  private data = campusAssistantData;

  /**
   * Get metadata regarding the assistant and university
   */
  public getSystemInfo() {
    return this.data.system;
  }

  /**
   * Get quick suggestion topic pills
   */
  public getQuickSuggestions(): QuickSuggestion[] {
    return this.data.quickSuggestions;
  }

  /**
   * Intelligently evaluate user query against campus knowledge base
   */
  public getReply(query: string, language: 'en' | 'am' = 'en'): AssistantResponse {
    const cleanQuery = query.toLowerCase().trim();

    if (!cleanQuery) {
      return {
        text: this.data.defaultResponse.responseEn,
        amharicText: this.data.defaultResponse.responseAm,
        action: (this.data.defaultResponse.action as any) || null
      };
    }

    // Keyword & semantic scoring
    let bestMatchIntent: typeof this.data.intents[0] | null = null;
    let highestScore = 0;

    for (const intent of this.data.intents) {
      let score = 0;
      for (const keyword of intent.keywords) {
        const kwLower = keyword.toLowerCase();
        if (cleanQuery.includes(kwLower)) {
          // Exact or substring match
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
        matchedIntentId: bestMatchIntent.id
      };
    }

    // Fallback response if no specific keyword matches
    return {
      text: this.data.defaultResponse.responseEn,
      amharicText: this.data.defaultResponse.responseAm,
      action: (this.data.defaultResponse.action as any) || null
    };
  }
}

export const aiAssistantService = new AiAssistantService();
