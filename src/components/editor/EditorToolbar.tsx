'use client';

import { useFloorPlanStore } from '@/store/floorPlanStore';
import { createRoom } from '@/lib/roomTypes';
import { RoomType } from '@/types';
import {
  ZoomIn,
  ZoomOut,
  Plus,
  Trash2,
  LayoutGrid,
  FileDown,
  FileJson,
  FileUp,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useRef, useState } from 'react';

const ROOM_TYPES: RoomType[] = [
  'bedroom',
  'kitchen',
  'bathroom',
  'living',
  'dining',
  'office',
  'garage',
  'hallway',
  'laundry',
  'storage',
];

const ROOM_LABELS: Record<RoomType, string> = {
  bedroom: 'Bedroom',
  kitchen: 'Kitchen',
  bathroom: 'Bathroom',
  living: 'Living',
  dining: 'Dining',
  office: 'Office',
  garage: 'Garage',
  hallway: 'Hallway',
  laundry: 'Laundry',
  storage: 'Storage',
};

interface EditorToolbarProps {
  onAddRoom: (type: RoomType) => void;
}

export function EditorToolbar({ onAddRoom }: EditorToolbarProps) {
  const { zoom, setZoom, selectedRoomId, removeRoom, applyAutoLayout, clearPlan, rooms, planName, complianceReport, costEstimate, loadPlan, setPlanName } =
    useFloorPlanStore();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isExporting, setIsExporting] = useState(false);

  const handleExportPDF = async () => {
    if (rooms.length === 0) return;
    setIsExporting(true);
    try {
      const res = await fetch('/api/export/pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rooms, planName, complianceReport, costEstimate }),
      });
      if (!res.ok) throw new Error('Export failed');
      const data = await res.json();
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.write(data.html);
        printWindow.document.close();
        setTimeout(() => { printWindow.print(); }, 500);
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
        body: JSON.stringify({ rooms, planName, complianceReport, costEstimate }),
      });
      if (!res.ok) throw new Error('Export failed');
      const data = await res.json();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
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

  const handleImport = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        let importedRooms;
        if (data.rooms && Array.isArray(data.rooms)) {
          importedRooms = data.rooms.map(
            (r: Record<string, unknown>) => ({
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
    e.target.value = '';
  };

  return (
    <div className="flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-1.5 border-b border-border/50 bg-background/80 backdrop-blur-sm overflow-x-auto">
      <div className="flex items-center gap-0.5 sm:gap-1 flex-shrink-0">
        <Button
          variant="ghost"
          size="sm"
          className="h-7 w-7 p-0"
          onClick={() => setZoom(zoom - 0.1)}
          title="Zoom Out"
        >
          <ZoomOut size={14} />
        </Button>
        <span className="text-[10px] sm:text-[11px] text-muted-foreground w-8 sm:w-10 text-center tabular-nums">
          {Math.round(zoom * 100)}%
        </span>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 w-7 p-0"
          onClick={() => setZoom(zoom + 0.1)}
          title="Zoom In"
        >
          <ZoomIn size={14} />
        </Button>
      </div>

      <div className="h-4 w-px bg-border/50 mx-0.5 sm:mx-1 flex-shrink-0" />

      <Select
        onValueChange={(val) => onAddRoom(val as RoomType)}
      >
        <SelectTrigger className="h-7 w-[110px] sm:w-[130px] text-[10px] sm:text-[11px] flex-shrink-0">
          <Plus size={12} className="mr-1" />
          <SelectValue placeholder="Add Room" />
        </SelectTrigger>
        <SelectContent>
          {ROOM_TYPES.map((type) => (
            <SelectItem key={type} value={type} className="text-xs">
              {ROOM_LABELS[type]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Button
        variant="ghost"
        size="sm"
        className="h-7 text-[10px] sm:text-[11px] gap-1 px-1.5 sm:px-2 flex-shrink-0"
        onClick={applyAutoLayout}
        title="Auto-Layout"
        disabled={rooms.length === 0}
      >
        <LayoutGrid size={12} />
        <span className="hidden sm:inline">Auto Layout</span>
        <span className="sm:hidden">Layout</span>
      </Button>

      {selectedRoomId && (
        <Button
          variant="ghost"
          size="sm"
          className="h-7 text-[10px] sm:text-[11px] gap-1 px-1.5 sm:px-2 text-red-400 hover:text-red-300 hover:bg-red-600/10 flex-shrink-0"
          onClick={() => removeRoom(selectedRoomId)}
          title="Delete Room"
        >
          <Trash2 size={12} />
          <span className="hidden sm:inline">Delete</span>
        </Button>
      )}

      <div className="flex-1 min-w-4" />

      {/* Export/Import buttons */}
      {rooms.length > 0 && (
        <>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="sm"
                className="h-7 text-[10px] sm:text-[11px] gap-1 px-1.5 sm:px-2 flex-shrink-0"
                disabled={isExporting}
              >
                <FileDown size={12} />
                <span className="hidden sm:inline">Export</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleExportPDF} className="gap-2 cursor-pointer text-xs">
                <FileDown size={12} /> PDF Report
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleExportJSON} className="gap-2 cursor-pointer text-xs">
                <FileJson size={12} /> JSON Data
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-[10px] sm:text-[11px] gap-1 px-1.5 sm:px-2 flex-shrink-0"
            onClick={handleImport}
            title="Import JSON"
          >
            <FileUp size={12} />
            <span className="hidden sm:inline">Import</span>
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".json"
            className="hidden"
            onChange={handleFileChange}
          />

          <Button
            variant="ghost"
            size="sm"
            className="h-7 text-[10px] sm:text-[11px] gap-1 px-1.5 sm:px-2 text-muted-foreground flex-shrink-0"
            onClick={clearPlan}
            title="Clear All"
          >
            <Trash2 size={12} />
            <span className="hidden sm:inline">Clear All</span>
          </Button>
        </>
      )}
    </div>
  );
}
