'use client';

import { useFloorPlanStore } from '@/store/floorPlanStore';
import { ROOM_LABELS, ROOM_COLORS } from '@/lib/roomTypes';
import { calculateRoomMeasurements, calculatePlanMeasurements, formatArea, formatLength, formatVolume } from '@/lib/measurements';
import { RoomType } from '@/types';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Trash2, Square, Ruler, Box, Move, RotateCw } from 'lucide-react';

const ROOM_TYPES: RoomType[] = [
  'bedroom',
  'kitchen',
  'bathroom',
  'living',
  'dining',
  'office',
  'garage',
  'hallway',
  'laundry',
  'storage',
];

export function PropertiesPanel() {
  const { rooms, selectedRoomId, updateRoom, removeRoom } =
    useFloorPlanStore();

  const selectedRoom = rooms.find((r) => r.id === selectedRoomId);

  if (!selectedRoom) {
    const totalArea = rooms.reduce((sum, r) => sum + r.width * r.height, 0);
    const planMeasurements = calculatePlanMeasurements(rooms);
    const typeCounts: Record<string, number> = {};
    rooms.forEach((r) => {
      typeCounts[r.type] = (typeCounts[r.type] || 0) + 1;
    });

    return (
      <div className="p-3 sm:p-4 space-y-3">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Plan Summary
        </h3>
        {rooms.length === 0 ? (
          <p className="text-xs text-muted-foreground/60">
            No rooms in the plan. Use the chat or editor to add rooms.
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2">
              <div className="bg-muted/30 rounded-md p-2">
                <div className="text-[10px] text-muted-foreground">Rooms</div>
                <div className="text-lg font-bold text-foreground">
                  {rooms.length}
                </div>
              </div>
              <div className="bg-muted/30 rounded-md p-2">
                <div className="text-[10px] text-muted-foreground">Total Area</div>
                <div className="text-lg font-bold text-foreground">
                  {totalArea.toFixed(1)}
                  <span className="text-xs font-normal text-muted-foreground">
                    {' '}sqm
                  </span>
                </div>
              </div>
              <div className="bg-muted/30 rounded-md p-2">
                <div className="text-[10px] text-muted-foreground">Volume</div>
                <div className="text-sm font-bold text-foreground">
                  {planMeasurements.volume}
                  <span className="text-[10px] font-normal text-muted-foreground"> m³</span>
                </div>
              </div>
              <div className="bg-muted/30 rounded-md p-2">
                <div className="text-[10px] text-muted-foreground">Footprint</div>
                <div className="text-[11px] font-bold text-foreground">
                  {planMeasurements.footprint.width}x{planMeasurements.footprint.height}m
                </div>
              </div>
            </div>

            {/* Room list with measurements */}
            <div className="space-y-1">
              <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                Room Measurements
              </div>
              {rooms.map((room) => {
                const m = calculateRoomMeasurements(room);
                return (
                  <div
                    key={room.id}
                    className="flex items-center gap-2 text-xs py-1 px-1.5 rounded hover:bg-muted/20"
                  >
                    <div
                      className="w-3 h-3 rounded-sm flex-shrink-0"
                      style={{ backgroundColor: ROOM_COLORS[room.type as RoomType] }}
                    />
                    <span className="text-foreground truncate flex-1">{room.name}</span>
                    <span className="text-muted-foreground text-[10px] tabular-nums">
                      {m.area}m²
                    </span>
                    <span className="text-muted-foreground/60 text-[10px] tabular-nums">
                      {m.width}x{m.height}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="space-y-1.5">
              {Object.entries(typeCounts).map(([type, count]) => (
                <div
                  key={type}
                  className="flex items-center gap-2 text-xs"
                >
                  <div
                    className="w-3 h-3 rounded-sm flex-shrink-0"
                    style={{ backgroundColor: ROOM_COLORS[type as RoomType] }}
                  />
                  <span className="text-foreground">
                    {ROOM_LABELS[type as RoomType]}
                  </span>
                  <span className="text-muted-foreground ml-auto">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }

  const measurements = calculateRoomMeasurements(selectedRoom);

  return (
    <div className="p-3 sm:p-4 space-y-3">
      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
        Room Properties
      </h3>

      <div className="space-y-2.5">
        <div className="space-y-1">
          <Label className="text-[11px]">Name</Label>
          <Input
            value={selectedRoom.name}
            onChange={(e) =>
              updateRoom(selectedRoom.id, { name: e.target.value })
            }
            className="h-8 sm:h-7 text-xs"
          />
        </div>

        <div className="space-y-1">
          <Label className="text-[11px]">Type</Label>
          <select
            value={selectedRoom.type}
            onChange={(e) => {
              const newType = e.target.value as RoomType;
              updateRoom(selectedRoom.id, {
                type: newType,
                color: ROOM_COLORS[newType],
              });
            }}
            className="w-full h-8 sm:h-7 text-xs bg-muted/30 border border-border/50 rounded-md px-2"
          >
            {ROOM_TYPES.map((type) => (
              <option key={type} value={type}>
                {ROOM_LABELS[type]}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label className="text-[11px]">Width (m)</Label>
            <Input
              type="number"
              step="0.5"
              min="1"
              value={selectedRoom.width}
              onChange={(e) =>
                updateRoom(selectedRoom.id, {
                  width: Math.max(1, parseFloat(e.target.value) || 1),
                })
              }
              className="h-8 sm:h-7 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[11px]">Height (m)</Label>
            <Input
              type="number"
              step="0.5"
              min="1"
              value={selectedRoom.height}
              onChange={(e) =>
                updateRoom(selectedRoom.id, {
                  height: Math.max(1, parseFloat(e.target.value) || 1),
                })
              }
              className="h-8 sm:h-7 text-xs"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <Label className="text-[11px]">Position X</Label>
            <Input
              type="number"
              step="0.5"
              min="0"
              value={selectedRoom.x}
              onChange={(e) =>
                updateRoom(selectedRoom.id, {
                  x: Math.max(0, parseFloat(e.target.value) || 0),
                })
              }
              className="h-8 sm:h-7 text-xs"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-[11px]">Position Y</Label>
            <Input
              type="number"
              step="0.5"
              min="0"
              value={selectedRoom.y}
              onChange={(e) =>
                updateRoom(selectedRoom.id, {
                  y: Math.max(0, parseFloat(e.target.value) || 0),
                })
              }
              className="h-8 sm:h-7 text-xs"
            />
          </div>
        </div>

        {/* Comprehensive Measurements Section */}
        <div className="space-y-1.5">
          <div className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
            <Ruler size={10} />
            Measurements
          </div>

          <div className="bg-muted/30 rounded-md p-2 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                <Square size={10} /> Area
              </span>
              <span className="text-xs font-semibold">{formatArea(measurements.area)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                <Ruler size={10} /> Perimeter
              </span>
              <span className="text-xs font-semibold">{formatLength(measurements.perimeter)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                <Box size={10} /> Volume (2.8m)
              </span>
              <span className="text-xs font-semibold">{formatVolume(measurements.volume)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                <Move size={10} /> Wall Area
              </span>
              <span className="text-xs font-semibold">{formatArea(measurements.wallArea)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                <RotateCw size={10} /> Diagonal
              </span>
              <span className="text-xs font-semibold">{formatLength(measurements.diagonal)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-muted-foreground">Aspect Ratio</span>
              <span className="text-xs font-semibold">{measurements.aspectRatio}:1</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-muted-foreground">Shape</span>
              <span className="text-xs font-semibold">
                {measurements.isSquareish ? 'Near Square' : 'Rectangular'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-muted-foreground">Efficiency</span>
              <span className="text-xs font-semibold">
                {(measurements.efficiency * 100).toFixed(0)}%
              </span>
            </div>
          </div>
        </div>

        <div className="space-y-1">
          <Label className="text-[11px]">Color</Label>
          <div className="flex gap-1.5 sm:gap-2 flex-wrap">
            {Object.entries(ROOM_COLORS).map(([type, color]) => (
              <button
                key={type}
                className="w-7 h-7 sm:w-6 sm:h-6 rounded-sm border-2 transition-all hover:scale-110 touch-manipulation"
                style={{
                  backgroundColor: color,
                  borderColor:
                    selectedRoom.color === color
                      ? '#53d8fb'
                      : 'transparent',
                }}
                onClick={() =>
                  updateRoom(selectedRoom.id, { color, type: type as RoomType })
                }
                title={ROOM_LABELS[type as RoomType]}
              />
            ))}
          </div>
        </div>

        <Button
          variant="destructive"
          size="sm"
          className="w-full h-8 sm:h-7 text-[11px] gap-1"
          onClick={() => removeRoom(selectedRoom.id)}
        >
          <Trash2 size={12} />
          Delete Room
        </Button>
      </div>
    </div>
  );
}
