import { z } from 'zod';

// Chat message validation schema
export const chatMessageSchema = z.object({
  message: z.string().min(1).max(5000),
  history: z.array(
    z.object({
      role: z.enum(['user', 'assistant']),
      content: z.string().max(10000),
    })
  ).optional(),
});

// Room validation schema
export const roomSchema = z.object({
  id: z.string().uuid().or(z.string().length(21)), // uuid or cuid
  name: z.string().min(1).max(100),
  type: z.enum([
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
  ]),
  width: z.number().positive().max(100),
  height: z.number().positive().max(100),
  x: z.number().min(-1000).max(1000),
  y: z.number().min(-1000).max(1000),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  doors: z.array(
    z.object({
      wall: z.enum(['north', 'south', 'east', 'west']),
      position: z.number().min(0).max(1),
      width: z.number().positive().max(5),
    })
  ).optional().default([]),
  windows: z.array(
    z.object({
      wall: z.enum(['north', 'south', 'east', 'west']),
      position: z.number().min(0).max(1),
      width: z.number().positive().max(5),
      height: z.number().positive().max(5),
    })
  ).optional().default([]),
});

// Floor plan validation schema
export const floorPlanSchema = z.object({
  name: z.string().min(1).max(200),
  rooms: z.array(roomSchema),
});

// Export types
export type ChatMessageInput = z.infer<typeof chatMessageSchema>;
export type RoomInput = z.infer<typeof roomSchema>;
export type FloorPlanInput = z.infer<typeof floorPlanSchema>;

/**
 * Validate and sanitize chat message input
 */
export function validateChatMessage(data: unknown): ChatMessageInput {
  return chatMessageSchema.parse(data);
}

/**
 * Validate and sanitize room input
 */
export function validateRoom(data: unknown): RoomInput {
  return roomSchema.parse(data);
}

/**
 * Validate and sanitize floor plan input
 */
export function validateFloorPlan(data: unknown): FloorPlanInput {
  return floorPlanSchema.parse(data);
}

/**
 * Safe validation that returns errors instead of throwing
 */
export function safeValidateChatMessage(data: unknown) {
  const result = chatMessageSchema.safeParse(data);
  return result;
}

/**
 * Sanitize user input to prevent XSS and injection attacks
 */
export function sanitizeInput(input: string): string {
  return input
    .replace(/[<>]/g, '') // Remove angle brackets
    .replace(/javascript:/gi, '') // Remove javascript: protocol
    .replace(/on\w+=/gi, '') // Remove event handlers
    .trim();
}
