'use client';

import { Room } from '@/types';
import { calculateRoomMeasurements } from '@/lib/measurements';

interface RoomShapeProps {
  room: Room;
  scale: number;
  isSelected: boolean;
  onSelect: (id: string) => void;
  onDragStart: (id: string, e: React.MouseEvent) => void;
  onResize: (id: string, handle: string, e: React.MouseEvent) => void;
  showMeasurements: boolean;
}

const GRID_SIZE = 20; // pixels per meter at scale 1
const DIM_OFFSET = 18; // pixel offset for dimension lines

export function RoomShape({
  room,
  scale,
  isSelected,
  onSelect,
  onDragStart,
  onResize,
  showMeasurements,
}: RoomShapeProps) {
  const px = GRID_SIZE * scale;
  const x = room.x * px;
  const y = room.y * px;
  const w = room.width * px;
  const h = room.height * px;
  const fontSize = Math.max(8, 11 * scale);
  const dimFontSize = Math.max(7, 9 * scale);
  const smallFontSize = Math.max(6, 7 * scale);

  const measurements = calculateRoomMeasurements(room);

  const handleTouchStart = (e: React.TouchEvent) => {
    e.stopPropagation();
    onSelect(room.id);
  };

  return (
    <g
      className="cursor-move"
      onMouseDown={(e) => {
        e.stopPropagation();
        onSelect(room.id);
        onDragStart(room.id, e);
      }}
      onTouchStart={handleTouchStart}
    >
      {/* Room fill */}
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        fill={room.color}
        fillOpacity={isSelected ? 0.45 : 0.3}
        stroke={isSelected ? '#53d8fb' : room.color}
        strokeWidth={isSelected ? 2 : 1.5}
        rx={2}
      />

      {/* Room label - show if room is big enough */}
      {w > 50 && h > 40 && (
        <>
          <text
            x={x + w / 2}
            y={y + h / 2 - 14}
            textAnchor="middle"
            className="fill-foreground pointer-events-none select-none"
            style={{ fontSize: `${fontSize}px`, fontWeight: 600 }}
          >
            {room.name}
          </text>

          {/* Room dimensions */}
          <text
            x={x + w / 2}
            y={y + h / 2}
            textAnchor="middle"
            className="fill-muted-foreground pointer-events-none select-none"
            style={{ fontSize: `${dimFontSize}px` }}
          >
            {room.width}m x {room.height}m
          </text>

          {/* Area display */}
          <text
            x={x + w / 2}
            y={y + h / 2 + 12}
            textAnchor="middle"
            className="fill-muted-foreground/70 pointer-events-none select-none"
            style={{ fontSize: `${smallFontSize}px` }}
          >
            {measurements.area} m²
          </text>
        </>
      )}

      {/* Compact label for medium rooms */}
      {w > 35 && h > 25 && (w <= 50 || h <= 40) && (
        <>
          <text
            x={x + w / 2}
            y={y + h / 2 - 2}
            textAnchor="middle"
            className="fill-muted-foreground pointer-events-none select-none"
            style={{ fontSize: `${Math.max(6, 8 * scale)}px` }}
          >
            {room.name}
          </text>
          <text
            x={x + w / 2}
            y={y + h / 2 + 8}
            textAnchor="middle"
            className="fill-muted-foreground/70 pointer-events-none select-none"
            style={{ fontSize: `${Math.max(5, 6 * scale)}px` }}
          >
            {measurements.area}m²
          </text>
        </>
      )}

      {/* Smallest label for very small rooms */}
      {w > 25 && h > 15 && (w <= 35 || h <= 25) && (
        <text
          x={x + w / 2}
          y={y + h / 2 + 3}
          textAnchor="middle"
          className="fill-muted-foreground pointer-events-none select-none"
          style={{ fontSize: `${Math.max(5, 6 * scale)}px` }}
        >
          {measurements.area}m²
        </text>
      )}

      {/* Dimension lines when measurements are shown or room is selected */}
      {(showMeasurements || isSelected) && w > 30 && (
        <>
          {/* Top dimension line (width) */}
          <g className="pointer-events-none">
            <line
              x1={x}
              y1={y - DIM_OFFSET}
              x2={x + w}
              y2={y - DIM_OFFSET}
              stroke="rgba(83,216,251,0.5)"
              strokeWidth={0.8}
              strokeDasharray={isSelected ? 'none' : '2,2'}
            />
            {/* End ticks */}
            <line x1={x} y1={y - DIM_OFFSET - 4} x2={x} y2={y - DIM_OFFSET + 4} stroke="rgba(83,216,251,0.5)" strokeWidth={0.8} />
            <line x1={x + w} y1={y - DIM_OFFSET - 4} x2={x + w} y2={y - DIM_OFFSET + 4} stroke="rgba(83,216,251,0.5)" strokeWidth={0.8} />
            {/* Extension lines */}
            <line x1={x} y1={y} x2={x} y2={y - DIM_OFFSET + 4} stroke="rgba(83,216,251,0.2)" strokeWidth={0.5} />
            <line x1={x + w} y1={y} x2={x + w} y2={y - DIM_OFFSET + 4} stroke="rgba(83,216,251,0.2)" strokeWidth={0.5} />
            <text
              x={x + w / 2}
              y={y - DIM_OFFSET - 3}
              textAnchor="middle"
              fill="rgba(83,216,251,0.7)"
              style={{ fontSize: `${Math.max(7, 8 * scale)}px` }}
            >
              {room.width}m
            </text>
          </g>

          {/* Left dimension line (height) */}
          <g className="pointer-events-none">
            <line
              x1={x - DIM_OFFSET}
              y1={y}
              x2={x - DIM_OFFSET}
              y2={y + h}
              stroke="rgba(83,216,251,0.5)"
              strokeWidth={0.8}
              strokeDasharray={isSelected ? 'none' : '2,2'}
            />
            {/* End ticks */}
            <line x1={x - DIM_OFFSET - 4} y1={y} x2={x - DIM_OFFSET + 4} y2={y} stroke="rgba(83,216,251,0.5)" strokeWidth={0.8} />
            <line x1={x - DIM_OFFSET - 4} y1={y + h} x2={x - DIM_OFFSET + 4} y2={y + h} stroke="rgba(83,216,251,0.5)" strokeWidth={0.8} />
            {/* Extension lines */}
            <line x1={x} y1={y} x2={x - DIM_OFFSET + 4} y2={y} stroke="rgba(83,216,251,0.2)" strokeWidth={0.5} />
            <line x1={x} y1={y + h} x2={x - DIM_OFFSET + 4} y2={y + h} stroke="rgba(83,216,251,0.2)" strokeWidth={0.5} />
            <text
              x={x - DIM_OFFSET - 5}
              y={y + h / 2}
              textAnchor="middle"
              fill="rgba(83,216,251,0.7)"
              transform={`rotate(-90, ${x - DIM_OFFSET - 5}, ${y + h / 2})`}
              style={{ fontSize: `${Math.max(7, 8 * scale)}px` }}
            >
              {room.height}m
            </text>
          </g>
        </>
      )}

      {/* Resize handles - larger touch targets */}
      {isSelected && (
        <>
          {/* Bottom-right */}
          <rect
            x={x + w - 6}
            y={y + h - 6}
            width={12}
            height={12}
            fill="#53d8fb"
            rx={2}
            className="cursor-se-resize"
            onMouseDown={(e) => {
              e.stopPropagation();
              onResize(room.id, 'se', e);
            }}
          />
          {/* Top-right */}
          <rect
            x={x + w - 6}
            y={y - 6}
            width={12}
            height={12}
            fill="#53d8fb"
            rx={2}
            className="cursor-ne-resize"
            onMouseDown={(e) => {
              e.stopPropagation();
              onResize(room.id, 'ne', e);
            }}
          />
          {/* Bottom-left */}
          <rect
            x={x - 6}
            y={y + h - 6}
            width={12}
            height={12}
            fill="#53d8fb"
            rx={2}
            className="cursor-sw-resize"
            onMouseDown={(e) => {
              e.stopPropagation();
              onResize(room.id, 'sw', e);
            }}
          />
          {/* Top-left */}
          <rect
            x={x - 6}
            y={y - 6}
            width={12}
            height={12}
            fill="#53d8fb"
            rx={2}
            className="cursor-nw-resize"
            onMouseDown={(e) => {
              e.stopPropagation();
              onResize(room.id, 'nw', e);
            }}
          />
        </>
      )}
    </g>
  );
}
