'use client';

import { useFloorPlanStore } from '@/store/floorPlanStore';
import { checkCompliance } from '@/lib/complianceEngine';
import { calculateRoomMeasurements, calculatePlanMeasurements } from '@/lib/measurements';
import { ShieldCheck, ShieldAlert, ShieldX, Ruler } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function CompliancePanel() {
  const { rooms, complianceReport, recalculate } = useFloorPlanStore();

  const report = complianceReport || checkCompliance(rooms);
  const planMeasurements = calculatePlanMeasurements(rooms);

  if (rooms.length === 0) {
    return (
      <div className="p-3">
        <p className="text-xs text-muted-foreground/60">
          Add rooms to the plan to check building code compliance.
        </p>
      </div>
    );
  }

  const statusIcon = {
    pass: <ShieldCheck size={16} className="text-green-500" />,
    warning: <ShieldAlert size={16} className="text-yellow-500" />,
    fail: <ShieldX size={16} className="text-red-500" />,
  };

  const statusLabel = {
    pass: 'Passed',
    warning: 'Warnings',
    fail: 'Failed',
  };

  const overallColor = {
    pass: 'text-green-500',
    warning: 'text-yellow-500',
    fail: 'text-red-500',
  };

  return (
    <div className="p-3 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Compliance Report
        </h3>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 text-[10px] px-2"
          onClick={recalculate}
        >
          Recheck
        </Button>
      </div>

      <div className="flex items-center gap-2 bg-muted/30 rounded-md p-2.5">
        {statusIcon[report.status]}
        <div>
          <div className="text-sm font-semibold">
            Overall:{' '}
            <span className={overallColor[report.status]}>
              {statusLabel[report.status]}
            </span>
          </div>
          <div className="text-[10px] text-muted-foreground">
            {report.checks.filter((c) => c.status === 'pass').length} passed,{' '}
            {report.checks.filter((c) => c.status === 'warning').length}{' '}
            warnings,{' '}
            {report.checks.filter((c) => c.status === 'fail').length} failed
          </div>
        </div>
      </div>

      {/* Measurement-based compliance metrics */}
      <div className="space-y-1.5">
        <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
          <Ruler size={10} />
          Size Compliance
        </div>
        {rooms.map((room) => {
          const m = calculateRoomMeasurements(room);
          const sizeCheck = report.checks.find(
            (c) => c.rule.includes(room.type) && c.rule.includes('size')
          );
          const statusColor = sizeCheck
            ? sizeCheck.status === 'pass'
              ? 'text-green-500'
              : sizeCheck.status === 'warning'
              ? 'text-yellow-500'
              : 'text-red-500'
            : 'text-muted-foreground';
          return (
            <div key={room.id} className="flex items-center gap-2 text-[11px] py-0.5">
              <div
                className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                style={{ backgroundColor: room.color }}
              />
              <span className="text-foreground flex-1 truncate">{room.name}</span>
              <span className="text-muted-foreground">{m.area}m²</span>
              <span className={`text-[10px] ${statusColor}`}>
                {sizeCheck ? (sizeCheck.status === 'pass' ? 'OK' : sizeCheck.status === 'warning' ? 'WARN' : 'FAIL') : '-'}
              </span>
            </div>
          );
        })}
      </div>

      {/* Plan-level measurement metrics */}
      <div className="grid grid-cols-2 gap-2">
        <div className="bg-muted/30 rounded-md p-2">
          <div className="text-[10px] text-muted-foreground">Wall/Floor Ratio</div>
          <div className="text-xs font-semibold">{planMeasurements.wallToFloorRatio}</div>
        </div>
        <div className="bg-muted/30 rounded-md p-2">
          <div className="text-[10px] text-muted-foreground">Largest Room</div>
          <div className="text-[11px] font-semibold truncate">
            {planMeasurements.largestRoom?.name} ({planMeasurements.largestRoom?.area}m²)
          </div>
        </div>
      </div>

      <div className="space-y-1.5 max-h-[400px] overflow-y-auto">
        {report.checks.map((check, i) => (
          <div
            key={i}
            className={`rounded-md p-2 text-xs border ${
              check.status === 'pass'
                ? 'border-green-500/20 bg-green-500/5'
                : check.status === 'warning'
                ? 'border-yellow-500/20 bg-yellow-500/5'
                : 'border-red-500/20 bg-red-500/5'
            }`}
          >
            <div className="flex items-start gap-1.5">
              <div className="flex-shrink-0 mt-0.5">
                {statusIcon[check.status]}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-foreground">
                  {check.rule}
                </div>
                <div className="text-muted-foreground mt-0.5">
                  {check.message}
                </div>
                {check.details && (
                  <div className="text-muted-foreground/70 mt-0.5 text-[10px]">
                    {check.details}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
