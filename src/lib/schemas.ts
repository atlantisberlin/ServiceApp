import { z } from 'zod'

export const DeviceCodeSchema = z.object({
  code: z
    .string()
    .min(1, 'Code required')
    .max(100, 'Code too long'),
})

export const SessionCreateSchema = z.object({
  operatorName: z
    .string()
    .min(1, 'Operator name required')
    .max(100, 'Operator name too long')
    .regex(/^[a-zA-Z0-9äöüßÄÖÜ\s\-]+$/, 'Invalid characters in operator name'),
})

// Ticket-Schemas (Reklamation/Revision/Werkstatt-Auftrag) folgen in Phase 2-4,
// sobald die echten WordPress-Formularfelder bestätigt sind — siehe Plan
// "Offene Punkte". Bewusst noch nicht spekulativ angelegt.
