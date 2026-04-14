import { Room, RoomType } from '@/types';
import { createRoom } from './roomTypes';

interface LayoutRequest {
  bedrooms: number;
  bathrooms: number;
  kitchen: boolean;
  livingRoom: boolean;
  diningRoom: boolean;
  office: boolean;
  garage: boolean;
  laundry: boolean;
  storage: boolean;
  style?: string;
}

export function generateLayout(request: LayoutRequest): Room[] {
  const rooms: Room[] = [];
  let index = 1;

  // Generate rooms based on request
  for (let i = 0; i < request.bedrooms; i++) {
    const isMaster = i === 0;
    const room = createRoom('bedroom', index);
    room.name = isMaster ? 'Master Bedroom' : `Bedroom ${i + 1}`;
    if (isMaster) {
      room.width = 5;
      room.height = 4.5;
    }
    rooms.push(room);
    index++;
  }

  for (let i = 0; i < request.bathrooms; i++) {
    const room = createRoom('bathroom', index);
    room.name = i === 0 ? 'Main Bathroom' : `Bathroom ${i + 1}`;
    if (i === 0) {
      room.width = 3;
      room.height = 2.5;
    }
    rooms.push(room);
    index++;
  }

  if (request.kitchen) {
    const room = createRoom('kitchen', index);
    room.name = 'Kitchen';
    rooms.push(room);
    index++;
  }

  if (request.livingRoom) {
    const room = createRoom('living', index);
    room.name = 'Living Room';
    room.width = 6;
    room.height = 4.5;
    rooms.push(room);
    index++;
  }

  if (request.diningRoom) {
    const room = createRoom('dining', index);
    room.name = 'Dining Room';
    rooms.push(room);
    index++;
  }

  if (request.office) {
    const room = createRoom('office', index);
    room.name = 'Home Office';
    rooms.push(room);
    index++;
  }

  if (request.garage) {
    const room = createRoom('garage', index);
    room.name = 'Garage';
    rooms.push(room);
    index++;
  }

  if (request.laundry) {
    const room = createRoom('laundry', index);
    room.name = 'Laundry Room';
    rooms.push(room);
    index++;
  }

  if (request.storage) {
    const room = createRoom('storage', index);
    room.name = 'Storage';
    rooms.push(room);
    index++;
  }

  // Add hallway
  const hallway = createRoom('hallway', index);
  hallway.name = 'Hallway';
  hallway.width = 1.2;
  hallway.height = 6;
  rooms.push(hallway);

  // Apply layout algorithm
  return autoLayout(rooms);
}

export function autoLayout(rooms: Room[]): Room[] {
  if (rooms.length === 0) return [];

  // Sort rooms by area (largest first), but put hallway last
  const sorted = [...rooms].sort((a, b) => {
    if (a.type === 'hallway') return 1;
    if (b.type === 'hallway') return -1;
    return b.width * b.height - a.width * a.height;
  });

  const WALL_THICKNESS = 0.2;
  const GRID_SIZE = 0.5;
  const MAX_WIDTH = 20; // meters max building width

  let currentX = 0;
  let currentY = 0;
  let maxRowHeight = 0;

  const placed: Room[] = [];

  for (let i = 0; i < sorted.length; i++) {
    const room = { ...sorted[i] };

    if (currentX + room.width > MAX_WIDTH) {
      currentX = 0;
      currentY += maxRowHeight + WALL_THICKNESS;
      maxRowHeight = 0;
    }

    // Snap to grid
    room.x = Math.round(currentX / GRID_SIZE) * GRID_SIZE;
    room.y = Math.round(currentY / GRID_SIZE) * GRID_SIZE;

    placed.push(room);

    currentX += room.width + WALL_THICKNESS;
    maxRowHeight = Math.max(maxRowHeight, room.height);
  }

  // Try to place hallway in the center vertically
  const hallway = placed.find((r) => r.type === 'hallway');
  if (hallway) {
    const totalWidth = Math.max(...placed.map((r) => r.x + r.width));
    const centerY =
      Math.max(...placed.map((r) => r.y + r.height)) / 2 - hallway.height / 2;
    hallway.x = Math.round(totalWidth / 2 / GRID_SIZE) * GRID_SIZE;
    hallway.y = Math.round(Math.max(0, centerY) / GRID_SIZE) * GRID_SIZE;
    hallway.height = Math.max(
      ...placed.filter((r) => r.type !== 'hallway').map((r) => r.height)
    );
  }

  // Try to group related rooms
  const kitchenIdx = placed.findIndex((r) => r.type === 'kitchen');
  const diningIdx = placed.findIndex((r) => r.type === 'dining');
  if (kitchenIdx !== -1 && diningIdx !== -1) {
    const kitchen = placed[kitchenIdx];
    const dining = placed[diningIdx];
    // Place dining next to kitchen
    dining.x = kitchen.x + kitchen.width + WALL_THICKNESS;
    dining.y = kitchen.y;
  }

  const masterBedIdx = placed.findIndex((r) => r.name === 'Master Bedroom');
  const mainBathIdx = placed.findIndex((r) => r.name === 'Main Bathroom');
  if (masterBedIdx !== -1 && mainBathIdx !== -1) {
    const master = placed[masterBedIdx];
    const bath = placed[mainBathIdx];
    // Place bathroom near master bedroom
    bath.x = master.x + master.width + WALL_THICKNESS;
    bath.y = master.y;
  }

  return placed;
}
