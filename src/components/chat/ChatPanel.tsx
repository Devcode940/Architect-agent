'use client';

import { useRef, useEffect, useCallback } from 'react';
import { ChatMessage } from './ChatMessage';
import { ChatInput } from './ChatInput';
import { useChatStore } from '@/store/chatStore';
import { useFloorPlanStore } from '@/store/floorPlanStore';
import { ChatMessage as ChatMessageType, Room } from '@/types';
import { Loader2 } from 'lucide-react';

function parseFloorPlanFromResponse(content: string): Room[] | null {
  try {
    const jsonMatch = content.match(/```json\s*([\s\S]*?)```/);
    if (!jsonMatch) return null;

    const parsed = JSON.parse(jsonMatch[1]);
    if (parsed.type === 'floor_plan' && parsed.data?.rooms) {
      return parsed.data.rooms.map((room: Record<string, unknown>) => ({
        id: (room.id as string) || `room_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name: (room.name as string) || 'Room',
        type: (room.type as Room['type']) || 'bedroom',
        width: Number(room.width) || 4,
        height: Number(room.height) || 4,
        x: Number(room.x) || 0,
        y: Number(room.y) || 0,
        color: (room.color as string) || '#4F9DDE',
        doors: Array.isArray(room.doors) ? room.doors : [],
        windows: Array.isArray(room.windows) ? room.windows : [],
      }));
    }
  } catch (e) {
    console.error('Failed to parse floor plan from response:', e);
  }
  return null;
}

export function ChatPanel() {
  const { messages, isLoading, addMessage, setLoading } = useChatStore();
  const { loadPlan } = useFloorPlanStore();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSend = useCallback(
    async (message: string) => {
      const userMsg: ChatMessageType = {
        id: `user_${Date.now()}`,
        role: 'user',
        content: message,
        timestamp: Date.now(),
      };
      addMessage(userMsg);
      setLoading(true);

      try {
        const history = messages
          .filter((m) => m.id !== 'welcome')
          .map((m) => ({
            role: m.role,
            content: m.content,
          }));

        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message, history }),
        });

        if (!res.ok) {
          throw new Error('Failed to get response');
        }

        const data = await res.json();
        const aiContent = data.response || 'Sorry, I could not generate a response.';

        // Check if the response contains a floor plan
        const rooms = parseFloorPlanFromResponse(aiContent);
        if (rooms && rooms.length > 0) {
          loadPlan(rooms);
        }

        const assistantMsg: ChatMessageType = {
          id: `assistant_${Date.now()}`,
          role: 'assistant',
          content: aiContent,
          timestamp: Date.now(),
        };
        addMessage(assistantMsg);
      } catch (error) {
        console.error('Chat error:', error);
        const errorMsg: ChatMessageType = {
          id: `error_${Date.now()}`,
          role: 'assistant',
          content: 'I apologize, but I encountered an error. Please try again.',
          timestamp: Date.now(),
        };
        addMessage(errorMsg);
      } finally {
        setLoading(false);
      }
    },
    [messages, addMessage, setLoading, loadPlan]
  );

  return (
    <div className="flex flex-col h-full bg-background">
      <div className="flex items-center justify-between px-2 sm:px-3 py-2 border-b border-border/50">
        <h2 className="text-xs sm:text-sm font-semibold text-foreground flex items-center gap-1.5 sm:gap-2">
          <div className="w-2 h-2 rounded-full bg-teal-500 animate-pulse" />
          AI Assistant
        </h2>
      </div>
      <div ref={scrollRef} className="flex-1 overflow-y-auto">
        {messages.map((msg) => (
          <ChatMessage key={msg.id} message={msg} />
        ))}
        {isLoading && (
          <div className="flex items-center gap-2 px-3 py-3 text-muted-foreground">
            <Loader2 size={14} className="animate-spin" />
            <span className="text-xs">Thinking...</span>
          </div>
        )}
      </div>
      <ChatInput onSend={handleSend} isLoading={isLoading} />
    </div>
  );
}
