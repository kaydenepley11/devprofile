import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const stages = ["New", "Contacted", "Interested", "Demo Built", "Client", "Not Interested"];
const websiteStatuses = ["No website", "Outdated website", "Has a good website", "Unknown"];

const prospectFields = z.object({
  business: z.string().trim().min(1).max(200),
  contact: z.string().max(200).optional().default(""),
  email: z.string().max(320).optional().default(""),
  phone: z.string().max(80).optional().default(""),
  website: z.string().max(500).optional().default(""),
  website_status: z.enum(websiteStatuses).optional().default("Unknown"),
  stage: z.enum(stages).optional().default("New"),
  follow_up: z.string().max(30).optional().default(""),
  notes: z.string().max(10000).optional().default(""),
  legacy_id: z.string().max(100).optional(),
});

export const listProspects = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(({ context }) => context.getBase44().entities.Prospect.list("-created_date", 500));

export const createProspect = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(prospectFields)
  .handler(({ data, context }) => context.getBase44().entities.Prospect.create(data));

export const importProspects = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ prospects: z.array(prospectFields).max(500) }))
  .handler(({ data, context }) => data.prospects.length
    ? context.getBase44().entities.Prospect.bulkCreate(data.prospects)
    : Promise.resolve([]));

export const updateProspect = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(prospectFields.partial().extend({ id: z.string().min(1) }))
  .handler(({ data, context }) => {
    const { id, ...patch } = data;
    return context.getBase44().entities.Prospect.update(id, patch);
  });

export const deleteProspect = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(z.object({ id: z.string().min(1) }))
  .handler(({ data, context }) => context.getBase44().entities.Prospect.delete(data.id));
