import { NextRequest, NextResponse } from 'next/server';
import { Room, ComplianceReport, CostEstimate } from '@/types';
import { calculateRoomMeasurements, calculatePlanMeasurements } from '@/lib/measurements';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { rooms, planName, complianceReport, costEstimate } = body as {
      rooms: Room[];
      planName: string;
      complianceReport: ComplianceReport | null;
      costEstimate: CostEstimate | null;
    };

    if (!rooms || rooms.length === 0) {
      return NextResponse.json(
        { error: 'No rooms in the plan to export' },
        { status: 400 }
      );
    }

    const planMeasurements = calculatePlanMeasurements(rooms);
    const roomMeasurements = rooms.map((r) => ({
      room: r,
      measurements: calculateRoomMeasurements(r),
    }));

    const htmlReport = generateHTMLReport(
      planName,
      rooms,
      roomMeasurements,
      planMeasurements,
      complianceReport,
      costEstimate
    );

    return NextResponse.json({ html: htmlReport, planName });
  } catch (error: unknown) {
    console.error('PDF export error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function generateHTMLReport(
  planName: string,
  rooms: Room[],
  roomMeasurements: { room: Room; measurements: ReturnType<typeof calculateRoomMeasurements> }[],
  planMeasurements: ReturnType<typeof calculatePlanMeasurements>,
  complianceReport: ComplianceReport | null,
  costEstimate: CostEstimate | null
): string {
  const now = new Date().toLocaleString();

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${planName} - Architectural Report</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; color: #1a1a2e; background: #fff; padding: 40px; line-height: 1.6; }
  h1 { font-size: 28px; color: #0d9488; border-bottom: 3px solid #0d9488; padding-bottom: 12px; margin-bottom: 24px; }
  h2 { font-size: 20px; color: #1a1a2e; margin: 28px 0 14px; border-bottom: 1px solid #e5e7eb; padding-bottom: 8px; }
  h3 { font-size: 16px; color: #374151; margin: 18px 0 10px; }
  .meta { color: #6b7280; font-size: 13px; margin-bottom: 24px; }
  .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 12px; margin: 16px 0; }
  .stat-card { background: #f0fdfa; border: 1px solid #ccfbf1; border-radius: 8px; padding: 14px; text-align: center; }
  .stat-card .label { font-size: 11px; color: #6b7280; text-transform: uppercase; letter-spacing: 0.5px; }
  .stat-card .value { font-size: 22px; font-weight: 700; color: #0d9488; margin-top: 4px; }
  .stat-card .unit { font-size: 12px; color: #6b7280; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0; font-size: 13px; }
  th { background: #f0fdfa; color: #0d9488; text-align: left; padding: 10px 12px; font-weight: 600; border-bottom: 2px solid #ccfbf1; }
  td { padding: 8px 12px; border-bottom: 1px solid #e5e7eb; }
  tr:hover { background: #f9fafb; }
  .compliance-item { padding: 8px 12px; border-radius: 6px; margin: 6px 0; font-size: 13px; }
  .compliance-pass { background: #f0fdf4; border-left: 4px solid #22c55e; }
  .compliance-warning { background: #fefce8; border-left: 4px solid #eab308; }
  .compliance-fail { background: #fef2f2; border-left: 4px solid #ef4444; }
  .overall-status { display: inline-block; padding: 6px 16px; border-radius: 20px; font-weight: 700; font-size: 14px; margin: 8px 0; }
  .status-pass { background: #dcfce7; color: #166534; }
  .status-warning { background: #fef9c3; color: #854d0e; }
  .status-fail { background: #fee2e2; color: #991b1b; }
  .cost-total { font-size: 32px; font-weight: 800; color: #0d9488; }
  .footer { margin-top: 40px; padding-top: 16px; border-top: 1px solid #e5e7eb; font-size: 11px; color: #9ca3af; text-align: center; }
  @media print { body { padding: 20px; } }
</style>
</head>
<body>
<h1>${escapeHtml(planName)}</h1>
<div class="meta">Architectural Planning Report &bull; Generated: ${now} &bull; ArchPlan AI v1.0</div>

<h2>Plan Overview</h2>
<div class="grid">
  <div class="stat-card">
    <div class="label">Total Area</div>
    <div class="value">${planMeasurements.totalArea}<span class="unit"> m&sup2;</span></div>
  </div>
  <div class="stat-card">
    <div class="label">Footprint</div>
    <div class="value">${planMeasurements.footprint.width} x ${planMeasurements.footprint.height}<span class="unit"> m</span></div>
  </div>
  <div class="stat-card">
    <div class="label">Volume</div>
    <div class="value">${planMeasurements.volume}<span class="unit"> m&sup3;</span></div>
  </div>
  <div class="stat-card">
    <div class="label">Rooms</div>
    <div class="value">${planMeasurements.roomCount}</div>
  </div>
  <div class="stat-card">
    <div class="label">Avg Room Size</div>
    <div class="value">${planMeasurements.averageRoomSize}<span class="unit"> m&sup2;</span></div>
  </div>
  <div class="stat-card">
    <div class="label">Total Perimeter</div>
    <div class="value">${planMeasurements.totalPerimeter}<span class="unit"> m</span></div>
  </div>
</div>

<h2>Room Measurements</h2>
<table>
<thead>
  <tr>
    <th>Room</th>
    <th>Type</th>
    <th>Width</th>
    <th>Height</th>
    <th>Area</th>
    <th>Perimeter</th>
    <th>Volume</th>
    <th>Wall Area</th>
    <th>Position</th>
  </tr>
</thead>
<tbody>
${roomMeasurements.map(({ room, measurements }) => `
  <tr>
    <td><strong>${escapeHtml(room.name)}</strong></td>
    <td>${room.type}</td>
    <td>${measurements.width} m</td>
    <td>${measurements.height} m</td>
    <td><strong>${measurements.area} m&sup2;</strong></td>
    <td>${measurements.perimeter} m</td>
    <td>${measurements.volume} m&sup3;</td>
    <td>${measurements.wallArea} m&sup2;</td>
    <td>(${room.x}, ${room.y})</td>
  </tr>
`).join('')}
</tbody>
</table>

${complianceReport ? `
<h2>Compliance Report</h2>
<div style="margin-bottom:12px">
  Overall Status:
  <span class="overall-status status-${complianceReport.status}">
    ${complianceReport.status.toUpperCase()}
  </span>
</div>
${complianceReport.checks.map((check: { rule: string; status: string; message: string; details?: string }) => `
  <div class="compliance-item compliance-${check.status}">
    <strong>${escapeHtml(check.rule)}</strong>: ${escapeHtml(check.message)}
    ${check.details ? `<br><em style="color:#6b7280">${escapeHtml(check.details)}</em>` : ''}
  </div>
`).join('')}
` : ''}

${costEstimate ? `
<h2>Cost Estimate</h2>
<div style="margin-bottom:16px">
  <div class="label" style="font-size:12px;color:#6b7280">Total Estimated Cost</div>
  <div class="cost-total">$${costEstimate.total.toLocaleString()}</div>
</div>
<table>
<thead>
  <tr>
    <th>Category</th>
    <th style="text-align:right">Cost (USD)</th>
    <th style="text-align:right">%</th>
  </tr>
</thead>
<tbody>
${costEstimate.breakdown.map((item: { category: string; cost: number; percentage: number }) => `
  <tr>
    <td>${escapeHtml(item.category)}</td>
    <td style="text-align:right">$${item.cost.toLocaleString()}</td>
    <td style="text-align:right">${item.percentage}%</td>
  </tr>
`).join('')}
</tbody>
</table>
<div style="font-size:11px;color:#9ca3af;margin-top:8px">
  <p>Costs are estimates based on average US construction rates.</p>
  <p>Actual costs may vary by location and market conditions. Includes 10% contingency buffer.</p>
</div>
` : ''}

<div class="footer">
  Generated by ArchPlan AI &bull; ${now} &bull; This report is for planning purposes only. Consult a licensed architect for construction.
</div>
</body>
</html>`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
