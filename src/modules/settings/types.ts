import { DEFAULT_GENERATIVE_MODEL, DEFAULT_FALLBACK_MODELS } from '../../extension/decisions';

export interface DiscoveredModel {
  name: string; // e.g. 'gemini-3.5-flash-lite'
  displayName: string;
  description?: string;
  inputTokenLimit?: number;
  outputTokenLimit?: number;
  family?: 'flash' | 'flash-lite' | 'pro' | 'preview' | 'other';
}

export const DEFAULT_KNOWN_MODELS: DiscoveredModel[] = [
  { name: 'gemini-3.5-flash-lite', displayName: 'Gemini 3.5 Flash-Lite', family: 'flash-lite', description: 'Fast, cost-effective default fallback model' },
  { name: 'gemini-3.8-flash', displayName: 'Gemini 3.8 Flash', family: 'flash', description: 'Latest full Flash multimodal model' },
  { name: 'gemini-3.6-flash', displayName: 'Gemini 3.6 Flash', family: 'flash', description: 'High-quality standard Flash model' },
  { name: 'gemini-2.5-flash-lite', displayName: 'Gemini 2.5 Flash-Lite', family: 'flash-lite', description: 'Legacy lightweight model (existing 2.5 keys)' }
];

export interface AppGlobalSettings {
  // AI & Companion
  geminiApiKey: string;
  geminiModel: string; // Primary model ID
  geminiFallbackModels: string[]; // Ordered fallback models to try if primary fails
  discoveredModels: DiscoveredModel[]; // Discovered/cached available models
  braveApiKey: string;
  autoClassify: boolean;
  useDecisionFastPath: boolean;
  decisionConfidenceThreshold: number;

  // General Preferences
  openInNewTab: boolean;
  defaultSort: string;
}

export const DEFAULT_GLOBAL_SETTINGS: AppGlobalSettings = {
  geminiApiKey: '',
  geminiModel: DEFAULT_GENERATIVE_MODEL,
  geminiFallbackModels: [...DEFAULT_FALLBACK_MODELS],
  discoveredModels: [...DEFAULT_KNOWN_MODELS],
  braveApiKey: '',
  autoClassify: true,
  useDecisionFastPath: true,
  decisionConfidenceThreshold: 0.75,
  openInNewTab: true,
  defaultSort: 'dateAdded-desc'
};
