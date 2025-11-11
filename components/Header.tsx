import Link from 'next/link';
import { useEffect, useState } from 'react';

export default function Header() {
  const [theme, setTheme] = useState<'dark'|'light'>('dark');
  useEffect(() => {
    const saved = (typeof localStorage!=='undefined' && localStorage.getItem('st_theme')) || 'dark';
    setTheme(saved as any);
    document.documentElement.classList.toggle('dark', saved === 'dark');
  }, []);
  function toggle() {
    const next = theme==='dark' ? 'light' : 'dark';
    setTheme(next);
    try { localStorage.setItem('st_theme', next); } catch {}
    document.documentElement.classList.toggle('dark', next === 'dark');
  }
  return (
    <header className="sticky top-0 z-20 bg-black/90 backdrop-blur border-b border-neutral-900">
      <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-3 justify-between">
        <div className="text-xl md:text-2xl font-semibold">
          <span className="text-white">Success Tutoring </span>
          <span className="text-brand-orange">Portal</span>
        </div>
        <nav className="flex items-center gap-2">
          <Link className="btn-outline" href="/print">Print</Link>
          <Link className="btn-outline" href="/feedback">Feedback</Link>
          <button className="btn-outline" onClick={toggle}>{theme==='dark'?'Light mode':'Dark mode'}</button>
          <Link className="btn-outline" href="/api/logout">Logout</Link>
        </nav>
      </div>
    </header>
  );
}
