import { Header } from '@/components/Header';
import { Photo, Section } from '@/components/ui';
import { contact, hero, nav, news, placements, programmes, reasons } from '@/lib/content';

const card = 'border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg motion-reduce:transform-none';

export default function Home() {
  return (
    <div id="top">
      <Header />
      <main>
        <section className="relative text-white">
          <Photo file="campus-main.jpg" alt="Cauvery College campus" preload sizes="100vw" className="absolute inset-0" />
          <div className="absolute inset-0 bg-linear-to-r from-navy/95 via-navy/75 to-navy/40" />
          <div className="wrap relative py-24 sm:py-36">
            <p className="mb-6 inline-block bg-gold px-4 py-1 font-semibold text-navy">{hero.notice}</p>
            <h1 className="max-w-3xl font-serif text-4xl leading-tight sm:text-6xl">{hero.title}</h1>
            <p className="mt-6 max-w-xl text-lg">{hero.text}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#programmes" className="btn bg-white text-navy">Explore Programmes</a>
              <a href="#apply" className="btn border border-white">Apply for Admission</a>
            </div>
          </div>
        </section>

        <Section id="about" title="Learning rooted in Kodagu">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <p className="text-lg leading-8">Cauvery College, Gonikoppal, is a NAAC re-accredited institution affiliated to Kodagu University. Its academic environment supports study alongside student development, in a setting shaped by the heritage of Kodagu.</p>
            <Photo file="college-building.jpg" alt="College building" className="relative aspect-4/3" />
          </div>
        </Section>

        <Section id="programmes" title="Academic programmes" className="bg-slate-50">
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {programmes.map((p) => <li key={p.name} className={`${card} border-t-4 border-t-gold`}><h3 className="font-serif text-xl">{p.name}</h3><p className="mt-2 text-slate-600">{p.text}</p></li>)}
          </ul>
        </Section>

        <Section id="why" title="Why choose Cauvery College?">
          <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
            {reasons.map(([t, d]) => <li key={t} className="border-t border-slate-200 py-5"><h3 className="font-semibold">{t}</h3><p className="text-slate-600">{d}</p></li>)}
          </ul>
        </Section>

        <Section id="department" title="Computer Science & Applications" className="bg-navy text-white">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <Photo file="computer-lab.jpg" alt="Computer laboratory" className="relative aspect-4/3" />
            <div className="text-lg leading-8">
              <p>The department offers BCA General and BCA AI & ML, with practical and project-based learning.</p>
              <p className="mt-4">Learning opportunities include Full Stack Development, Data Analytics, Cloud and AI.</p>
              <a href="#contact" className="btn mt-6 bg-gold text-navy">Ask about the department</a>
            </div>
          </div>
        </Section>

        <Section id="campus" title="Campus life">
          <div className="grid gap-6 lg:grid-cols-2">
            <Photo file="students.jpg" alt="Students of Cauvery College" className="relative aspect-4/3" />
            <p className="self-center text-lg leading-8">Sports, cultural activities, student clubs and events give students room to grow, with facilities across a 17-acre, Wi-Fi-enabled campus.</p>
          </div>
        </Section>

        <Section id="placements" title="Placements and achievements, 2025–26" className="bg-slate-50">
          <dl className="grid grid-cols-2 gap-5 lg:grid-cols-4">
            {placements.map(([v, l]) => <div key={l} className="flex flex-col-reverse justify-end border-b-4 border-gold bg-white p-5"><dt className="text-slate-600">{l}</dt><dd className="font-serif text-2xl sm:text-4xl">{v}</dd></div>)}
          </dl>
        </Section>

        <Section id="news" title="News and events">
          <p className="mb-5 text-slate-600">Sample content, to be edited by the college.</p>
          <ul className="grid gap-5 md:grid-cols-3">
            {news.map(([k, t, d]) => <li key={t} className={card}><p className="text-sm text-gold-700">{k}</p><h3 className="mt-1 font-serif text-xl">{t}</h3><p className="mt-2 text-slate-600">{d}</p></li>)}
          </ul>
        </Section>

        <Section id="iqac" title="IQAC" className="bg-slate-50">
          <p className="max-w-2xl">Internal Quality Assurance Cell reports and documents will be published here.</p>
        </Section>

        <Section id="apply" title="Admissions Open 2026–27" className="bg-navy text-white">
          <p className="max-w-2xl text-lg">Explore our programmes, then contact the college office about eligibility and how to apply.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#contact" className="btn bg-gold text-navy">Contact the college</a>
            <a href="#programmes" className="btn border border-white">Explore Programmes</a>
          </div>
        </Section>
      </main>

      <footer id="contact" className="bg-navy-800 py-12 text-white">
        <div className="wrap grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div><h2 className="font-serif text-xl">Cauvery College, Gonikoppal</h2><p className="mt-2">Affiliated to Kodagu University</p><p>NAAC re-accredited</p><p className="break-all">cauverycollegegpl.edu.in</p></div>
          <div><h2 className="font-semibold text-gold">Explore</h2>{nav.map((n) => <a key={n.label} href={n.href} className="block hover:underline">{n.label}</a>)}</div>
          <div><h2 className="font-semibold text-gold">Programmes</h2>{programmes.map((p) => <a key={p.name} href="#programmes" className="block hover:underline">{p.name}</a>)}</div>
          <address className="not-italic"><h2 className="font-semibold text-gold">Contact</h2><p>{contact.address}</p><p>{contact.phone}</p><p>{contact.email}</p><p className="mt-3 text-white/70">Facebook, Instagram, YouTube: links to be added</p></address>
        </div>
        <p className="wrap mt-10 text-sm text-white/70">@ 2027 Cauvery College, Gonikoppal</p>
      </footer>
    </div>
  );
}
