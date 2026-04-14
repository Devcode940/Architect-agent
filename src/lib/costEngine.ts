import { Room, CostEstimate, CostBreakdown } from '@/types';
import { ROOM_COST_PER_SQM } from './roomTypes';

export function calculateCost(rooms: Room[]): CostEstimate {
  const breakdown: CostBreakdown[] = [];
  let subtotal = 0;

  // Room construction costs
  for (const room of rooms) {
    const area = room.width * room.height;
    const costPerSqm = ROOM_COST_PER_SQM[room.type] || 1000;
    const cost = Math.round(area * costPerSqm);
    breakdown.push({
      category: `${room.name} (${room.type})`,
      cost,
      percentage: 0, // calculated later
    });
    subtotal += cost;
  }

  // Total footprint
  const totalArea = rooms.reduce((sum, r) => sum + r.width * r.height, 0);

  // Foundation
  const foundation = Math.round(totalArea * 45);
  breakdown.push({ category: 'Foundation', cost: foundation, percentage: 0 });
  subtotal += foundation;

  // Roof
  const roof = Math.round(totalArea * 60);
  breakdown.push({ category: 'Roofing', cost: roof, percentage: 0 });
  subtotal += roof;

  // Electrical
  const electrical = Math.round(totalArea * 35);
  breakdown.push({ category: 'Electrical', cost: electrical, percentage: 0 });
  subtotal += electrical;

  // Plumbing (kitchens + bathrooms)
  const plumbingRooms = rooms.filter((r) => r.type === 'kitchen' || r.type === 'bathroom');
  const plumbingArea = plumbingRooms.reduce((sum, r) => sum + r.width * r.height, 0);
  const plumbing = Math.round(plumbingArea * 50);
  breakdown.push({ category: 'Plumbing', cost: plumbing, percentage: 0 });
  subtotal += plumbing;

  // Permits (3%)
  const permits = Math.round(subtotal * 0.03);
  breakdown.push({ category: 'Permits & Fees', cost: permits, percentage: 0 });
  subtotal += permits;

  // Contingency (10%)
  const contingency = Math.round(subtotal * 0.1);
  breakdown.push({ category: 'Contingency (10%)', cost: contingency, percentage: 0 });
  subtotal += contingency;

  // Calculate percentages
  const total = subtotal;
  for (const item of breakdown) {
    item.percentage = Math.round((item.cost / total) * 1000) / 10;
  }

  return {
    total,
    currency: 'USD',
    breakdown,
  };
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}
