import { createFileRoute } from '@tanstack/react-router';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';
import { requireUserRoute } from '@/lib/auth-middleware';

const requestSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('select'), table: z.enum(['project_inquiries', 'prospects']), limit: z.number().int().min(1).max(100).default(50) }).strict(),
  z.object({ action: z.literal('insert'), table: z.enum(['project_inquiries', 'prospects']), payload: z.record(z.string().regex(/^[a-zA-Z_][a-zA-Z0-9_]{0,62}$/), z.union([z.string().max(10000), z.number(), z.boolean(), z.null()])).refine(row => Object.keys(row).length > 0 && Object.keys(row).length <= 30) }).strict()
]);

async function querySupabase({ request, context }) {
  if (context.user.role !== 'admin') return Response.json({ error: 'Admin access required' }, { status: 403 });
  const input = requestSchema.safeParse(await request.json().catch(() => null));
  if (!input.success) return Response.json({ error: 'Invalid table, action or payload' }, { status: 400 });
  const { accessToken } = await context.getBase44().asServiceRole.connectors.getConnection('supabase');
  const ref = 'hwpziyppsjvewbyehyks';
  const keys = await fetch(`https://api.supabase.com/v1/projects/${ref}/api-keys`, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  const key = keys.ok && (await keys.json()).find(item => item.name === 'service_role')?.api_key;
  if (!key) return Response.json({ error: 'Supabase project access unavailable' }, { status: 502 });
  const client = createClient(`https://${ref}.supabase.co`, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const { table, action, limit, payload } = input.data;
  const query = client.from(table);
  const { data, error } = action === 'select' ? await query.select('*').limit(limit) : await query.insert(payload).select();
  if (error) return Response.json({ error: error.code === 'PGRST205' ? 'Table not found in DevProfile' : 'Supabase request failed', code: error.code }, { status: 400 });
  return Response.json({ data }, { headers: { 'Cache-Control': 'no-store' } });
}

export const Route = createFileRoute('/api/querySupabase')({ server: { middleware: [requireUserRoute], handlers: { POST: querySupabase } } });