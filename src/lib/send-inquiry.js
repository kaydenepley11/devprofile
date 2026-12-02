import { createServerFn } from '@tanstack/react-start';
import { z } from 'zod';
export const sendInquiry = createServerFn({method:'POST'})
 .validator(z.object({name:z.string().trim().min(1).max(100),email:z.string().trim().email().max(254),message:z.string().trim().min(1).max(4000)}))
 .handler(async ({context,data})=>{ const record=await context.getBase44().entities.ProjectInquiry.create(data); return {id:record.id}; });