import { NextRequest, NextResponse } from 'next/server';
import { Room } from '@/types';
import { calculateRoomMeasurements, calculatePlanMeasurements } from '@/lib/measurements';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { rooms, planName, complianceReport, costEstimate } = body as {
      rooms: Room[];
      planName: string;
      complianceReport: unknown;
      costEstimate: unknown;
    };

    const exportData = {
      version: '1.0',
      generator: 'ArchPlan AI',
      exportDate: new Date().toISOString(),
      planName: planName || 'Untitled Plan',
      rooms: rooms.map((room: Room) => ({
        ...room,
        measurements: calculateRoomMeasurements(room),
      })),
      planMeasurements: calculatePlanMeasurements(rooms),
      compliance: complianceReport || null,
      cost: costEstimate || null,
    };

    return NextResponse.json(exportData);
  } catch (error: unknown) {
    console.error('JSON export error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
