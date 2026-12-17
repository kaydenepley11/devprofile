import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import SupabaseRows from '@/components/SupabaseRows';
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";
import { listProspects, createProspect, updateProspect, deleteProspect } from "@/lib/server-fns";
import {
  Activity, ArrowDown, ArrowUpRight, BriefcaseBusiness, CalendarDays,
  Check, ChevronDown, CirclePlus, Clipboard, Download, Filter, Globe,
  LayoutDashboard, Mail, MessageSquare, MoreHorizontal, Phone, Plus,
  Search, Sparkles, Target, Trash2, Users, X
} from "lucide-react";

export const Route = createFileRoute("/dashboard")({
  ssr: false,
  beforeLoad: requireSignedIn,
  errorComponent: AuthGateError,
  head: () => ({
    meta: [
      { title: "Business Dashboard — Kayden Epley" },
      { name: "description", content: "Manage business prospects, website demos, outreach, and follow-ups." },
    ],
  }),
  component: BusinessDashboard,
});

const stages = ["New", "Contacted", "Interested", "Demo Built", "Client", "Not Interested"];
const blankProspect = {
  business: "", contact: "", email: "", phone: "", website: "",
  websiteStatus: "No website", stage: "New", followUp: "", notes: "",
};

function BusinessDashboard() {
  const listRemoteProspects = useServerFn(listProspects);
  const createRemoteProspect = useServerFn(createProspect);
  const updateRemoteProspect = useServerFn(updateProspect);
  const deleteRemoteProspect = useServerFn(deleteProspect);
  const [prospects, setProspects] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [query, setQuery] = useState("");
  const [stageFilter, setStageFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(blankProspect);
  const [selectedId, setSelectedId] = useState(null);
  const [draftId, setDraftId] = useState(null);
  const [copied, setCopied] = useState(false);
  const [cloudError, setCloudError] = useState("");
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [showImport, setShowImport] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importSummary, setImportSummary] = useState("");

  function fromDatabase(record) {
    return {
      id: record.id,
      business: record.company || "", contact: record.name || "", email: record.email || "",
      phone: record.phone || "", website: record.website || "",
      websiteStatus: record.website_status || "Unknown", stage: record.status || "New",
      followUp: record.follow_up || "", notes: record.notes || "",
      createdAt: record.created_date,
    };
  }
  function toDatabase(prospect) {
    return {
      company: prospect.business, name: prospect.contact, email: prospect.email,
      phone: prospect.phone, website: prospect.website,
      website_status: prospect.websiteStatus, status: prospect.stage,
      follow_up: prospect.followUp, notes: prospect.notes,
    };
  }

  useEffect(() => {
    let cancelled = false;
    listRemoteProspects().then((records) => {
      if (!cancelled) {
        setProspects(records.map(fromDatabase));
        setLoaded(true);
      }
    }).catch(() => {
      if (!cancelled) setCloudError("Could not load your prospects from the cloud.");
    });
    return () => { cancelled = true; };
  }, [listRemoteProspects, loadAttempt]);

  const filtered = useMemo(() => prospects.filter((p) => {
    const matchesStage = stageFilter === "All" || p.stage === stageFilter;
    const haystack = [p.business, p.contact, p.email, p.phone, p.website].join(" ").toLowerCase();
    return matchesStage && haystack.includes(query.toLowerCase());
  }), [prospects, query, stageFilter]);

  const selected = prospects.find((p) => p.id === selectedId);
  const dueToday = prospects.filter((p) => p.followUp && p.followUp <= new Date().toISOString().slice(0, 10) && !["Client", "Not Interested"].includes(p.stage)).length;
  const demos = prospects.filter((p) => p.stage === "Demo Built").length;
  const clients = prospects.filter((p) => p.stage === "Client").length;
  const active = prospects.filter((p) => !["Client", "Not Interested"].includes(p.stage)).length;

  function openNew() {
    if (!loaded) return;
    setEditingId(null);
    setForm(blankProspect);
    setSaveError("");
    setShowForm(true);
  }
  function openEdit(p) {
    setEditingId(p.id);
    setForm({ ...blankProspect, ...p });
    setSaveError("");
    setShowForm(true);
  }
  async function saveProspect(event) {
    event.preventDefault();
    if (!form.business.trim() || !loaded || saving) return;
    setSaving(true);
    setSaveError("");
    try {
      if (editingId) {
        const updated = await updateRemoteProspect({ data: { id: editingId, ...toDatabase(form) } });
        setProspects((items) => items.map((p) => p.id === editingId ? fromDatabase(updated) : p));
      } else {
        const created = await createRemoteProspect({ data: toDatabase(form) });
        const item = fromDatabase(created);
        setProspects((items) => [item, ...items]);
        setSelectedId(item.id);
      }
      setShowForm(false);
    } catch {
      setSaveError("Could not save this prospect to the cloud. Please try again.");
    } finally {
      setSaving(false);
    }
  }
  async function updateStage(id, status) {
    setCloudError("");
    try {
      const updated = await updateRemoteProspect({ data: { id, status } });
      setProspects((items) => items.map((p) => p.id === id ? fromDatabase(updated) : p));
    } catch {
      setCloudError("Could not update the pipeline stage. Please try again.");
    }
  }
  async function removeProspect(id) {
    if (!window.confirm("Delete this prospect? This cannot be undone.")) return;
    setCloudError("");
    try {
      await deleteRemoteProspect({ data: { id } });
      setProspects((items) => items.filter((p) => p.id !== id));
      if (selectedId === id) setSelectedId(null);
    } catch {
      setCloudError("Could not delete this prospect. Please try again.");
    }
  }
  function makeDraft(p) {
    const greeting = p.contact ? `Hi ${p.contact},` : `Hi there,`;
    return `${greeting}\n\nI came across ${p.business} and wanted to reach out. I build professional websites for local businesses, helping customers quickly understand your services and get in touch.\n\nI would love to show you a website concept for ${p.business}. There is no pressure or obligation — just an opportunity to see what a refreshed online presence could look like.\n\nWould you be open to taking a quick look?\n\nThanks,\nKayden`;
  }
  async function copyDraft(p) {
    try {
      await navigator.clipboard.writeText(makeDraft(p));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }
  async function importCsvFile(file) {
    if (!file || importing) return;
    setImporting(true);
    setImportSummary("");
    try {
      const rows = parseProspectCsv(await file.text());
      const known = new Set(prospects.map((p) => p.business.trim().toLowerCase()));
      let added = 0, duplicates = 0, failed = 0;
      for (const row of rows) {
        const business = (row.business || row.company || "").trim();
        if (!business) { failed++; continue; }
        const key = business.toLowerCase();
        if (known.has(key)) { duplicates++; continue; }
        const status = row.websitestatus || row.website_status || "Unknown";
        const item = {
          business, contact: row.contact || row.owner || "", email: row.email || "",
          phone: row.phone || "", website: row.website || "",
          websiteStatus: ["No website", "Outdated website", "Has a good website", "Unknown"].includes(status) ? status : "Unknown",
          stage: "New", followUp: "",
          notes: [row.city, row.category, row.notes].filter(Boolean).join(" · "),
        };
        try {
          const created = await createRemoteProspect({ data: toDatabase(item) });
          known.add(key);
          added++;
          setProspects((current) => [fromDatabase(created), ...current]);
        } catch { failed++; }
      }
      setImportSummary(`Import complete: ${added} added, ${duplicates} duplicates skipped, ${failed} rows could not be imported.`);
    } catch {
      setImportSummary("Could not read this CSV. Please use the expected column headers and try again.");
    } finally {
      setImporting(false);
    }
  }

  function exportCsv() {
    const columns = ["business", "contact", "email", "phone", "website", "websiteStatus", "stage", "followUp", "notes"];
    const quote = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
    const csv = [columns.join(","), ...prospects.map((p) => columns.map((key) => quote(p[key])).join(","))].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url; a.download = "business-prospects.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-[#f5f7fb] text-slate-900">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-slate-200 bg-white px-5 py-6 lg:flex">
        <a href="/" className="flex items-center gap-3 text-lg font-black tracking-tight"><span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-950 text-sm text-white">KE.</span><span>Kayden Epley<small className="mt-0.5 block text-xs font-medium tracking-normal text-slate-400">WEBSITE STUDIO</small></span></a>
        <div className="mt-12 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">Workspace</div>
        <nav className="mt-3 space-y-1">
          <div className="flex items-center gap-3 rounded-xl bg-slate-950 px-3 py-3 text-sm font-semibold text-white"><LayoutDashboard size={17}/> Overview</div>
          <a href="#prospects" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-600 hover:bg-slate-100"><Users size={17}/> Prospects</a>
          <Link to="/contacts" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-600 hover:bg-slate-100"><Phone size={17}/> Contacts</Link>
          <a href="#follow-ups" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-600 hover:bg-slate-100"><CalendarDays size={17}/> Follow-ups</a>
          <a href="#outreach" className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-600 hover:bg-slate-100"><MessageSquare size={17}/> Outreach drafts</a>
        </nav>
        <div className="mt-auto rounded-2xl bg-slate-950 p-4 text-white">
          <div className="flex items-center gap-2 text-sm font-semibold"><Sparkles size={16}/> Build your pipeline</div>
          <p className="mt-2 text-xs leading-5 text-slate-300">Add businesses, track every conversation, and keep your next action visible.</p>
          <button onClick={openNew} disabled={!loaded} className="mt-4 w-full rounded-lg bg-white px-3 py-2 text-xs font-bold text-slate-950 hover:bg-slate-100">Add a prospect</button>
        </div>
      </aside>

      <main className="mx-auto max-w-[1500px] px-4 py-6 sm:px-7 lg:ml-64 lg:px-10 lg:py-9">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div><div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-indigo-600"><Activity size={14}/> Business workspace</div><h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Your pipeline<span className="text-indigo-600">.</span></h1><p className="mt-2 text-sm text-slate-500">Find the right businesses. Build relationships. Win projects.</p></div>
          <div className="flex items-center gap-2"><a href="/" className="hidden rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 sm:inline-flex">View portfolio <ArrowUpRight size={15} className="ml-2"/></a><button onClick={openNew} disabled={!loaded} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 hover:bg-indigo-700"><Plus size={17}/> Add business</button></div>
        </header>
        <Link to="/contacts" className="mt-4 inline-flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-sm font-semibold lg:hidden"><Phone size={16}/> Contacts</Link>

        {cloudError && <div role="alert" className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">{cloudError}{!loaded && <button type="button" className="ml-3 font-semibold underline" onClick={() => { setCloudError(""); setLoadAttempt((attempt) => attempt + 1); }}>Retry</button>}</div>}
        {!loaded && !cloudError && <div className="mt-6 rounded-xl border border-indigo-100 bg-white px-4 py-3 text-sm text-slate-600">Connecting to your secure cloud workspace…</div>}
        <section className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric icon={<Users size={18}/>} label="Total prospects" value={prospects.length} note="Businesses in your list" />
          <Metric icon={<Target size={18}/>} label="Active opportunities" value={active} note="Not closed or declined" />
          <Metric icon={<Globe size={18}/>} label="Demos in progress" value={demos} note="Website concepts built" />
          <Metric icon={<BriefcaseBusiness size={18}/>} label="Clients won" value={clients} note="Projects marked as clients" />
        </section>

        <section className="mt-6 grid gap-5 xl:grid-cols-[1.55fr_0.85fr]">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-lg font-bold">Pipeline overview</h2><p className="mt-1 text-xs text-slate-500">Track each business from first contact to client.</p></div><span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700">Live workspace</span></div>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
              {stages.map((stage) => <button key={stage} onClick={() => { setStageFilter(stageFilter === stage ? "All" : stage); document.getElementById("prospects")?.scrollIntoView({ behavior: "smooth" }); }} className={`rounded-xl border p-3 text-left transition ${stageFilter === stage ? "border-indigo-300 bg-indigo-50" : "border-slate-100 bg-slate-50 hover:border-slate-300"}`}><div className="text-[10px] font-semibold text-slate-500">{stage}</div><div className="mt-2 text-2xl font-black">{prospects.filter((p) => p.stage === stage).length}</div></button>)}
            </div>
          </div>
          <div id="follow-ups" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex items-center justify-between"><div><h2 className="text-lg font-bold">Follow-up reminder</h2><p className="mt-1 text-xs text-slate-500">Keep conversations moving.</p></div><CalendarDays className="text-indigo-600" size={20}/></div>
            <div className="mt-5 flex items-end gap-3"><div className="text-4xl font-black">{dueToday}</div><div className="pb-1 text-xs text-slate-500">due today or overdue</div></div>
            <button onClick={() => { setStageFilter("All"); document.getElementById("prospects")?.scrollIntoView({ behavior: "smooth" }); }} className="mt-4 text-sm font-bold text-indigo-600 hover:text-indigo-800">Review your prospect list <ArrowUpRight className="ml-1 inline" size={14}/></button>
          </div>
        </section>

        <SupabaseRows table="project_inquiries" title="Project inquiries" />
        <section id="prospects" className="mt-6 rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5 sm:p-6">
            <div><h2 className="text-lg font-bold">Business prospects</h2><p className="mt-1 text-xs text-slate-500">{filtered.length} businesses shown · Select a business to view its details</p></div>
            <div className="flex flex-wrap gap-2"><button onClick={() => { setImportSummary(""); setShowImport(true); }} disabled={!loaded} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">Import CSV</button><button onClick={exportCsv} className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"><Download size={14}/> Export CSV</button><button onClick={openNew} disabled={!loaded} className="inline-flex items-center gap-2 rounded-lg bg-slate-950 px-3 py-2 text-xs font-bold text-white hover:bg-slate-800"><CirclePlus size={14}/> New prospect</button></div>
          </div>
          <div className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:p-6">
            <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search business, contact, email..." className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"/></div>
            <div className="relative"><Filter className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14}/><select value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} className="w-full appearance-none rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-9 text-sm font-medium outline-none focus:border-indigo-400 sm:w-48"><option>All</option>{stages.map((s) => <option key={s}>{s}</option>)}</select><ChevronDown className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={14}/></div>
          </div>
          {!loaded ? null : filtered.length === 0 ? <div className="px-6 py-14 text-center"><div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-600"><BriefcaseBusiness size={22}/></div><h3 className="mt-4 font-bold">{prospects.length ? "No matching businesses" : "Your pipeline starts here"}</h3><p className="mx-auto mt-2 max-w-sm text-sm text-slate-500">{prospects.length ? "Try another search or filter." : "Add your first local business to start tracking website opportunities and outreach."}</p>{!prospects.length && <button onClick={openNew} disabled={!loaded} className="mt-5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white">Add your first prospect</button>}</div> :
            <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left"><thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-400"><tr><th className="px-6 py-3">Business</th><th className="px-4 py-3">Website</th><th className="px-4 py-3">Pipeline stage</th><th className="px-4 py-3">Next follow-up</th><th className="px-4 py-3">Contact</th><th className="px-5 py-3"></th></tr></thead><tbody className="divide-y divide-slate-100">{filtered.map((p) => <tr key={p.id} onClick={() => setSelectedId(p.id)} className={`cursor-pointer transition hover:bg-slate-50 ${selectedId === p.id ? "bg-indigo-50/60" : ""}`}><td className="px-6 py-4"><div className="font-bold text-slate-800">{p.business}</div><div className="mt-1 text-xs text-slate-400">{p.contact || "Contact not added"}</div></td><td className="px-4 py-4"><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${p.websiteStatus === "No website" ? "bg-amber-50 text-amber-700" : p.websiteStatus === "Outdated website" ? "bg-orange-50 text-orange-700" : "bg-emerald-50 text-emerald-700"}`}>{p.websiteStatus}</span></td><td className="px-4 py-4"><select aria-label={`Stage for ${p.business}`} onClick={(e) => e.stopPropagation()} value={p.stage} onChange={(e) => updateStage(p.id, e.target.value)} className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-semibold outline-none focus:border-indigo-400">{stages.map((s) => <option key={s}>{s}</option>)}</select></td><td className="px-4 py-4 text-xs text-slate-500">{p.followUp || "Not set"}</td><td className="px-4 py-4 text-xs text-slate-500">{p.email || p.phone || "—"}</td><td className="px-5 py-4 text-right"><button onClick={(e) => { e.stopPropagation(); setSelectedId(p.id); }} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-800" aria-label="View details"><MoreHorizontal size={17}/></button></td></tr>)}</tbody></table></div>}
        </section>

        {selected && <section className="mt-6 rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><div className="text-[10px] font-bold uppercase tracking-[0.18em] text-indigo-600">Prospect details</div><h2 className="mt-1 text-xl font-black">{selected.business}</h2><p className="mt-1 text-xs text-slate-500">Added {new Date(selected.createdAt).toLocaleDateString()}</p></div><div className="flex gap-2"><button onClick={() => openEdit(selected)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold">Edit details</button><button onClick={() => removeProspect(selected.id)} className="rounded-lg border border-red-100 px-3 py-2 text-xs font-bold text-red-600"><Trash2 size={14}/></button><button onClick={() => setSelectedId(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={17}/></button></div></div><div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"><Detail icon={<Users size={15}/>} label="Contact" value={selected.contact}/><Detail icon={<Mail size={15}/>} label="Email" value={selected.email}/><Detail icon={<Phone size={15}/>} label="Phone" value={selected.phone}/><Detail icon={<Globe size={15}/>} label="Website" value={selected.website}/></div><div className="mt-5 grid gap-4 lg:grid-cols-2"><div className="rounded-xl bg-slate-50 p-4"><div className="text-xs font-bold text-slate-500">Notes</div><p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{selected.notes || "No notes yet."}</p></div><div id="outreach" className="rounded-xl bg-indigo-50/70 p-4"><div className="flex items-center gap-2 text-xs font-bold text-indigo-800"><Sparkles size={15}/> Personalized outreach starter</div><p className="mt-2 text-sm leading-6 text-slate-600">Create a first-draft introduction for {selected.business}. Review and personalize it before sending.</p><button onClick={() => { setDraftId(selected.id); copyDraft(selected); }} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white hover:bg-indigo-700"><Clipboard size={14}/>{copied && draftId === selected.id ? "Copied draft" : "Copy email draft"}</button></div></div></section>}

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 py-5 text-xs text-slate-400"><span>KE. Business Workspace</span><span>{loaded ? "Prospects are stored in the cloud and private to your account." : ""}</span></footer>
      </main>

      {showImport && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"><div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between"><div><h2 className="text-xl font-black">Import business prospects</h2><p className="mt-1 text-sm text-slate-500">Upload a CSV file. Existing business names are skipped automatically.</p></div><button type="button" onClick={() => setShowImport(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={18}/></button></div><div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5"><input type="file" accept=".csv,text/csv" disabled={importing} onChange={(e) => importCsvFile(e.target.files?.[0])} className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-600 file:px-3 file:py-2 file:text-xs file:font-bold file:text-white"/><p className="mt-3 text-xs leading-5 text-slate-500">CSV columns: business, contact, email, phone, website, websiteStatus, city, category, notes. Only business is required.</p></div>{importing && <p className="mt-4 text-sm font-semibold text-indigo-600">Importing into your cloud database…</p>}{importSummary && <p role="status" className="mt-4 rounded-xl bg-indigo-50 p-3 text-sm font-semibold text-indigo-800">{importSummary}</p>}<div className="mt-5 flex justify-end"><button type="button" onClick={() => setShowImport(false)} disabled={importing} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold">Close</button></div></div></div>}
      {showForm && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/50 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) setShowForm(false); }}><form onSubmit={saveProspect} className="my-6 w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl"><div className="flex items-start justify-between"><div><h2 className="text-xl font-black">{editingId ? "Edit business" : "Add a business"}</h2><p className="mt-1 text-sm text-slate-500">Save the details you need to follow up.</p></div><button type="button" onClick={() => setShowForm(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={18}/></button></div><div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Field label="Company name *"><input required autoFocus value={form.business} onChange={(e) => setForm({ ...form, business: e.target.value })} placeholder="Example: Smith Roofing" className={inputClass}/></Field>
        <Field label="Contact name"><input value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} placeholder="Owner or manager" className={inputClass}/></Field>
        <Field label="Email"><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="owner@business.com" className={inputClass}/></Field>
        <Field label="Phone"><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="(402) 555-0123" className={inputClass}/></Field>
        <Field label="Current website"><input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://..." className={inputClass}/></Field>
        <Field label="Website status"><select value={form.websiteStatus} onChange={(e) => setForm({ ...form, websiteStatus: e.target.value })} className={inputClass}><option>No website</option><option>Outdated website</option><option>Has a good website</option><option>Unknown</option></select></Field>
        <Field label="Status"><select value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })} className={inputClass}>{stages.map((s) => <option key={s}>{s}</option>)}</select></Field>
        <Field label="Next follow-up date"><input type="date" value={form.followUp} onChange={(e) => setForm({ ...form, followUp: e.target.value })} className={inputClass}/></Field>
        <div className="sm:col-span-2"><Field label="Notes"><textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Services, website issues, conversation notes, ideas for their demo..." className={inputClass}/></Field></div>
      </div>{saveError && <p role="alert" className="mt-4 text-sm text-red-600">{saveError}</p>}<div className="mt-6 flex justify-end gap-2"><button type="button" onClick={() => setShowForm(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold">Cancel</button><button type="submit" disabled={saving} className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-60">{saving ? "Saving…" : editingId ? "Save changes" : "Save prospect"}</button></div></form></div>}
    </div>
  );
}

function parseProspectCsv(text) {
  const lines = [];
  let row = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"' && quoted && text[i + 1] === '"') { cell += '"'; i++; }
    else if (char === '"') quoted = !quoted;
    else if (char === "," && !quoted) { row.push(cell); cell = ""; }
    else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); if (row.some((v) => v.trim())) lines.push(row);
      row = []; cell = "";
    } else cell += char;
  }
  row.push(cell); if (row.some((v) => v.trim())) lines.push(row);
  if (lines.length < 2) return [];
  const headers = lines.shift().map((h) => h.trim().toLowerCase().replace(/[ _-]/g, ""));
  return lines.map((values) => Object.fromEntries(headers.map((header, i) => [header, (values[i] || "").trim()])));
}

const inputClass = "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100";
function Field({ label, children }) { return <label className="block text-xs font-bold text-slate-600">{label}{children}</label>; }
function Metric({ icon, label, value, note }) { return <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><span className="text-xs font-semibold text-slate-500">{label}</span><span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-50 text-indigo-600">{icon}</span></div><div className="mt-4 text-3xl font-black tracking-tight">{value}</div><div className="mt-1 text-[11px] text-slate-400">{note}</div></div>; }
function Detail({ icon, label, value }) { return <div className="rounded-xl border border-slate-100 p-3"><div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">{icon}{label}</div><div className="mt-2 break-words text-sm font-semibold text-slate-700">{value || "Not added"}</div></div>; }