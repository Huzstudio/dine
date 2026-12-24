import { z } from 'zod';

// Human-readable, case-sensitive IDs exclude 0/o and 1/i/l.
export const shortQrIdSchema = z.string().regex(/^[abcdefghjkmnpqrstuvwxyz23456789]{12}$/);
export const backendQrIdSchema = z.string().regex(/^[a-f0-9]{16}$/);
export const qrIdentitySchema = z.union([shortQrIdSchema, backendQrIdSchema, z.uuid()]);

export function qrIdentityColumn(identity: string): 'qr_id' | 'id' {
  return shortQrIdSchema.safeParse(identity).success ||
    backendQrIdSchema.safeParse(identity).success
    ? 'qr_id'
    : 'id';
}
