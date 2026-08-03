'use client';

import React, { createContext, useContext, useState, useCallback } from 'react';

export interface UserContext {
  companyName?: string;
  sector?: string;
  size?: string;
  region?: string;
  role?: string;
  area?: string;
  challenges?: string;
  differentials?: string;
  filled?: boolean;
}

export interface AnalysisResult {
  type: 'analysis';
  company: {
    name: string;
    sector?: string;
    description?: string;
    score?: number;
  };
}

export interface CompareResult {
  type: 'compare';
  cmp: any;
}

export interface AppContextType {
  userContext: UserContext;
  setUserContext: (context: UserContext) => void;
  currentTool: string;
  setCurrentTool: (tool: string) => void;
  lastResult: AnalysisResult | CompareResult | null;
  setLastResult: (result: any) => void;
  loading: boolean;
  setLoading: (loading: boolean) => void;
  error: string | null;
  setError: (error: string | null) => void;
  chatHistory: Array<{ role: 'user' | 'assistant'; content: string }>;
  addChatMessage: (role: 'user' | 'assistant', content: string) => void;
  clearChat: () => void;
}

const AppCtx = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [userContext, setUserContext] = useState<UserContext>({});
  const [currentTool, setCurrentTool] = useState('');
  const [lastResult, setLastResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [chatHistory, setChatHistory] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([]);

  const addChatMessage = useCallback((role: 'user' | 'assistant', content: string) => {
    setChatHistory((prev) => [...prev.slice(-7), { role, content }]);
  }, []);

  const clearChat = useCallback(() => {
    setChatHistory([]);
  }, []);

  return (
    <AppCtx.Provider
      value={{
        userContext,
        setUserContext,
        currentTool,
        setCurrentTool,
        lastResult,
        setLastResult,
        loading,
        setLoading,
        error,
        setError,
        chatHistory,
        addChatMessage,
        clearChat,
      }}
    >
      {children}
    </AppCtx.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppCtx);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
