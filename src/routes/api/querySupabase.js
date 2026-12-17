import { createFileRoute } from '@tanstack/react-router';

import { z } from 'zod';
import { requireUserRoute } from '@/lib/auth-middleware';

const requestSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('select'), table: z.enum(['project_inquiries', 'prospects']), limit: z.number().int().min(1).max(100).default(50) }).strict(),
  z.object({ action: z.literal('insert'), table: z.enum(['project_inquiries', 'prospects']), payload: z.record(z.string().regex(/^[a-zA-Z_][a-zA-Z0-9_]{0,62}$/), z.union([z.string().max(10000), z.number(), z.boolean(), z.null()])).refine(row => Object.keys(row).length > 0 && Object.keys(row).length <= 30) }).strict()
]);

export const Route = createFileRoute('/api/querySupabase')({ server: { middleware: [requireUserRoute], handlers: {
  POST: async ({ request, context }) => {
    if (context.user.role !== 'admin') return Response.json({ error: 'Admin access required' }, { status: 403 });
    const input = requestSchema.safeParse(await request.json().catch(() => null));
    if (!input.success) return Response.json({ error: 'Invalid table, action or payload' }, { status: 400 });
    const { querySupabase } = await import('@/lib/querySupabase.server');
    return querySupabase(context, input.data);
  }
} } });