import { createClient } from '@supabase/supabase-js';

export async function querySupabase(context, { table, action, limit, payload }) {
  if (context.user?.role !== 'admin') throw new Response('Forbidden', {status:403});
  const { accessToken } = await context.getBase44().asServiceRole.connectors.getConnection('supabase');
  const ref = 'hwpziyppsjvewbyehyks';
  const keys = await fetch(`https://api.supabase.com/v1/projects/${ref}/api-keys`, {
    headers: { Authorization: `Bearer ${accessToken}` }
  });
  const key = keys.ok && (await keys.json()).find(item => item.name === 'service_role')?.api_key;
  if (!key) return Response.json({ error: 'Supabase project access unavailable' }, { status: 502 });
  const client = createClient(`https://${ref}.supabase.co`, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const query = client.from(table);
  const { data, error } = action === 'insert' ? await query.insert(payload).select() : table === 'project_inquiries' ? await query.select('*').order('created_at', {ascending:false}).limit(limit) : await query.select('*').limit(limit);
  if (error) return Response.json({ error: error.code === 'PGRST205' ? 'Table not found in DevProfile' : 'Supabase request failed', code: error.code }, { status: 400 });
  return Response.json({ data }, { headers: { 'Cache-Control': 'no-store' } });
}