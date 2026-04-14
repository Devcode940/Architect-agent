import { Room, ComplianceCheck, ComplianceReport, RoomType } from '@/types';
import { ROOM_MIN_SIZES } from './roomTypes';

export function checkCompliance(rooms: Room[]): ComplianceReport {
  const checks: ComplianceCheck[] = [];

  // Check minimum room sizes
  for (const room of rooms) {
    const area = room.width * room.height;
    const minSize = ROOM_MIN_SIZES[room.type as RoomType];
    if (minSize) {
      if (area < minSize.area) {
        checks.push({
          rule: `Minimum ${room.type} size`,
          status: 'fail',
          message: `"${room.name}" (${area.toFixed(1)} sqm) is below the minimum ${minSize.area} sqm for ${room.type}`,
          details: `Current: ${area.toFixed(1)} sqm, Required: ${minSize.area} sqm`,
        });
      } else if (area < minSize.area * 1.2) {
        checks.push({
          rule: `Minimum ${room.type} size`,
          status: 'warning',
          message: `"${room.name}" (${area.toFixed(1)} sqm) is close to the minimum ${minSize.area} sqm for ${room.type}`,
          details: `Consider increasing room size for comfort.`,
        });
      } else {
        checks.push({
          rule: `Minimum ${room.type} size`,
          status: 'pass',
          message: `"${room.name}" meets minimum ${room.type} size requirement (${area.toFixed(1)} sqm)`,
        });
      }
    }
  }

  // Check minimum hallway width
  const hallways = rooms.filter((r) => r.type === 'hallway');
  for (const hallway of hallways) {
    const minWidth = Math.min(hallway.width, hallway.height);
    if (minWidth < 0.9) {
      checks.push({
        rule: 'Minimum hallway width',
        status: 'fail',
        message: `"${hallway.name}" width (${minWidth.toFixed(1)}m) is below the minimum 0.9m`,
        details: 'Hallways must be at least 0.9m wide for accessibility.',
      });
    } else {
      checks.push({
        rule: 'Minimum hallway width',
        status: 'pass',
        message: `"${hallway.name}" meets minimum hallway width requirement`,
      });
    }
  }

  // Check bathroom accessibility (max 3 rooms without bathroom)
  const habitableRooms = rooms.filter(
    (r) => !['hallway', 'storage', 'garage'].includes(r.type)
  );
  const bathrooms = rooms.filter((r) => r.type === 'bathroom');
  if (habitableRooms.length > 0 && bathrooms.length === 0) {
    checks.push({
      rule: 'Bathroom availability',
      status: 'fail',
      message: 'No bathrooms in the plan. At least one bathroom is required.',
      details: 'Building codes require at least one bathroom per dwelling unit.',
    });
  } else if (habitableRooms.length > bathrooms.length * 3) {
    checks.push({
      rule: 'Bathroom ratio',
      status: 'warning',
      message: `${habitableRooms.length} habitable rooms but only ${bathrooms.length} bathroom(s). Consider adding more bathrooms.`,
      details: 'Recommended ratio: 1 bathroom per 3 habitable rooms.',
    });
  } else if (bathrooms.length > 0) {
    checks.push({
      rule: 'Bathroom availability',
      status: 'pass',
      message: `Bathroom ratio is adequate (${bathrooms.length} bathroom(s) for ${habitableRooms.length} habitable rooms)`,
    });
  }

  // Check bedroom requirements
  const bedrooms = rooms.filter((r) => r.type === 'bedroom');
  if (bedrooms.length === 0) {
    checks.push({
      rule: 'Bedroom requirement',
      status: 'warning',
      message: 'No bedrooms defined. Is this a non-residential space?',
      details: 'Most residential buildings require at least one bedroom.',
    });
  }

  // Check kitchen presence
  const kitchens = rooms.filter((r) => r.type === 'kitchen');
  if (kitchens.length === 0 && habitableRooms.length > 0) {
    checks.push({
      rule: 'Kitchen requirement',
      status: 'warning',
      message: 'No kitchen defined. Most dwellings require a kitchen area.',
      details: 'Consider adding a kitchen for residential compliance.',
    });
  } else if (kitchens.length > 0) {
    checks.push({
      rule: 'Kitchen requirement',
      status: 'pass',
      message: 'Kitchen is present in the plan',
    });
  }

  // Check for overlapping rooms
  for (let i = 0; i < rooms.length; i++) {
    for (let j = i + 1; j < rooms.length; j++) {
      if (roomsOverlap(rooms[i], rooms[j])) {
        checks.push({
          rule: 'Room overlap',
          status: 'fail',
          message: `"${rooms[i].name}" overlaps with "${rooms[j].name}"`,
          details: 'Rooms must not overlap. Adjust positions to resolve.',
        });
      }
    }
  }

  // Check fire safety - habitable rooms should have exit access
  if (rooms.length > 0) {
    const hasHallwayOrLiving = rooms.some((r) => r.type === 'hallway' || r.type === 'living');
    if (!hasHallwayOrLiving && rooms.length > 2) {
      checks.push({
        rule: 'Fire safety - exit access',
        status: 'warning',
        message: 'No hallway or common area detected. Consider adding a hallway for fire safety compliance.',
        details: 'Rooms should have access to an exit route through hallways or common areas.',
      });
    } else {
      checks.push({
        rule: 'Fire safety - exit access',
        status: 'pass',
        message: 'Exit access path detected through common areas',
      });
    }
  }

  // Determine overall status
  const hasFails = checks.some((c) => c.status === 'fail');
  const hasWarnings = checks.some((c) => c.status === 'warning');

  return {
    status: hasFails ? 'fail' : hasWarnings ? 'warning' : 'pass',
    checks,
  };
}

function roomsOverlap(a: Room, b: Room): boolean {
  return !(
    a.x + a.width <= b.x ||
    b.x + b.width <= a.x ||
    a.y + a.height <= b.y ||
    b.y + b.height <= a.y
  );
}
