'use client';

import { useRef, useState } from 'react';
import { useFloorPlanStore } from '@/store/floorPlanStore';
import { Moon, Sun, Building2, FileDown, FileUp, FileJson, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useTheme } from 'next-themes';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function Header() {
  const { planName, setPlanName, rooms, complianceReport, costEstimate, loadPlan } =
    useFloorPlanStore();
  const { theme, setTheme } = useTheme();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isExporting, setIsExporting] = useState(false);

  const handleExportPDF = async () => {
    if (rooms.length === 0) return;
    setIsExporting(true);
    try {
      const res = await fetch('/api/export/pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rooms,
          planName,
          complianceReport,
          costEstimate,
        }),
      });

      if (!res.ok) throw new Error('Export failed');

      const data = await res.json();

      // Open the HTML in a new window for printing/saving as PDF
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(data.html);
        printWindow.document.close();
        // Auto-trigger print dialog after a short delay
        setTimeout(() => {
          printWindow.print();
        }, 500);
      }
    } catch (error) {
      console.error('PDF export error:', error);
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportJSON = async () => {
    if (rooms.length === 0) return;
    try {
      const res = await fetch('/api/export/json', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rooms,
          planName,
          complianceReport,
          costEstimate,
        }),
      });

      if (!res.ok) throw new Error('Export failed');

      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${planName.replace(/\s+/g, '_')}_floorplan.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('JSON export error:', error);
    }
  };

  const handleImportJSON = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);

        // Support both our export format and simple room arrays
        let importedRooms;
        if (data.rooms && Array.isArray(data.rooms)) {
          // Our format: rooms may have measurements attached, strip them
          importedRooms = data.rooms.map(
            (r: Record<string, unknown> & { width: number; height: number; x: number; y: number }) => ({
              id: (r.id as string) || `room_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
              name: (r.name as string) || 'Room',
              type: (r.type as string) || 'bedroom',
              width: Number(r.width) || 4,
              height: Number(r.height) || 4,
              x: Number(r.x) || 0,
              y: Number(r.y) || 0,
              color: (r.color as string) || '#4F9DDE',
              doors: Array.isArray(r.doors) ? r.doors : [],
              windows: Array.isArray(r.windows) ? r.windows : [],
            })
          );
        } else if (Array.isArray(data)) {
          importedRooms = data;
        }

        if (importedRooms && importedRooms.length > 0) {
          const name = data.planName || file.name.replace(/\.json$/i, '');
          setPlanName(name);
          loadPlan(importedRooms);
        }
      } catch (error) {
        console.error('Import error:', error);
      }
    };
    reader.readAsText(file);

    // Reset input so the same file can be re-imported
    e.target.value = '';
  };

  return (
    <header className="flex items-center h-10 sm:h-10 px-2 sm:px-3 border-b border-border/50 bg-background/80 backdrop-blur-sm">
      <div className="flex items-center gap-1.5 sm:gap-2">
        <div className="w-6 h-6 rounded-md bg-teal-600 flex items-center justify-center flex-shrink-0">
          <Building2 size={14} className="text-white" />
        </div>
        <h1 className="text-xs sm:text-sm font-bold text-foreground tracking-tight">
          ArchPlan AI
        </h1>
        <span className="hidden sm:inline text-[10px] text-muted-foreground bg-muted/30 px-1.5 py-0.5 rounded">
          v1.0
        </span>
      </div>

      <div className="flex-1 flex justify-center">
        <input
          type="text"
          value={planName}
          onChange={(e) => setPlanName(e.target.value)}
          className="bg-transparent text-xs sm:text-sm text-center text-muted-foreground border-none outline-none hover:text-foreground focus:text-foreground transition-colors max-w-[120px] sm:max-w-[200px] w-full"
        />
      </div>

      <div className="flex items-center gap-0.5 sm:gap-1">
        {/* Export/Import Dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-1.5 sm:px-2 gap-1"
              disabled={rooms.length === 0 || isExporting}
            >
              {isExporting ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <FileDown size={14} className="text-muted-foreground" />
              )}
              <span className="hidden sm:inline text-[11px]">Export</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem onClick={handleExportPDF} className="gap-2 cursor-pointer">
              <FileDown size={14} />
              Export as PDF Report
            </DropdownMenuItem>
            <DropdownMenuItem onClick={handleExportJSON} className="gap-2 cursor-pointer">
              <FileJson size={14} />
              Export as JSON
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Import Button */}
        <Button
          variant="ghost"
          size="sm"
          className="h-7 px-1.5 sm:px-2 gap-1"
          onClick={handleImportJSON}
          title="Import floor plan from JSON"
        >
          <FileUp size={14} className="text-muted-foreground" />
          <span className="hidden sm:inline text-[11px]">Import</span>
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          className="hidden"
          onChange={handleFileChange}
        />

        {/* Theme Toggle */}
        <Button
          variant="ghost"
          size="sm"
          className="h-7 w-7 p-0"
          onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        >
          {theme === 'dark' ? (
            <Sun size={14} className="text-muted-foreground" />
          ) : (
            <Moon size={14} className="text-muted-foreground" />
          )}
        </Button>
      </div>
    </header>
  );
}
