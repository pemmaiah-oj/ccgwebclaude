
import { contact, nav as fallbackNav } from '@/lib/content';
import { Photo } from './ui';

interface NavigationItem {
  id: string;
  label: string;
  type: 'PAGE' | 'CUSTOM_URL' | 'EXTERNAL_URL';
  url: string | null;
  sortOrder: number;
  children: NavigationItem[];
}

interface PublicNavigation {
  name: string;
  location: string;
  items: NavigationItem[];
}

function getFallbackNavigation(): NavigationItem[] {
  return fallbackNav.map((item, index) => ({
    id: `fallback-${index}`,
    label: item.label,
    type: 'CUSTOM_URL' as const,
    url: item.href,
    sortOrder: index,
    children: (item.children ?? []).map(([label, href], childIndex) => ({
      id: `fallback-${index}-${childIndex}`,
      label,
      type: 'CUSTOM_URL' as const,
      url: href,
      sortOrder: childIndex,
      children: [],
    })),
  }));
}

async function getNavigation(): Promise<NavigationItem[]> {
  const apiBase =
    process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000/api/v1';

  try {
    const response = await fetch(
      `${apiBase}/navigation/public/header`,
      { cache: 'no-store' },
    );

    if (!response.ok) return getFallbackNavigation();

    const data = (await response.json()) as PublicNavigation;

    return Array.isArray(data.items) && data.items.length > 0
      ? data.items
      : getFallbackNavigation();
  } catch {
    return getFallbackNavigation();
  }
}

function NavigationAnchor({
  item,
  className,
}: {
  item: NavigationItem;
  className: string;
}) {
  const external = item.type === 'EXTERNAL_URL';

  return (
    <a
      href={item.url ?? '#'}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      className={className}
    >
      {item.label}
    </a>
  );
}

export async function Header() {
  const menuItems = await getNavigation();

  return (
    <header className="relative z-50 bg-white">
      {/* TOP UTILITY BAR */}
      <div className="bg-navy-900 text-white">
        <div className="wrap flex min-h-9 flex-wrap items-center justify-between gap-x-5 gap-y-1 py-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-white/80">
            <span>Gonikoppal, Kodagu, Karnataka</span>
            <a
              href={`tel:${contact.phone}`}
              className="transition hover:text-gold"
            >
              {contact.phone}
            </a>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <span className="text-white/65">Student Login – Coming Soon</span>
            <span className="text-white/65">Faculty Login – Coming Soon</span>
            <a href="#contact" className="transition hover:text-gold">
              Contact
            </a>
          </div>
        </div>
      </div>

      {/* COLLEGE BRANDING */}
      <div className="wrap flex items-center justify-between gap-4 py-4 lg:py-5">
        <a
          href="/"
          aria-label="Cauvery College homepage"
          className="flex min-w-0 items-center gap-3"
        >
          <Photo
            file="college-logo.png"
            alt="Cauvery College Logo"
            sizes="64px"
            fit="object-contain"
            className="relative size-12 shrink-0 sm:size-16"
          />

          <span className="min-w-0">
            <span className="block font-serif text-xl font-bold leading-tight text-navy sm:text-2xl">
              Cauvery College
            </span>

            <span className="mt-1 block text-xs text-slate-600 sm:text-sm">
              Gonikoppal · Kodagu
            </span>

            <span className="mt-1 block text-[10px] font-semibold tracking-wide text-gold-700 sm:text-xs">
              RE-ACCREDITED BY NAAC
            </span>
          </span>
        </a>

        <div className="hidden items-center gap-3 sm:flex">
          <div className="hidden text-right md:block">
            <span className="block text-xs font-semibold text-navy">
              Affiliated to
            </span>
            <span className="text-xs text-slate-500">
              Kodagu University
            </span>
          </div>

          <a
            href="/admissions-2027"
            className="btn btn-gold shrink-0 text-sm"
          >
            Admissions 2027–28
            <span aria-hidden="true">→</span>
          </a>
        </div>

        <a
          href="/admissions-2027"
          className="btn btn-gold shrink-0 px-3 py-2 text-xs sm:hidden"
        >
          Apply Now
        </a>
      </div>

      {/* MAIN NAVIGATION */}
      <nav
        aria-label="Main navigation"
        className="border-y border-slate-200 bg-white"
      >
        <div className="wrap">
          {/* DESKTOP NAVIGATION */}
          <ul className="hidden items-center justify-between lg:flex">
            {menuItems.map((item) => (
              <li key={item.id} className="group relative">
                <div className="flex items-center">
                  <NavigationAnchor
                    item={item}
                    className="flex items-center gap-2 py-4 text-sm font-semibold text-navy transition hover:text-gold-700"
                  />

                  {item.children.length > 0 && (
                    <span
                      aria-hidden="true"
                      className="ml-1 text-xs text-slate-400 transition group-hover:rotate-180"
                    >
                      ▾
                    </span>
                  )}
                </div>

                {/* MEGA MENU */}
                {item.children.length > 0 && (
                  <div className="invisible absolute left-0 top-full z-50 w-[min(82vw,760px)] translate-y-2 border-t-2 border-gold bg-white p-6 opacity-0 shadow-2xl transition-all duration-200 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100">
                    <div className="mb-5 border-b border-slate-100 pb-4">
                      <p className="text-xs font-bold uppercase tracking-[0.16em] text-gold-700">
                        Explore
                      </p>

                      <h3 className="mt-1 font-serif text-xl font-bold text-navy">
                        {item.label}
                      </h3>
                    </div>

                    <div className="grid grid-cols-2 gap-x-8 gap-y-2 xl:grid-cols-3">
                      {item.children.map((child) => (
                        <NavigationAnchor
                          key={child.id}
                          item={child}
                          className="group/link flex items-center justify-between border-b border-slate-100 px-2 py-3 text-sm text-slate-700 transition hover:bg-slate-50 hover:text-gold-700"
                        />
                      ))}
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                      <span className="text-xs text-slate-500">
                        Discover more at Cauvery College
                      </span>

                      <NavigationAnchor
                        item={item}
                        className="text-xs font-bold text-navy hover:text-gold-700"
                      />
                    </div>
                  </div>
                )}
              </li>
            ))}
          </ul>

          {/* MOBILE NAVIGATION */}
          <details className="group lg:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between py-3 font-semibold text-navy">
              <span className="flex items-center gap-2">
                <span className="text-xl" aria-hidden="true">☰</span>
                Explore Website
              </span>

              <span className="text-sm text-slate-500 transition group-open:rotate-180">
                ▾
              </span>
            </summary>

            <ul className="border-t border-slate-200 pb-4">
              {menuItems.map((item) => (
                <li key={item.id} className="border-b border-slate-100">
                  <div className="flex items-center justify-between gap-3">
                    <NavigationAnchor
                      item={item}
                      className="block flex-1 py-3 text-sm font-semibold text-navy"
                    />
                  </div>

                  {item.children.length > 0 && (
                    <ul className="mb-3 ml-3 border-l-2 border-gold/50 pl-4">
                      {item.children.map((child) => (
                        <li key={child.id}>
                          <NavigationAnchor
                            item={child}
                            className="block py-2 text-sm text-slate-600 hover:text-gold-700"
                          />
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          </details>
        </div>
      </nav>
    </header>
  );
}
