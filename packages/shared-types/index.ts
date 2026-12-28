export type Tier = 'low' | 'mid' | 'ultra';
export type CamMode = 'chase' | 'hood' | 'cinematic';
export type Input = { steer: number; gas: number; brake: number; drift: boolean; nitro: boolean };
export type Snapshot = { id?: string; gone?: boolean; p: number[]; q: number[] };
export type Block = { x: number; z: number; w: number; d: number; h: number; yaw: number };
export type City = { attribution: string; spawn: number[]; palms: number[][]; chunks: Record<string, Block[]> };
export const MAX_SPEED = 70; // m/s; the server rejects faster movement
