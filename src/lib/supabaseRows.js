import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
import { requireUser } from '@/lib/auth-middleware';
import { querySupabase } from '@/lib/querySupabase.server';

export const fetchRows = createServerFn({method:'POST'}).middleware([requireUser])
  .validator(z.object({ table:z.enum(['prospects','project_inquiries']) }))
  .handler(async ({context,data}) => {
    const response = await querySupabase(context, {table:data.table, action:'select', limit:100});
    if (!response.ok) throw new Error('Could not load rows');
    return (await response.json()).data;
  });