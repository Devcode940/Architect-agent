import { create } from 'zustand';
import { Room, FloorPlan, ComplianceReport, CostEstimate } from '@/types';
import { checkCompliance } from '@/lib/complianceEngine';
import { calculateCost } from '@/lib/costEngine';
import { autoLayout } from '@/lib/layoutEngine';

interface FloorPlanState {
  rooms: Room[];
  selectedRoomId: string | null;
  zoom: number;
  panOffset: { x: number; y: number };
  planName: string;
  complianceReport: ComplianceReport | null;
  costEstimate: CostEstimate | null;

  addRoom: (room: Room) => void;
  updateRoom: (id: string, updates: Partial<Room>) => void;
  removeRoom: (id: string) => void;
  selectRoom: (id: string | null) => void;
  setZoom: (zoom: number) => void;
  setPanOffset: (offset: { x: number; y: number }) => void;
  loadPlan: (rooms: Room[]) => void;
  clearPlan: () => void;
  applyAutoLayout: () => void;
  recalculate: () => void;
  setPlanName: (name: string) => void;
}

export const useFloorPlanStore = create<FloorPlanState>((set, get) => ({
  rooms: [],
  selectedRoomId: null,
  zoom: 1,
  panOffset: { x: 0, y: 0 },
  planName: 'Untitled Plan',
  complianceReport: null,
  costEstimate: null,

  addRoom: (room) => {
    set((state) => ({ rooms: [...state.rooms, room] }));
    get().recalculate();
  },

  updateRoom: (id, updates) => {
    set((state) => ({
      rooms: state.rooms.map((r) => (r.id === id ? { ...r, ...updates } : r)),
    }));
    get().recalculate();
  },

  removeRoom: (id) => {
    set((state) => ({
      rooms: state.rooms.filter((r) => r.id !== id),
      selectedRoomId: state.selectedRoomId === id ? null : state.selectedRoomId,
    }));
    get().recalculate();
  },

  selectRoom: (id) => set({ selectedRoomId: id }),

  setZoom: (zoom) => set({ zoom: Math.max(0.25, Math.min(3, zoom)) }),

  setPanOffset: (offset) => set({ panOffset: offset }),

  loadPlan: (rooms) => {
    set({ rooms, selectedRoomId: null });
    get().recalculate();
  },

  clearPlan: () => {
    set({ rooms: [], selectedRoomId: null, complianceReport: null, costEstimate: null });
  },

  applyAutoLayout: () => {
    const { rooms } = get();
    if (rooms.length === 0) return;
    const laid = autoLayout(rooms);
    set({ rooms: laid, selectedRoomId: null });
    get().recalculate();
  },

  recalculate: () => {
    const { rooms } = get();
    if (rooms.length === 0) {
      set({ complianceReport: null, costEstimate: null });
      return;
    }
    set({
      complianceReport: checkCompliance(rooms),
      costEstimate: calculateCost(rooms),
    });
  },

  setPlanName: (name) => set({ planName: name }),
}));
