import { contact, nav } from '@/lib/content';
import { Photo } from './ui';

export function Header() {
  return (
    <header className="bg-white">
      <div className="bg-navy text-sm text-white">
        <div className="wrap flex flex-wrap justify-between gap-2 py-2">
          <p>Gonikoppal, Kodagu, Karnataka · {contact.phone}</p>
          <ul className="flex flex-wrap gap-4">
            <li className="text-white/70">Student Login (coming soon)</li>
            <li className="text-white/70">Faculty Login (coming soon)</li>
            <li><a href="#contact" className="hover:text-gold">Contact</a></li>
          </ul>
        </div>
      </div>
      <div className="wrap flex items-center justify-between gap-3 py-4">
        <a href="#top" className="flex items-center gap-3">
          <Photo file="college-logo.png" alt="Logo" sizes="56px" fit="object-contain" className="relative size-14 shrink-0" />
          <span className="font-serif text-xl leading-tight">Cauvery College<span className="block text-sm text-slate-600">Gonikoppal · Kodagu University</span></span>
        </a>
        <a href="#apply" className="btn shrink-0 bg-gold text-navy">Apply Now</a>
      </div>
      <nav aria-label="Main" className="border-y border-slate-200">
        <ul className="wrap hidden flex-wrap justify-between lg:flex">
          {nav.map((n) => (
            <li key={n.label} className="group relative">
              <a href={n.href} className="block py-3 text-sm font-medium hover:text-gold-700">{n.label}{n.children && ' ▾'}</a>
              {n.children && (
                <ul className="invisible absolute left-0 top-full z-20 w-64 bg-white opacity-0 shadow-xl transition group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
                  {n.children.map(([l, h]) => <li key={l}><a href={h} className="block px-4 py-3 text-sm hover:bg-slate-100">{l}</a></li>)}
                </ul>
              )}
            </li>
          ))}
        </ul>
        <details className="wrap lg:hidden">
          <summary className="cursor-pointer py-3 font-medium">☰ Menu</summary>
          <ul className="pb-3">
            {nav.map((n) => (
              <li key={n.label}><a href={n.href} className="block py-2">{n.label}</a>
                {n.children?.map(([l, h]) => <a key={l} href={h} className="block py-2 pl-4 text-sm">{l}</a>)}
              </li>
            ))}
          </ul>
        </details>
      </nav>
    </header>
  );
}
