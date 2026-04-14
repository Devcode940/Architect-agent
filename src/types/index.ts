export type RoomType =
  | 'bedroom'
  | 'kitchen'
  | 'bathroom'
  | 'living'
  | 'dining'
  | 'office'
  | 'garage'
  | 'hallway'
  | 'laundry'
  | 'storage';

export interface Door {
  wall: 'north' | 'south' | 'east' | 'west';
  position: number; // offset from wall start (0-1 ratio)
  width: number; // meters
}

export interface Window {
  wall: 'north' | 'south' | 'east' | 'west';
  position: number;
  width: number;
  height: number;
}

export interface Room {
  id: string;
  name: string;
  type: RoomType;
  width: number; // meters
  height: number; // meters
  x: number; // position in meters
  y: number; // position in meters
  color: string;
  doors: Door[];
  windows: Window[];
}

export interface FloorPlan {
  name: string;
  rooms: Room[];
}

export interface ComplianceCheck {
  rule: string;
  status: 'pass' | 'warning' | 'fail';
  message: string;
  details?: string;
}

export interface ComplianceReport {
  status: 'pass' | 'warning' | 'fail';
  checks: ComplianceCheck[];
}

export interface CostBreakdown {
  category: string;
  cost: number;
  percentage: number;
}

export interface CostEstimate {
  total: number;
  currency: string;
  breakdown: CostBreakdown[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  floorPlanData?: FloorPlan | null;
  complianceData?: ComplianceReport | null;
  costData?: CostEstimate | null;
}
