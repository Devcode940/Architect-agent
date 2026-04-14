'use client';

import { useState, useRef, useEffect } from 'react';
import { Send, Sparkles, ShieldCheck, DollarSign, Box } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

interface ChatInputProps {
  onSend: (message: string) => void;
  isLoading: boolean;
}

const quickActions = [
  { label: 'Generate Plan', icon: Sparkles, prompt: 'Design a 3-bedroom house with 2 bathrooms, a kitchen, living room, and a home office. Use a modern style with an open layout.' },
  { label: 'Compliance', icon: ShieldCheck, prompt: 'Check the current floor plan for building code compliance. Are there any violations or warnings?' },
  { label: 'Cost', icon: DollarSign, prompt: 'Provide a detailed cost estimate for the current floor plan design.' },
  { label: '3D View', icon: Box, prompt: 'Switch to the 3D visualization tab so I can see a walkthrough of the current plan.' },
];

export function ChatInput({ onSend, isLoading }: ChatInputProps) {
  const [input, setInput] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 120) + 'px';
    }
  }, [input]);

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;
    onSend(trimmed);
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="border-t border-border/50 bg-background/80 backdrop-blur-sm p-2 sm:p-3">
      <div className="flex gap-1 sm:gap-1.5 mb-2 overflow-x-auto pb-0.5 scrollbar-none">
        {quickActions.map((action) => (
          <Button
            key={action.label}
            variant="outline"
            size="sm"
            className="h-7 text-[10px] sm:text-[11px] gap-1 px-2 border-border/50 hover:bg-teal-600/10 hover:border-teal-600/30 hover:text-teal-400 transition-colors flex-shrink-0"
            onClick={() => onSend(action.prompt)}
            disabled={isLoading}
          >
            <action.icon size={12} />
            <span className="hidden sm:inline">{action.label}</span>
            <span className="sm:hidden">{action.label.split(' ')[0]}</span>
          </Button>
        ))}
      </div>
      <div className="flex gap-2 items-end">
        <Textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Describe your floor plan..."
          className="min-h-[36px] max-h-[120px] resize-none text-sm bg-muted/30 border-border/50 focus-visible:ring-teal-600/50"
          rows={1}
          disabled={isLoading}
        />
        <Button
          onClick={handleSend}
          disabled={!input.trim() || isLoading}
          size="sm"
          className="h-9 w-9 p-0 bg-teal-600 hover:bg-teal-700 text-white flex-shrink-0"
        >
          <Send size={14} />
        </Button>
      </div>
    </div>
  );
}
