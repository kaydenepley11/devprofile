import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";

const stages = ["New", "Contacted", "Interested", "Demo Built", "Client", "Not Interested"];
const websiteStatuses = ["No website", "Outdated website", "Has a good website", "Unknown"];

const prospectFields = z.object({
  company: z.string().trim().min(1).max(200),
  name: z.string().max(200).optional(),
  email: z.string().max(320).optional(),
  phone: z.string().max(80).optional(),
  website: z.string().max(500).optional(),
  website_status: z.enum(websiteStatuses).optional(),
  status: z.enum(stages).optional(),
  follow_up: z.string().max(30).optional(),
  notes: z.string().max(10000).optional(),
});

export const listProspects = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .handler(({ context }) => context.getBase44().entities.Prospect.filter(
    { created_by_id: context.user.id }, "-created_date", 500,
  ));

export const listProspectContacts = createServerFn({ method: "GET" })
  .middleware([requireUser])
  .validator(z.object({ cursor: z.string().max(2048).optional() }))
  .handler(async ({ data, context }) => {
    const page = await context.getBase44().entities.Prospect.filter(
      { created_by_id: context.user.id }, { sort: "company", limit: 50, cursor: data.cursor },
    );
    return {
      items: page.items.map(({ id, company, name, phone }) => ({ id, company, name, phone })),
      nextCursor: page.has_more ? page.next_cursor : null,
    };
  });

export const createProspect = createServerFn({ method: "POST" })
  .middleware([requireUser])
  .validator(prospectFields)
  .handler(({ data, context }) => context.getBase44().entities.Prospect.create(data));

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