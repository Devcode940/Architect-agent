'use client';

import { useFloorPlanStore } from '@/store/floorPlanStore';
import { calculateCost, formatCurrency } from '@/lib/costEngine';
import { calculateRoomMeasurements, calculatePlanMeasurements, formatArea } from '@/lib/measurements';
import { DollarSign, Ruler, Box } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function CostPanel() {
  const { rooms, costEstimate, recalculate } = useFloorPlanStore();

  const estimate = costEstimate || calculateCost(rooms);
  const planMeasurements = calculatePlanMeasurements(rooms);

  if (rooms.length === 0) {
    return (
      <div className="p-3">
        <p className="text-xs text-muted-foreground/60">
          Add rooms to the plan to estimate construction costs.
        </p>
      </div>
    );
  }

  const costPerSqm = planMeasurements.totalArea > 0
    ? Math.round(estimate.total / planMeasurements.totalArea)
    : 0;

  return (
    <div className="p-3 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Cost Estimate
        </h3>
        <Button
          variant="ghost"
          size="sm"
          className="h-6 text-[10px] px-2"
          onClick={recalculate}
        >
          Recalculate
        </Button>
      </div>

      <div className="flex items-center gap-2 bg-muted/30 rounded-md p-2.5">
        <DollarSign size={20} className="text-teal-500" />
        <div>
          <div className="text-[10px] text-muted-foreground">Total Estimated Cost</div>
          <div className="text-xl font-bold text-teal-400">
            {formatCurrency(estimate.total)}
          </div>
        </div>
      </div>

      {/* Measurement-based cost metrics */}
      <div className="grid grid-cols-2 gap-2">
        <div className="bg-muted/30 rounded-md p-2">
          <div className="text-[10px] text-muted-foreground flex items-center gap-1">
            <DollarSign size={10} /> Cost per m²
          </div>
          <div className="text-sm font-bold text-foreground">
            {formatCurrency(costPerSqm)}
          </div>
        </div>
        <div className="bg-muted/30 rounded-md p-2">
          <div className="text-[10px] text-muted-foreground flex items-center gap-1">
            <Ruler size={10} /> Total Area
          </div>
          <div className="text-sm font-bold text-foreground">
            {planMeasurements.totalArea} m²
          </div>
        </div>
        <div className="bg-muted/30 rounded-md p-2">
          <div className="text-[10px] text-muted-foreground flex items-center gap-1">
            <Box size={10} /> Volume
          </div>
          <div className="text-sm font-bold text-foreground">
            {planMeasurements.volume} m³
          </div>
        </div>
        <div className="bg-muted/30 rounded-md p-2">
          <div className="text-[10px] text-muted-foreground flex items-center gap-1">
            <Ruler size={10} /> Perimeter
          </div>
          <div className="text-sm font-bold text-foreground">
            {planMeasurements.totalPerimeter}m
          </div>
        </div>
      </div>

      {/* Room-level cost breakdown */}
      <div className="space-y-1">
        <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
          Room Costs
        </div>
        {rooms.map((room) => {
          const m = calculateRoomMeasurements(room);
          const area = room.width * room.height;
          const costPerSqm = estimate.breakdown.find(b => b.category.includes(room.name));
          return (
            <div key={room.id} className="flex items-center gap-2 text-xs py-0.5">
              <div
                className="w-2.5 h-2.5 rounded-sm flex-shrink-0"
                style={{ backgroundColor: room.color }}
              />
              <span className="text-foreground flex-1 truncate">{room.name}</span>
              <span className="text-muted-foreground text-[10px]">{formatArea(m.area)}</span>
              <span className="text-foreground font-medium tabular-nums">
                {costPerSqm ? formatCurrency(costPerSqm.cost) : '-'}
              </span>
            </div>
          );
        })}
      </div>

      <div className="space-y-1 max-h-[300px] overflow-y-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-border/50">
              <th className="text-left py-1.5 text-muted-foreground font-medium">
                Category
              </th>
              <th className="text-right py-1.5 text-muted-foreground font-medium">
                Cost
              </th>
              <th className="text-right py-1.5 text-muted-foreground font-medium">
                %
              </th>
            </tr>
          </thead>
          <tbody>
            {estimate.breakdown.map((item, i) => (
              <tr
                key={i}
                className="border-b border-border/20 hover:bg-muted/20"
              >
                <td className="py-1.5 text-foreground">{item.category}</td>
                <td className="py-1.5 text-right text-foreground tabular-nums">
                  {formatCurrency(item.cost)}
                </td>
                <td className="py-1.5 text-right text-muted-foreground tabular-nums">
                  {item.percentage}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="text-[10px] text-muted-foreground/60 space-y-0.5">
        <p>Costs are estimates based on average US construction rates.</p>
        <p>Actual costs may vary by location and market conditions.</p>
        <p>Includes 10% contingency buffer.</p>
      </div>
    </div>
  );
}
