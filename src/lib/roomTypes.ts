import { RoomType, Room } from '@/types';

export const ROOM_COLORS: Record<RoomType, string> = {
  bedroom: '#4F9DDE',
  kitchen: '#7BC67E',
  bathroom: '#DE7B4F',
  living: '#DE4F9D',
  dining: '#C64FDE',
  office: '#4FDED2',
  garage: '#9D9D9D',
  hallway: '#DED84F',
  laundry: '#4FDE7B',
  storage: '#8B7355',
};

export const ROOM_LABELS: Record<RoomType, string> = {
  bedroom: 'Bedroom',
  kitchen: 'Kitchen',
  bathroom: 'Bathroom',
  living: 'Living Room',
  dining: 'Dining Room',
  office: 'Office',
  garage: 'Garage',
  hallway: 'Hallway',
  laundry: 'Laundry',
  storage: 'Storage',
};

export const ROOM_DEFAULT_SIZES: Record<RoomType, { width: number; height: number }> = {
  bedroom: { width: 4, height: 4 },
  kitchen: { width: 4, height: 3.5 },
  bathroom: { width: 2.5, height: 2 },
  living: { width: 5, height: 4 },
  dining: { width: 4, height: 3 },
  office: { width: 3, height: 3 },
  garage: { width: 3, height: 6 },
  hallway: { width: 1.2, height: 4 },
  laundry: { width: 2, height: 2 },
  storage: { width: 2, height: 1.5 },
};

export const ROOM_COST_PER_SQM: Record<RoomType, number> = {
  bedroom: 1500,
  kitchen: 2500,
  bathroom: 3000,
  living: 1200,
  dining: 1300,
  office: 1400,
  garage: 800,
  hallway: 900,
  laundry: 2200,
  storage: 600,
};

export const ROOM_MIN_SIZES: Record<RoomType, { width: number; height: number; area: number }> = {
  bedroom: { width: 3, height: 3, area: 9 },
  kitchen: { width: 2.4, height: 2.4, area: 6 },
  bathroom: { width: 1.5, height: 2, area: 3 },
  living: { width: 3, height: 3, area: 9 },
  dining: { width: 2.5, height: 2.5, area: 6 },
  office: { width: 2.4, height: 2.4, area: 5.8 },
  garage: { width: 3, height: 5.5, area: 16.5 },
  hallway: { width: 0.9, height: 1, area: 0.9 },
  laundry: { width: 1.5, height: 1.5, area: 2.25 },
  storage: { width: 1, height: 1, area: 1 },
};

export function createRoom(type: RoomType, index: number, x?: number, y?: number): Room {
  const defaults = ROOM_DEFAULT_SIZES[type];
  return {
    id: `room_${Date.now()}_${index}`,
    name: `${ROOM_LABELS[type]} ${index}`,
    type,
    width: defaults.width,
    height: defaults.height,
    x: x ?? 0,
    y: y ?? 0,
    color: ROOM_COLORS[type],
    doors: [],
    windows: [],
  };
}
