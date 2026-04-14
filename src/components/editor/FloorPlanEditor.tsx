'use client';

import { useCallback, useRef, useState, useEffect } from 'react';
import { useFloorPlanStore } from '@/store/floorPlanStore';
import { RoomShape } from './RoomShape';
import { EditorToolbar } from './EditorToolbar';
import { createRoom } from '@/lib/roomTypes';
import { RoomType } from '@/types';
import { calculatePlanMeasurements } from '@/lib/measurements';
import { Ruler } from 'lucide-react';
import { Button } from '@/components/ui/button';

const GRID_SIZE = 20; // pixels per meter at scale 1

export function FloorPlanEditor() {
  const { rooms, selectedRoomId, zoom, selectRoom, updateRoom } =
    useFloorPlanStore();
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [canvasSize, setCanvasSize] = useState({ w: 1200, h: 800 });
  const [showMeasurements, setShowMeasurements] = useState(true);
  const [dragState, setDragState] = useState<{
    roomId: string;
    startX: number;
    startY: number;
    roomStartX: number;
    roomStartY: number;
    mode: 'move' | 'resize';
    handle?: string;
    roomStartW?: number;
    roomStartH?: number;
  } | null>(null);

  const px = GRID_SIZE * zoom;

  // Plan-level measurements
  const planMeasurements = calculatePlanMeasurements(rooms);

  // Update canvas size based on container
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setCanvasSize({
          w: Math.max(800, rect.width),
          h: Math.max(600, rect.height),
        });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  const snapToGrid = (val: number) => Math.round(val * 2) / 2;

  const handleDragStart = useCallback(
    (roomId: string, e: React.MouseEvent) => {
      const room = rooms.find((r) => r.id === roomId);
      if (!room) return;
      e.preventDefault();
      setDragState({
        roomId,
        startX: e.clientX,
        startY: e.clientY,
        roomStartX: room.x,
        roomStartY: room.y,
        mode: 'move',
      });
    },
    [rooms]
  );

  const handleResizeStart = useCallback(
    (roomId: string, handle: string, e: React.MouseEvent) => {
      const room = rooms.find((r) => r.id === roomId);
      if (!room) return;
      e.preventDefault();
      e.stopPropagation();
      setDragState({
        roomId,
        startX: e.clientX,
        startY: e.clientY,
        roomStartX: room.x,
        roomStartY: room.y,
        roomStartW: room.width,
        roomStartH: room.height,
        mode: 'resize',
        handle,
      });
    },
    [rooms]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!dragState) return;
      e.preventDefault();

      const dx = (e.clientX - dragState.startX) / px;
      const dy = (e.clientY - dragState.startY) / px;

      if (dragState.mode === 'move') {
        const newX = snapToGrid(dragState.roomStartX + dx);
        const newY = snapToGrid(dragState.roomStartY + dy);
        updateRoom(dragState.roomId, {
          x: Math.max(0, newX),
          y: Math.max(0, newY),
        });
      } else if (dragState.mode === 'resize') {
        const handle = dragState.handle || 'se';
        let newW = dragState.roomStartW! + dx;
        let newH = dragState.roomStartH! + dy;
        let newX = dragState.roomStartX;
        let newY = dragState.roomStartY;

        if (handle === 'nw') {
          newW = dragState.roomStartW! - dx;
          newH = dragState.roomStartH! - dy;
          newX = dragState.roomStartX + dx;
          newY = dragState.roomStartY + dy;
        } else if (handle === 'ne') {
          newH = dragState.roomStartH! - dy;
          newY = dragState.roomStartY + dy;
        } else if (handle === 'sw') {
          newW = dragState.roomStartW! - dx;
          newX = dragState.roomStartX + dx;
        }

        newW = Math.max(1.5, snapToGrid(newW));
        newH = Math.max(1.5, snapToGrid(newH));
        newX = Math.max(0, snapToGrid(newX));
        newY = Math.max(0, snapToGrid(newY));

        updateRoom(dragState.roomId, {
          width: newW,
          height: newH,
          x: newX,
          y: newY,
        });
      }
    },
    [dragState, px, updateRoom]
  );

  const handleMouseUp = useCallback(() => {
    setDragState(null);
  }, []);

  // Touch support for mobile
  const handleTouchDragStart = useCallback(
    (roomId: string, e: React.TouchEvent) => {
      const room = rooms.find((r) => r.id === roomId);
      if (!room || e.touches.length !== 1) return;
      e.preventDefault();
      setDragState({
        roomId,
        startX: e.touches[0].clientX,
        startY: e.touches[0].clientY,
        roomStartX: room.x,
        roomStartY: room.y,
        mode: 'move',
      });
    },
    [rooms]
  );

  const handleTouchMove = useCallback(
    (e: React.TouchEvent) => {
      if (!dragState || e.touches.length !== 1) return;
      e.preventDefault();

      const dx = (e.touches[0].clientX - dragState.startX) / px;
      const dy = (e.touches[0].clientY - dragState.startY) / px;

      if (dragState.mode === 'move') {
        const newX = snapToGrid(dragState.roomStartX + dx);
        const newY = snapToGrid(dragState.roomStartY + dy);
        updateRoom(dragState.roomId, {
          x: Math.max(0, newX),
          y: Math.max(0, newY),
        });
      }
    },
    [dragState, px, updateRoom]
  );

  const handleTouchEnd = useCallback(() => {
    setDragState(null);
  }, []);

  const handleAddRoom = useCallback(
    (type: RoomType) => {
      const maxIndex = rooms.length + 1;
      const room = createRoom(type, maxIndex);
      const maxY = rooms.reduce((max, r) => Math.max(max, r.y + r.height + 0.5), 0);
      room.x = 0;
      room.y = maxY;
      useFloorPlanStore.getState().addRoom(room);
    },
    [rooms]
  );

  // Generate grid lines
  const gridLines = [];
  const cols = Math.ceil(canvasSize.w / px) + 1;
  const rows = Math.ceil(canvasSize.h / px) + 1;
  for (let i = 0; i <= cols; i++) {
    const isMajor = i % 2 === 0;
    gridLines.push(
      <line
        key={`v${i}`}
        x1={i * px}
        y1={0}
        x2={i * px}
        y2={canvasSize.h}
        stroke={isMajor ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)'}
        strokeWidth={0.5}
      />
    );
  }
  for (let j = 0; j <= rows; j++) {
    const isMajor = j % 2 === 0;
    gridLines.push(
      <line
        key={`h${j}`}
        x1={0}
        y1={j * px}
        x2={canvasSize.w}
        y2={j * px}
        stroke={isMajor ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.03)'}
        strokeWidth={0.5}
      />
    );
  }

  return (
    <div className="flex flex-col h-full">
      <EditorToolbar onAddRoom={handleAddRoom} />
      <div ref={containerRef} className="flex-1 overflow-auto bg-[#0d1117] relative">
        <svg
          ref={svgRef}
          width={canvasSize.w}
          height={canvasSize.h}
          className="cursor-crosshair"
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onClick={() => selectRoom(null)}
        >
          {/* Grid */}
          {gridLines}

          {/* Rooms */}
          {rooms.map((room) => (
            <RoomShape
              key={room.id}
              room={room}
              scale={zoom}
              isSelected={room.id === selectedRoomId}
              onSelect={selectRoom}
              onDragStart={handleDragStart}
              onResize={handleResizeStart}
              showMeasurements={showMeasurements}
            />
          ))}

          {/* Scale indicator */}
          <g transform={`translate(16, ${canvasSize.h - 24})`}>
            <line
              x1={0}
              y1={0}
              x2={px * 5}
              y2={0}
              stroke="rgba(255,255,255,0.4)"
              strokeWidth={1.5}
            />
            <line
              x1={0}
              y1={-4}
              x2={0}
              y2={4}
              stroke="rgba(255,255,255,0.4)"
              strokeWidth={1}
            />
            <line
              x1={px * 5}
              y1={-4}
              x2={px * 5}
              y2={4}
              stroke="rgba(255,255,255,0.4)"
              strokeWidth={1}
            />
            <text
              x={px * 2.5}
              y={12}
              textAnchor="middle"
              fill="rgba(255,255,255,0.4)"
              fontSize="10"
            >
              5m
            </text>
          </g>

          {/* Plan measurements summary overlay */}
          {rooms.length > 0 && (
            <g transform={`translate(${canvasSize.w - 200}, 12)`}>
              <rect
                x={0}
                y={0}
                width={188}
                height={showMeasurements ? 82 : 20}
                fill="rgba(13,17,23,0.85)"
                rx={4}
                stroke="rgba(83,216,251,0.2)"
                strokeWidth={0.5}
              />
              <text x={8} y={14} fill="rgba(83,216,251,0.8)" fontSize="9" fontWeight="600">
                Plan Measurements
              </text>
              {showMeasurements && (
                <>
                  <text x={8} y={28} fill="rgba(255,255,255,0.6)" fontSize="8">
                    Footprint: {planMeasurements.footprint.width}m x {planMeasurements.footprint.height}m
                  </text>
                  <text x={8} y={40} fill="rgba(255,255,255,0.6)" fontSize="8">
                    Total Area: {planMeasurements.totalArea} m²
                  </text>
                  <text x={8} y={52} fill="rgba(255,255,255,0.6)" fontSize="8">
                    Volume: {planMeasurements.volume} m³ (2.8m ceiling)
                  </text>
                  <text x={8} y={64} fill="rgba(255,255,255,0.6)" fontSize="8">
                    Perimeter: {planMeasurements.totalPerimeter}m | Wall/Floor: {planMeasurements.wallToFloorRatio}
                  </text>
                  <text x={8} y={76} fill="rgba(255,255,255,0.5)" fontSize="7">
                    Rooms: {planMeasurements.roomCount} | Avg: {planMeasurements.averageRoomSize} m²
                  </text>
                </>
              )}
            </g>
          )}
        </svg>

        {/* Measurement toggle button */}
        <div className="absolute bottom-3 left-3 flex gap-1.5">
          <Button
            variant={showMeasurements ? 'default' : 'outline'}
            size="sm"
            className={`h-7 text-[10px] gap-1 px-2 ${
              showMeasurements
                ? 'bg-teal-600 hover:bg-teal-700 text-white'
                : 'border-border/50 text-muted-foreground'
            }`}
            onClick={() => setShowMeasurements(!showMeasurements)}
          >
            <Ruler size={12} />
            <span className="hidden sm:inline">Measurements</span>
            <span className="sm:hidden">Meas</span>
          </Button>
        </div>

        {rooms.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center text-muted-foreground/50 px-4">
              <div className="text-3xl sm:text-4xl mb-3 opacity-30">&#9776;</div>
              <p className="text-sm font-medium">No rooms yet</p>
              <p className="text-xs mt-1">
                Use the AI chat or toolbar to add rooms
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
