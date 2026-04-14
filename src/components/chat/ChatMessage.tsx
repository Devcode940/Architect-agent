'use client';

import { ChatMessage as ChatMessageType } from '@/types';
import ReactMarkdown from 'react-markdown';
import { Bot, User } from 'lucide-react';

interface ChatMessageProps {
  message: ChatMessageType;
}

export function ChatMessage({ message }: ChatMessageProps) {
  const isAssistant = message.role === 'assistant';

  return (
    <div
      className={`flex gap-2 sm:gap-2.5 px-2 sm:px-3 py-2 ${
        isAssistant ? 'bg-muted/30' : 'bg-transparent'
      }`}
    >
      <div
        className={`flex-shrink-0 w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center mt-0.5 ${
          isAssistant
            ? 'bg-teal-600 text-white'
            : 'bg-zinc-600 text-white'
        }`}
      >
        {isAssistant ? <Bot size={12} /> : <User size={12} />}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-[10px] sm:text-[11px] font-medium text-muted-foreground mb-1">
          {isAssistant ? 'ArchPlan AI' : 'You'}
        </div>
        <div className="prose prose-sm prose-invert max-w-none text-xs sm:text-sm leading-relaxed break-words">
          <ReactMarkdown>{message.content}</ReactMarkdown>
        </div>
      </div>
    </div>
  );
}
