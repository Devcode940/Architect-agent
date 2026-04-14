import { create } from 'zustand';
import { ChatMessage, FloorPlan, ComplianceReport, CostEstimate } from '@/types';

interface ChatState {
  messages: ChatMessage[];
  isLoading: boolean;

  addMessage: (message: ChatMessage) => void;
  setLoading: (loading: boolean) => void;
  clearMessages: () => void;
}

export const useChatStore = create<ChatState>((set) => ({
  messages: [
    {
      id: 'welcome',
      role: 'assistant',
      content:
        'Welcome to **ArchPlan AI**! I\'m your architectural planning assistant. Tell me what you\'d like to build, and I\'ll help you create a floor plan.\n\nYou can say things like:\n- "Design a 3-bedroom house with 2 bathrooms"\n- "Create a modern office layout"\n- "Generate a floor plan for a small apartment"\n\nOr use the quick action buttons below to get started!',
      timestamp: Date.now(),
    },
  ],
  isLoading: false,

  addMessage: (message) =>
    set((state) => ({ messages: [...state.messages, message] })),

  setLoading: (loading) => set({ isLoading: loading }),

  clearMessages: () =>
    set({
      messages: [
        {
          id: 'welcome',
          role: 'assistant',
          content:
            'Chat cleared. How can I help you with your architectural planning?',
          timestamp: Date.now(),
        },
      ],
    }),
}));
