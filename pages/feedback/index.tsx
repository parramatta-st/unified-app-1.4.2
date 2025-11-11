import Header from '../../components/Header';
import Footer from '../../components/Footer';
import { fetchCSV } from '../../lib/csv';
import { renderTokens } from '../../lib/tokens';
import { useEffect, useMemo, useRef, useState } from 'react';

type Contact = { id?:string; firstName?:string; lastName?:string; parentName?:string; parentEmail?:string; years?:string; pronouns?:string };
type Curr = { year:string; subject:string; strand:string; lesson:string; topic:string; template1?:string; template2?:string; template3?:string };

const CONTACTS_URL = process.env.NEXT_PUBLIC_CONTACTS_CSV_URL || "";
const CURR_URL = process.env.NEXT_PUBLIC_CURRICULUM_CSV_URL || "";
const REFRESH_MS = parseInt(process.env.NEXT_PUBLIC_SHEET_REFRESH_MS || "300000", 10);

export default function FeedbackPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [curr, setCurr] = useState<Curr[]>([]);
  const [student, setStudent] = useState('');
  const [year, setYear] = useState('');
  const [subject, setSubject] = useState('');
  const [strand, setStrand] = useState('');
  const [lesson, setLesson] = useState('');
  const [topic, setTopic] = useState('');
  const [custom, setCustom] = useState('');
  const [template, setTemplate] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const topRef = useRef<HTMLDivElement>(null);

  const tutor = (typeof window!=='undefined' && localStorage.getItem('st_tutor')) || '';
  const centre = (typeof window!=='undefined' && localStorage.getItem('st_campus')) || (process.env.NEXT_PUBLIC_CAMPUS_NAME || 'Success Tutoring');

  function clearAll() {
    setStudent(''); setYear(''); setSubject(''); setStrand(''); setLesson(''); setTopic('');
    setCustom(''); setTemplate('');
    topRef.current?.scrollIntoView({behavior:'smooth'});
  }

  // load CSVs
  useEffect(() => {
    let timer: any;
    const load = async () => {
      if (CONTACTS_URL) setContacts(await fetchCSV<Contact>(CONTACTS_URL));
      if (CURR_URL) setCurr(await fetchCSV<Curr>(CURR_URL));
    };
    load();
    timer = setInterval(load, Math.max(REFRESH_MS, 60000));
    return () => clearInterval(timer);
  }, []);

  // Dropdown options
  const years = useMemo(() => [...new Set(curr.map(c => c.year))], [curr]);
  const subjects = useMemo(() => [...new Set(curr.filter(c => !year || c.year===year).map(c => c.subject))], [curr, year]);
  const strands = useMemo(() => [...new Set(curr.filter(c => (!year || c.year===year) && (!subject || c.subject===subject)).map(c => c.strand))], [curr, year, subject]);
  const lessons = useMemo(() => curr.filter(c => (!year || c.year===year) && (!subject || c.subject===subject) && (!strand || c.strand===strand)), [curr, year, subject, strand]);
  const studentOptions = useMemo(() => {
    return contacts.map(c => {
      const full = [c.firstName, c.lastName].filter(Boolean).join(" ").trim();
      const label = [full || c.id, c.parentEmail].filter(Boolean).join(" — ");
      return { value: full, label, pronouns: c.pronouns || "" };
    });
  }, [contacts]);

  useEffect(() => {
    // auto-fill topic & templates when lesson picked
    const row = lessons.find(l => l.lesson === lesson);
    setTopic(row?.topic || '');
    setTemplate('');
    setCustom('');
  }, [lesson]);

  const currentRow = useMemo(() => lessons.find(l => l.lesson === lesson), [lessons, lesson]);
  const studentRow = useMemo(() => studentOptions.find(s => s.value === student), [studentOptions, student]);

  const rendered = useMemo(() => {
    const base = template || custom || '';
    return renderTokens(base, {
      name: student || '',
      topic: topic || currentRow?.topic || '',
      tutor: tutor || '',
      centre: centre || '',
      pronouns: studentRow?.pronouns || ''
    });
  }, [template, custom, student, topic, currentRow, tutor, centre, studentRow]);

  async function send() {
    if (!student) return alert('Pick a student first.');
    setBusy(true);
    try {
      const res = await fetch('/api/send-feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          toName: student,
          toEmail: contacts.find(c => (c.firstName + ' ' + c.lastName).trim() === student)?.parentEmail || '',
          subject: `${year || ''} ${subject || ''} – ${topic || 'Lesson Topic'}`.trim(),
          message: rendered
        })
      });
      if (!res.ok) throw new Error('Failed to send');
      alert('Sent ✔');
    } catch (e:any) {
      alert(e?.message || 'Failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-black text-neutral-100">
      <Header />
      <div ref={topRef} />
      <main className="max-w-6xl mx-auto px-4 py-6 space-y-6">
        {/* Flow row */}
        <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-4">
          <div className="grid md:grid-cols-4 gap-4">
            <div>
              <label className="block text-sm mb-1">Student</label>
              <input list="students" value={student} onChange={e=>setStudent(e.target.value)} placeholder="Search student…" className="w-full rounded-md bg-neutral-950 border border-neutral-800 px-3 py-2" />
              <datalist id="students">
                {studentOptions.map((o,i)=>(<option key={i} value={o.value}>{o.label}</option>))}
              </datalist>
            </div>
            <div>
              <label className="block text-sm mb-1">Year</label>
              <select value={year} onChange={e=>setYear(e.target.value)} className="w-full rounded-md bg-neutral-950 border border-neutral-800 px-3 py-2">
                <option value="">Select year…</option>
                {years.map(y=>(<option key={y} value={y}>{y}</option>))}
              </select>
            </div>
            <div>
              <label className="block text-sm mb-1">Subject</label>
              <select value={subject} onChange={e=>setSubject(e.target.value)} className="w-full rounded-md bg-neutral-950 border border-neutral-800 px-3 py-2">
                <option value="">Select subject…</option>
                {subjects.map(s=>(<option key={s} value={s}>{s}</option>))}
              </select>
            </div>
            <div>
              <label className="block text-sm mb-1">Strand</label>
              <select value={strand} onChange={e=>setStrand(e.target.value)} className="w-full rounded-md bg-neutral-950 border border-neutral-800 px-3 py-2">
                <option value="">Select strand…</option>
                {strands.map(s=>(<option key={s} value={s}>{s}</option>))}
              </select>
            </div>
            <div>
              <label className="block text-sm mb-1">Lesson</label>
              <select value={lesson} onChange={e=>setLesson(e.target.value)} className="w-full rounded-md bg-neutral-950 border border-neutral-800 px-3 py-2">
                <option value="">Select lesson…</option>
                {lessons.map(l=>(<option key={l.lesson} value={l.lesson}>{l.lesson}</option>))}
              </select>
            </div>
            <div>
              <label className="block text-sm mb-1">Topic</label>
              <input value={topic} onChange={e=>setTopic(e.target.value)} className="w-full rounded-md bg-neutral-950 border border-neutral-800 px-3 py-2" placeholder="Topic…" />
            </div>
          </div>
        </div>

        {/* Templates */}
        <div className="grid md:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-4">
            <div className="text-sm text-neutral-400 mb-2">Template 1</div>
            <textarea value={currentRow?.template1 || ''} onChange={()=>{}} className="w-full h-40 rounded-md bg-neutral-950 border border-neutral-800 px-3 py-2" readOnly />
            <button className="btn-outline mt-3" onClick={()=>setTemplate(currentRow?.template1 || '')}>Use this</button>
          </div>
          <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-4">
            <div className="text-sm text-neutral-400 mb-2">Template 2</div>
            <textarea value={currentRow?.template2 || ''} onChange={()=>{}} className="w-full h-40 rounded-md bg-neutral-950 border border-neutral-800 px-3 py-2" readOnly />
            <button className="btn-outline mt-3" onClick={()=>setTemplate(currentRow?.template2 || '')}>Use this</button>
          </div>
          <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-4">
            <div className="text-sm text-neutral-400 mb-2">Template 3</div>
            <textarea value={currentRow?.template3 || ''} onChange={()=>{}} className="w-full h-40 rounded-md bg-neutral-950 border border-neutral-800 px-3 py-2" readOnly />
            <button className="btn-outline mt-3" onClick={()=>setTemplate(currentRow?.template3 || '')}>Use this</button>
          </div>
        </div>

        {/* Custom */}
        <div className="grid md:grid-cols-2 gap-4">
          <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-4">
            <div className="text-sm text-neutral-400 mb-2">Custom message</div>
            <textarea value={custom} onChange={e=>setCustom(e.target.value)} className="w-full h-40 rounded-md bg-neutral-950 border border-neutral-800 px-3 py-2" placeholder="Write a custom message…" />
            <div className="text-xs text-neutral-500 mt-2">
              Tokens: {'{name} {topic} {they} {them} {their} {theirs} {themself} {is_are} {has_have} {does_do}'}. Capitalized forms also work.
            </div>
            <div className="flex gap-2 mt-3">
              <button className="btn-outline" onClick={clearAll}>Clear</button>
              <a href="#top" onClick={(e)=>{e.preventDefault(); topRef.current?.scrollIntoView({behavior:'smooth'});}} className="btn-outline">Return to top</a>
            </div>
          </div>

          <div className="rounded-2xl border border-neutral-800 bg-neutral-900 p-4">
            <div className="text-sm text-neutral-400 mb-2">Email Preview</div>
            <div className="text-xs text-neutral-500 mb-2">Subject</div>
            <input readOnly value={`${year || ''} ${subject || ''} – ${topic || 'Lesson Topic'}`.trim()} className="w-full rounded-md bg-neutral-950 border border-neutral-800 px-3 py-2 mb-2" />
            <div className="text-xs text-neutral-500 mb-2">Body</div>
            <textarea readOnly className="w-full h-56 rounded-md bg-neutral-950 border border-neutral-800 px-3 py-2">{rendered}</textarea>
            <div className="mt-3 flex gap-2">
              <button disabled={!student || busy} className="btn" onClick={send}>Send to Parent</button>
              <button className="btn-outline" onClick={clearAll}>Clear</button>
            </div>
          </div>
        </div>

        <Footer />
      </main>
    </div>
  );
}
