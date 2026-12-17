import { MessageSquare } from "lucide-react";

function smsRecipient(phone) {
  const value = (phone ?? "").trim();
  if (!/^\+?[\d().\s-]+$/.test(value)) return null;
  const number = value.replace(/[^+\d]/g, "");
  return /^\+?\d{7,15}$/.test(number) ? number : null;
}

export default function ProspectContactList({ contacts }) {
  return (
    <ul className="divide-y divide-border">
      {contacts.map(({ id, company, name, phone }) => {
        const recipient = smsRecipient(phone);
        return (
          <li key={id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6">
            <div className="min-w-0 break-words">
              <p className="font-semibold">{company}</p>
              {name && <p className="text-sm text-muted-foreground">{name}</p>}
              <p className="text-sm text-muted-foreground">{phone?.trim() || "No phone number"}</p>
            </div>
            {recipient ? (
              <a href={`sms:${recipient}`} aria-label={`Text ${name || company}`} className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-semibold hover:bg-muted">
                <MessageSquare size={16} aria-hidden="true" /> Text
              </a>
            ) : phone?.trim() ? <span className="text-xs text-muted-foreground">Can't text this number</span> : null}
          </li>
        );
      })}
    </ul>
  );
}