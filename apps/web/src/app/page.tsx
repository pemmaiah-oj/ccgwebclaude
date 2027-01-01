
import { Header } from '@/components/Header';
import HeroSlider from '@/components/HeroSlider';
import { Photo, Section } from '@/components/ui';
import {
  contact,
  nav,
  news,
  placements,
  programmes,
  reasons,
} from '@/lib/content';

export const instant = false;

const card =
  'border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:shadow-lg motion-reduce:transform-none';

export default function Home() {
  return (
    <div id="top">
      <Header />

      <main>
        {/* HERO SLIDER */}
        <HeroSlider />

        {/* ABOUT COLLEGE */}
        <Section id="about" title="Learning rooted in Kodagu">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div>
              <p className="text-lg leading-8 text-slate-700">
                Cauvery College, Gonikoppal, is a NAAC re-accredited
                institution affiliated to Kodagu University. Its academic
                environment supports study alongside student development,
                in a setting shaped by the heritage of Kodagu.
              </p>

              <a href="/about" className="btn btn-primary mt-7">
                Discover Our College →
              </a>
            </div>

            <Photo
              file="college-building.jpg"
              alt="Cauvery College building"
              className="relative aspect-4/3"
            />
          </div>
        </Section>

        {/* ACADEMIC PROGRAMMES */}
        <Section
          id="programmes"
          title="Academic Programmes"
          className="bg-slate-50"
        >
          <div className="mb-8 max-w-2xl">
            <p className="text-slate-600 leading-7">
              Explore undergraduate programmes designed to develop
              knowledge, practical skills and career opportunities.
            </p>
          </div>

          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {programmes.map((p) => (
              <li
                key={p.name}
                className={`${card} border-t-4 border-t-gold`}
              >
                <h3 className="font-serif text-xl font-bold text-navy">
                  {p.name}
                </h3>

                <p className="mt-3 leading-7 text-slate-600">
                  {p.text}
                </p>

                <a
                  href="/academics"
                  className="mt-5 inline-block text-sm font-semibold text-gold-700 hover:underline"
                >
                  Learn More →
                </a>
              </li>
            ))}
          </ul>
        </Section>

        {/* WHY CHOOSE CAUVERY */}
        <Section id="why" title="Why Choose Cauvery College?">
          <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
            {reasons.map(([t, d]) => (
              <li
                key={t}
                className="border-t border-slate-200 py-6"
              >
                <h3 className="font-serif text-xl font-bold text-navy">
                  {t}
                </h3>

                <p className="mt-3 leading-7 text-slate-600">
                  {d}
                </p>
              </li>
            ))}
          </ul>
        </Section>

        {/* COMPUTER SCIENCE DEPARTMENT */}
        <Section
          id="department"
          title="Computer Science & Applications"
          className="bg-navy text-white"
        >
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <Photo
              file="computer-lab.jpg"
              alt="Computer laboratory"
              className="relative aspect-4/3"
            />

            <div>
              <p className="text-lg leading-8 text-white/85">
                The Department of Computer Science & Applications
                offers BCA General and BCA AI & ML, with practical
                and project-based learning.
              </p>

              <p className="mt-5 text-lg leading-8 text-white/85">
                Learning opportunities include Full Stack Development,
                Data Analytics, Cloud Computing and Artificial Intelligence.
              </p>

              <a
                href="/academics"
                className="btn btn-gold mt-7"
              >
                Explore the Department →
              </a>
            </div>
          </div>
        </Section>

        {/* CAMPUS LIFE */}
        <Section id="campus" title="Experience Campus Life">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <Photo
              file="students.jpeg"
              alt="Students of Cauvery College"
              className="relative aspect-4/3"
            />

            <div>
              <p className="text-lg leading-8 text-slate-700">
                Sports, cultural activities, student clubs and events
                give students room to grow, discover their talents
                and develop leadership skills.
              </p>

              <p className="mt-5 text-lg leading-8 text-slate-700">
                Our 17-acre campus provides an environment for
                academic learning, extracurricular activities and
                student development.
              </p>

              <a
                href="/campus-life"
                className="btn btn-primary mt-7"
              >
                Discover Campus Life →
              </a>
            </div>
          </div>
        </Section>

        {/* PLACEMENTS */}
        <Section
          id="placements"
          title="Placements & Achievements"
          className="bg-slate-50"
        >
          <p className="mb-8 text-slate-600">
            Our placement initiatives connect students with
            opportunities to begin their professional careers.
          </p>

          <dl className="grid grid-cols-2 gap-5 lg:grid-cols-4">
            {placements.map(([v, l]) => (
              <div
                key={l}
                className="flex flex-col-reverse justify-end border-b-4 border-gold bg-white p-6 shadow-sm"
              >
                <dt className="mt-2 text-sm text-slate-600">
                  {l}
                </dt>

                <dd className="font-serif text-3xl font-bold text-navy sm:text-4xl">
                  {v}
                </dd>
              </div>
            ))}
          </dl>

          <a
            href="/placements"
            className="btn btn-primary mt-8"
          >
            Explore Placements →
          </a>
        </Section>

        {/* NEWS AND EVENTS */}
        <Section id="news" title="News & Events">
          <p className="mb-8 text-slate-600">
            Discover the latest happenings, achievements and
            activities at Cauvery College.
          </p>

          <ul className="grid gap-5 md:grid-cols-3">
            {news.map(([k, t, d]) => (
              <li key={t} className={card}>
                <p className="text-sm font-semibold text-gold-700">
                  {k}
                </p>

                <h3 className="mt-3 font-serif text-xl font-bold text-navy">
                  {t}
                </h3>

                <p className="mt-3 leading-7 text-slate-600">
                  {d}
                </p>
              </li>
            ))}
          </ul>

          <a
            href="/news-events"
            className="btn btn-primary mt-8"
          >
            View All News & Events →
          </a>
        </Section>

        {/* IQAC */}
        <Section
          id="iqac"
          title="Internal Quality Assurance Cell"
          className="bg-slate-50"
        >
          <p className="max-w-2xl leading-8 text-slate-600">
            The Internal Quality Assurance Cell promotes continuous
            improvement in academic and institutional performance.
            Reports, quality initiatives and important documents
            will be made available through this section.
          </p>

          <a
            href="/iqac"
            className="btn btn-primary mt-7"
          >
            Explore IQAC →
          </a>
        </Section>

        {/* ADMISSIONS 2027–28 */}
        <Section
          id="apply"
          title="Admissions Open 2027–28"
          className="bg-navy text-white"
        >
          <p className="max-w-2xl text-lg leading-8 text-white/85">
            Take the next step towards your future. Explore our
            undergraduate programmes and discover the opportunities
            available at Cauvery College, Gonikoppal.
          </p>

          <div className="mt-8 flex flex-wrap gap-4">
            <a
              href="/admissions-2027"
              className="btn btn-gold"
            >
              Apply for Admission →
            </a>

            <a
              href="#contact"
              className="btn border border-white text-white hover:bg-white hover:text-navy"
            >
              Contact the College
            </a>
          </div>
        </Section>
      </main>

      {/* FOOTER */}
      <footer
        id="contact"
        className="bg-navy-800 py-14 text-white"
      >
        <div className="wrap grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <h2 className="font-serif text-xl font-bold">
              Cauvery College
            </h2>

            <p className="mt-2 text-white/75">
              Gonikoppal, Kodagu, Karnataka
            </p>

            <p className="mt-2 text-white/75">
              Affiliated to Kodagu University
            </p>

            <p className="text-white/75">
              NAAC Re-accredited
            </p>

            <p className="mt-3 break-all text-sm text-white/65">
              cauverycollegegpl.edu.in
            </p>
          </div>

          <div>
            <h2 className="mb-4 font-semibold text-gold">
              Explore
            </h2>

            {nav.map((n) => (
              <a
                key={n.label}
                href={n.href}
                className="mb-2 block text-sm text-white/75 transition hover:text-gold"
              >
                {n.label}
              </a>
            ))}
          </div>

          <div>
            <h2 className="mb-4 font-semibold text-gold">
              Programmes
            </h2>

            {programmes.map((p) => (
              <a
                key={p.name}
                href="/academics"
                className="mb-2 block text-sm text-white/75 transition hover:text-gold"
              >
                {p.name}
              </a>
            ))}
          </div>

          <address className="not-italic">
            <h2 className="mb-4 font-semibold text-gold">
              Contact Us
            </h2>

            <p className="text-sm leading-7 text-white/75">
              {contact.address}
            </p>

            <p className="mt-2 text-sm text-white/75">
              {contact.phone}
            </p>

            <p className="mt-2 break-all text-sm text-white/75">
              {contact.email}
            </p>

            <p className="mt-4 text-xs text-white/50">
              Facebook · Instagram · YouTube
            </p>
          </address>
        </div>

        <div className="wrap mt-12 border-t border-white/15 pt-6">
          <p className="text-sm text-white/60">
            © 2027 Cauvery College, Gonikoppal. All Rights Reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
