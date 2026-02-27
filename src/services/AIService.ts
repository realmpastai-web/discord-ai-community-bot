import OpenAI from 'openai';
import { logger } from '../utils/logger';

export interface ModerationResult {
  isToxic: boolean;
  toxicityScore: number;
  categories: {
    hate: number;
    harassment: number;
    selfHarm: number;
    sexual: number;
    violence: number;
  };
  suggestion?: string;
}

export interface AIResponse {
  content: string;
  tokensUsed: number;
}

export class AIService {
  private openai: OpenAI;
  private model: string;

  constructor(apiKey: string, model: string = 'gpt-3.5-turbo') {
    this.openai = new OpenAI({ apiKey });
    this.model = model;
  }

  async moderateMessage(content: string): Promise<ModerationResult> {
    try {
      const response = await this.openai.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: `You are an AI moderation assistant. Analyze the following message and rate its toxicity on a scale of 0-1.
            Return a JSON object with this exact structure:
            {
              "isToxic": boolean,
              "toxicityScore": number (0-1),
              "categories": {
                "hate": number (0-1),
                "harassment": number (0-1),
                "selfHarm": number (0-1),
                "sexual": number (0-1),
                "violence": number (0-1)
              },
              "suggestion": "brief moderation suggestion or null"
            }
            
            Consider: hate speech, harassment, explicit content, threats, spam, and scams.
            Be fair but protective of community safety.`
          },
          {
            role: 'user',
            content: content
          }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.3,
      });

      const result = JSON.parse(response.choices[0].message.content || '{}');
      return {
        isToxic: result.isToxic || false,
        toxicityScore: result.toxicityScore || 0,
        categories: result.categories || {},
        suggestion: result.suggestion,
      };
    } catch (error) {
      logger.error('AI moderation error:', error);
      // Fail open - don't block if AI fails
      return {
        isToxic: false,
        toxicityScore: 0,
        categories: { hate: 0, harassment: 0, selfHarm: 0, sexual: 0, violence: 0 },
      };
    }
  }

  async generateWelcomeMessage(serverName: string, userName: string): Promise<AIResponse> {
    try {
      const response = await this.openai.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are a friendly community assistant. Generate a warm, personalized welcome message.'
          },
          {
            role: 'user',
            content: `Generate a welcoming message for ${userName} joining ${serverName}. Keep it under 200 characters, friendly but professional.`
          }
        ],
        max_tokens: 100,
        temperature: 0.7,
      });

      return {
        content: response.choices[0].message.content || 'Welcome!',
        tokensUsed: response.usage?.total_tokens || 0,
      };
    } catch (error) {
      logger.error('AI welcome message error:', error);
      return { content: `Welcome to ${serverName}, ${userName}!`, tokensUsed: 0 };
    }
  }

  async generateCommunityInsight(activityData: string): Promise<AIResponse> {
    try {
      const response = await this.openai.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: 'You are a community analytics expert. Provide brief, actionable insights about community health.'
          },
          {
            role: 'user',
            content: `Analyze this community activity data and provide 2-3 actionable suggestions:
            ${activityData}`
          }
        ],
        max_tokens: 200,
        temperature: 0.5,
      });

      return {
        content: response.choices[0].message.content || 'No insights available.',
        tokensUsed: response.usage?.total_tokens || 0,
      };
    } catch (error) {
      logger.error('AI insight error:', error);
      return { content: 'Unable to generate insights at this time.', tokensUsed: 0 };
    }
  }

  async answerCommunityQuestion(question: string, context: string): Promise<AIResponse> {
    try {
      const response = await this.openai.chat.completions.create({
        model: this.model,
        messages: [
          {
            role: 'system',
            content: `You are a helpful community assistant. Answer questions based on the provided context.
            Be concise, accurate, and friendly. If you don't know the answer, say so politely.`
          },
          {
            role: 'user',
            content: `Context: ${context}\n\nQuestion: ${question}`
          }
        ],
        max_tokens: 300,
        temperature: 0.5,
      });

      return {
        content: response.choices[0].message.content || 'I\'m not sure how to answer that.',
        tokensUsed: response.usage?.total_tokens || 0,
      };
    } catch (error) {
      logger.error('AI Q&A error:', error);
      return { content: 'Sorry, I\'m having trouble answering right now.', tokensUsed: 0 };
    }
  }
}
