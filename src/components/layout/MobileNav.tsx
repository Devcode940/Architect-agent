'use client';

import {
  MessageSquare,
  PenLine,
  Box,
  Settings2,
} from 'lucide-react';

export type MobileTab = 'chat' | '2d' | '3d' | 'info';

interface MobileNavProps {
  activeTab: MobileTab;
  onTabChange: (tab: MobileTab) => void;
}

const tabs: { id: MobileTab; label: string; icon: typeof MessageSquare }[] = [
  { id: 'chat', label: 'Chat', icon: MessageSquare },
  { id: '2d', label: '2D Plan', icon: PenLine },
  { id: '3d', label: '3D View', icon: Box },
  { id: 'info', label: 'Info', icon: Settings2 },
];

export function MobileNav({ activeTab, onTabChange }: MobileNavProps) {
  return (
    <nav className="flex items-center justify-around h-14 border-t border-border/50 bg-background/95 backdrop-blur-md safe-area-bottom">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        const Icon = tab.icon;
        return (
          <button
            key={tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`flex flex-col items-center justify-center gap-0.5 flex-1 h-full transition-colors touch-manipulation ${
              isActive
                ? 'text-teal-400'
                : 'text-muted-foreground hover:text-foreground'
            }`}
          >
            <Icon size={18} strokeWidth={isActive ? 2.2 : 1.5} />
            <span className={`text-[10px] ${isActive ? 'font-semibold' : 'font-normal'}`}>
              {tab.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
