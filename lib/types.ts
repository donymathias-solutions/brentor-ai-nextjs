// Tipos compartilhados do Brentor.ai

export interface Company {
  name: string;
  sector?: string;
  region?: string;
  employees?: string;
  revenue?: string | { na: true };
  marketShare?: number | { na: true };
  growth?: number | { na: true };
  nps?: number | { na: true };
  score?: number;
  known?: boolean;
  strengths?: string[];
  weaknesses?: string[];
  opportunities?: string[];
  threats?: string[];
  clients?: string | { na: true };
  products?: string | { na: true };
  sources?: string[];
  sparse?: boolean;
}

export interface AnalysisRequest {
  companyName: string;
  context?: string;
  relation?: 'cliente' | 'fornecedor' | 'concorrente' | 'outra';
  model?: 'fast' | 'standard' | 'advanced';
}

export interface ComparisonRequest {
  companies: string[];
  reason?: string;
  model?: 'fast' | 'standard' | 'advanced';
}

export interface ChatRequest {
  message: string;
  plan?: 'free' | 'silver' | 'gold' | 'diamond';
  context?: Record<string, any>;
}

export interface DisplayRequest {
  content: string;
  format?: 'slides' | 'dashboard' | 'report' | 'onepager';
  title?: string;
  model?: 'fast' | 'standard' | 'advanced';
}

export interface FocusRequest {
  file?: Buffer;
  text?: string;
  type?: 'document' | 'email' | 'meeting';
  model?: 'fast' | 'standard' | 'advanced';
}

export interface SolveRequest {
  problem: string;
  context?: string;
  model?: 'fast' | 'standard' | 'advanced';
}

export interface MyNewsRequest {
  topics: string[];
  limit?: number;
}

export interface ReadNewsRequest {
  url: string;
}
