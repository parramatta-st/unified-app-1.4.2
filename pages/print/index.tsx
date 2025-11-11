import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { Tile } from '../../components/Tiles';
import { fetchCSV } from '../../lib/csv';
import { useEffect, useMemo, useRef, useState } from 'react';

type Contact = { id?:string; firstName?:string; lastName?:string; parentName?:string; parentEmail?:string; years?:string; pronouns?:string };
type Item = { id:number; subject:string; topic:string; year:string; type?:string; item_type?:string; name?:string; path?:string; page_count?:number; file_bytes?:number; active?:number };

const CONTACTS_URL = process.env.NEXT_PUBLIC_CONTACTS_CSV_URL || "";

export default function PrintPage() {
  const [status, setStatus] = useState<string>('Checking…');
  const [qty, setQty] = useState<number>(1);
  const [student, setStudent] = useState('');
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [catalog, setCatalog] = useState<Item[]>([]);
  const [busy, setBusy] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  // Selections
  const [year, setYear] = useState<string | null>(null);
  const [subject, setSubject] = useState<string | null>(null);
  const [topic, setTopic] = useState<string | null>(null);

  const selectedKey = `${year || ''}|${subject || ''}|${topic || ''}`;

  function clearAll() {
    setYear(null); setSubject(null); setTopic(null);
    setQty(1); setStudent('');
    topRef.current?.scrollIntoView({ behavior: 'smooth' });
  }

  async function refresh() {
    setStatus('Checking…');
    try {
      const h = await fetch('/api/print-proxy?action=health').then(r => r.json());
      if (!h?.ok) throw new Error('Not connected');
      setStatus(`Connected · ${h.printer || 'Printer'}`);
      const c = await fetch('/api/print-proxy?action=catalog').then(r => r.json());
      setCatalog(c?.items || []);
    } catch (e:any) {
      setStatus('Not Connected');
    }
  }

  useEffect(() => {
    refresh();
    (async () => {
      if (CONTACTS_URL) setContacts(await fetchCSV<Contact>(CONTACTS_URL));
    })();
  }, []);

  // Distinct sets from catalog
  const years = useMemo(() => Array.from(new Set(catalog.map(i => i.year))).sort(), [catalog]);
  const subjects = useMemo(() => Array.from(new Set(catalog.filter(i => !year || i.year===year).map(i => i.subject))).sort(), [catalog, year]);
  const topics = useMemo(() => Array.from(new Set(catalog.filter(i => (!year || i.year===year) && (!subject || i.subject===subject)).map(i => i.topic))).sort(), [catalog, year, subject]);

  const itemsForTopic = useMemo(() => {
    return catalog.filter(i =>
      (!year || i.year===year) && (!subject || i.subject===subject) && (!topic || i.topic===topic)
    ).map(i => ({...i, type: i.type || i.item_type || 'Lesson', name: i.name || (i.type || i.item_type || 'Lesson')}));
  }, [catalog, year, subject, topic]);

  const canPrint = !!student && qty>=1 && status.startsWith('Connected');

  async function printOne(material_id:number) {
    if (!canPrint) return;
    setBusy(true);
    try {
      const body = { material_id, qty, meta: { student } };
      const r = await fetch('/api/print-proxy?action=print', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(body) });
      const j = await r.json();
      if (!j?.ok) throw new Error(j?.error || 'Print failed');
    } finally { setBusy(false); }
  }

  async function printTopic() {
    if (!canPrint || !year || !subject || !topic) return;
    setBusy(true);
    try {
      // prefer /print-topic if available, else fallback to client-side batching
      const payload = { year, subject, topic, qty, meta:{ student }, types: ["Lesson","Revision","Homework"] };
      const r = await fetch('/api/print-proxy?action=print-topic', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify(payload) });
      if (r.ok) {
        const j = await r.json();
        if (!j?.ok) throw new Error(j?.error || 'Topic print failed');
      } else {
        // fallback
        for (const it of itemsForTopic) {
          if (["Lesson","Revision","Homework"].includes(it.type || "")) {
            await printOne(it.id);
          }
        }
      }
    } finally { setBusy(false); }
  }

  const studentOptions = useMemo(() => {
    return contacts.map(c => {
      const full = [c.firstName, c.lastName].filter(Boolean).join(" ").trim();
      const label = [full || c.id, c.parentEmail].filter(Boolean).join(" — ");
      return { value: full, label };
    });
  }, [contacts]);

  return (
    <div className="min-h-screen bg-black text-neutral-100">
      <Header />
      <div ref={topRef} />
      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {/* Status & controls */}
        <section className="grid md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-4">
            <div className="text-xl font-semibold mb-2">Status</div>
            <div className="px-3 py-2 rounded-md bg-neutral-950 border border-neutral-800">{status}</div>
            <div className="mt-3 flex gap-2">
              <button onClick={refresh} className="btn-outline">Refresh</button>
              <button onClick={clearAll} className="btn-outline">Clear</button>
              <a href="#top" onClick={(e)=>{e.preventDefault(); topRef.current?.scrollIntoView({behavior:'smooth'});}} className="btn-outline">Return to top</a>
            </div>
          </div>
          <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-4">
            <div className="text-xl font-semibold mb-2">Quantity</div>
            <input type="number" min={1} max={50} value={qty} onChange={e=>setQty(parseInt(e.target.value||'1',10))} className="w-32 rounded-md bg-neutral-950 border border-neutral-800 px-3 py-2" />
            <div className="text-xs text-neutral-400 mt-1">1–50 copies per request.</div>
          </div>
        </section>

        {/* Student */}
        <section className="rounded-2xl border border-neutral-800 bg-neutral-900 p-4">
          <div className="text-xl font-semibold mb-3">Student (required)</div>
          <input list="students" value={student} onChange={e=>setStudent(e.target.value)} placeholder="Search or type student name…" className="w-full rounded-md bg-neutral-950 border border-neutral-800 px-3 py-2" required />
          <datalist id="students">
            {studentOptions.map((o,i)=>(<option key={i} value={o.value}>{o.label}</option>))}
          </datalist>
          {!student && <div className="text-sm text-red-400 mt-2">Select a student before printing.</div>}
        </section>

        {/* Year tiles */}
        <section className="rounded-2xl border border-neutral-800 bg-neutral-900 p-4">
          <div className="text-2xl font-semibold mb-3">Select a Year</div>
          <div className="grid md:grid-cols-2 gap-4">
            {years.map(y => (
              <Tile key={y} label={y} selected={y===year} onClick={()=>{ setYear(y); setSubject(null); setTopic(null); }} />
            ))}
          </div>
        </section>

        {/* Subject tiles */}
        {year && (
          <section className="rounded-2xl border border-neutral-800 bg-neutral-900 p-4">
            <div className="text-2xl font-semibold mb-3">Select a Subject</div>
            <div className="grid md:grid-cols-2 gap-4">
              {subjects.map(s => (
                <Tile key={s} label={s} selected={s===subject} onClick={()=>{ setSubject(s); setTopic(null); }} />
              ))}
            </div>
          </section>
        )}

        {/* Topic tiles */}
        {year && subject && (
          <section className="rounded-2xl border border-neutral-800 bg-neutral-900 p-4">
            <div className="text-2xl font-semibold mb-3">Select a Topic</div>
            <div className="grid md:grid-cols-2 gap-4">
              {topics.map(t => (
                <Tile key={t} label={t} selected={t===topic} onClick={()=> setTopic(t)} />
              ))}
            </div>
          </section>
        )}

        {/* Items + print topic */}
        {year && subject && topic && (
          <section className="rounded-2xl border border-neutral-800 bg-neutral-900 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">{subject} · {topic} · {year}</h2>
              <button onClick={printTopic} disabled={!canPrint || busy} className="btn">Print Topic (L+R+H)</button>
            </div>
            <div className="divide-y divide-neutral-800">
              <div className="grid grid-cols-12 text-sm text-neutral-400 px-2 py-2">
                <div className="col-span-3">Type</div>
                <div className="col-span-7">Name</div>
                <div className="col-span-2 text-right">Action</div>
              </div>
              {itemsForTopic.map(it => (
                <div key={it.id} className="grid grid-cols-12 items-center px-2 py-3">
                  <div className="col-span-3">{it.type}</div>
                  <div className="col-span-7">{it.name}</div>
                  <div className="col-span-2 text-right">
                    <button disabled={!canPrint || busy} onClick={()=>printOne(it.id)} className="btn">Print</button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <Footer />
      </main>
    </div>
  );
}
