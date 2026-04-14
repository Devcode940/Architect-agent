import { Room } from '@/types';

export interface RoomMeasurements {
  area: number;           // square meters
  perimeter: number;      // meters
  width: number;          // meters
  height: number;         // meters
  wallArea: number;       // square meters (walls, 2.8m height assumed)
  volume: number;         // cubic meters (2.8m height assumed)
  aspectRatio: number;    // width/height ratio
  diagonal: number;       // meters
  isSquareish: boolean;   // aspect ratio within 0.8-1.25
  efficiency: number;     // area / (perimeter/4)^2 (1.0 = perfect square)
}

export interface PlanMeasurements {
  totalArea: number;
  totalPerimeter: number;  // sum of all room perimeters
  footprint: {
    width: number;
    height: number;
    area: number;
  };
  boundingBox: {
    minX: number;
    minY: number;
    maxX: number;
    maxY: number;
  };
  averageRoomSize: number;
  largestRoom: { name: string; area: number } | null;
  smallestRoom: { name: string; area: number } | null;
  roomCount: number;
  wallToFloorRatio: number;  // total perimeter / total area
  volume: number;            // total volume at 2.8m height
}

const DEFAULT_CEILING_HEIGHT = 2.8; // meters

export function calculateRoomMeasurements(room: Room): RoomMeasurements {
  const area = room.width * room.height;
  const perimeter = 2 * (room.width + room.height);
  const wallArea = perimeter * DEFAULT_CEILING_HEIGHT;
  const volume = area * DEFAULT_CEILING_HEIGHT;
  const aspectRatio = room.width / room.height;
  const diagonal = Math.sqrt(room.width ** 2 + room.height ** 2);
  const isSquareish = aspectRatio >= 0.8 && aspectRatio <= 1.25;
  const sideLength = perimeter / 4;
  const efficiency = sideLength > 0 ? area / (sideLength * sideLength) : 0;

  return {
    area: round2(area),
    perimeter: round2(perimeter),
    width: round2(room.width),
    height: round2(room.height),
    wallArea: round2(wallArea),
    volume: round2(volume),
    aspectRatio: round2(aspectRatio),
    diagonal: round2(diagonal),
    isSquareish,
    efficiency: round2(efficiency),
  };
}

export function calculatePlanMeasurements(rooms: Room[]): PlanMeasurements {
  if (rooms.length === 0) {
    return {
      totalArea: 0,
      totalPerimeter: 0,
      footprint: { width: 0, height: 0, area: 0 },
      boundingBox: { minX: 0, minY: 0, maxX: 0, maxY: 0 },
      averageRoomSize: 0,
      largestRoom: null,
      smallestRoom: null,
      roomCount: 0,
      wallToFloorRatio: 0,
      volume: 0,
    };
  }

  let totalArea = 0;
  let totalPerimeter = 0;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  let largestArea = 0, largestName = '';
  let smallestArea = Infinity, smallestName = '';

  for (const room of rooms) {
    const area = room.width * room.height;
    const perimeter = 2 * (room.width + room.height);
    totalArea += area;
    totalPerimeter += perimeter;

    minX = Math.min(minX, room.x);
    minY = Math.min(minY, room.y);
    maxX = Math.max(maxX, room.x + room.width);
    maxY = Math.max(maxY, room.y + room.height);

    if (area > largestArea) {
      largestArea = area;
      largestName = room.name;
    }
    if (area < smallestArea) {
      smallestArea = area;
      smallestName = room.name;
    }
  }

  const fpWidth = maxX - minX;
  const fpHeight = maxY - minY;

  return {
    totalArea: round2(totalArea),
    totalPerimeter: round2(totalPerimeter),
    footprint: {
      width: round2(fpWidth),
      height: round2(fpHeight),
      area: round2(fpWidth * fpHeight),
    },
    boundingBox: { minX: round2(minX), minY: round2(minY), maxX: round2(maxX), maxY: round2(maxY) },
    averageRoomSize: round2(totalArea / rooms.length),
    largestRoom: { name: largestName, area: round2(largestArea) },
    smallestRoom: { name: smallestName, area: round2(smallestArea) },
    roomCount: rooms.length,
    wallToFloorRatio: totalArea > 0 ? round2(totalPerimeter / totalArea) : 0,
    volume: round2(totalArea * DEFAULT_CEILING_HEIGHT),
  };
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function formatMeasurement(value: number, unit: string): string {
  return `${value.toFixed(2)} ${unit}`;
}

export function formatArea(value: number): string {
  return `${value.toFixed(1)} m\u00B2`;
}

export function formatLength(value: number): string {
  return `${value.toFixed(2)} m`;
}

export function formatVolume(value: number): string {
  return `${value.toFixed(1)} m\u00B3`;
}
