'use client';

import { useFloorPlanStore } from '@/store/floorPlanStore';
import { formatCurrency } from '@/lib/costEngine';
import { calculatePlanMeasurements } from '@/lib/measurements';
import {
  Square,
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  DollarSign,
  Layers,
  Ruler,
  Box,
} from 'lucide-react';

export function StatusBar() {
  const { rooms, complianceReport, costEstimate } = useFloorPlanStore();

  const planMeasurements = calculatePlanMeasurements(rooms);
  const complianceStatus = complianceReport?.status || 'pass';
  const estimatedCost = costEstimate?.total || 0;

  const complianceIcon = {
    pass: <ShieldCheck size={10} className="text-green-500" />,
    warning: <ShieldAlert size={10} className="text-yellow-500" />,
    fail: <ShieldX size={10} className="text-red-500" />,
  };

  return (
    <footer className="hidden sm:flex items-center h-6 px-3 border-t border-border/50 bg-background/80 backdrop-blur-sm text-[10px] text-muted-foreground gap-3 sm:gap-4">
      <div className="flex items-center gap-1">
        <Layers size={10} />
        <span>{rooms.length} rooms</span>
      </div>
      <div className="flex items-center gap-1">
        <Square size={10} />
        <span>{planMeasurements.totalArea} sqm</span>
      </div>
      <div className="flex items-center gap-1">
        <Ruler size={10} />
        <span>{planMeasurements.totalPerimeter}m perimeter</span>
      </div>
      <div className="flex items-center gap-1">
        <Box size={10} />
        <span>{planMeasurements.volume} m³</span>
      </div>
      <div className="flex items-center gap-1">
        {complianceIcon[complianceStatus]}
        <span>
          {complianceStatus === 'pass'
            ? 'Passed'
            : complianceStatus === 'warning'
            ? 'Warnings'
            : 'Failed'}
        </span>
      </div>
      {estimatedCost > 0 && (
        <div className="flex items-center gap-1">
          <DollarSign size={10} />
          <span>Est. {formatCurrency(estimatedCost)}</span>
        </div>
      )}
      <div className="flex-1" />
      <span className="hidden md:inline">
        {planMeasurements.footprint.width}x{planMeasurements.footprint.height}m footprint
      </span>
      <span className="hidden md:inline">ArchPlan AI v1.0</span>
    </footer>
  );
}
