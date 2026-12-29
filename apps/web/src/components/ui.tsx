import fs from 'node:fs';
import path from 'node:path';
import Image from 'next/image';

export function Photo({ file, alt, className = 'relative', fit = 'object-cover', preload = false, sizes = '(min-width: 1024px) 50vw, 100vw' }:
  { file: string; alt: string; className?: string; fit?: string; preload?: boolean; sizes?: string }) {
  const found = fs.existsSync(path.join(process.cwd(), 'public/images', file));
  return (
    <div className={`overflow-hidden bg-navy-800 ${className}`}>
      {found ? <Image src={`/images/${file}`} alt={alt} fill sizes={sizes} preload={preload} className={fit} />
        : <span role="img" aria-label={alt} className="absolute inset-0 grid place-items-center p-1 text-center text-sm text-white/70">{alt}</span>}
    </div>
  );
}

export function Section({ id, title, className = '', children }: { id: string; title: string; className?: string; children: React.ReactNode }) {
  return (
    <section id={id} className={`py-16 sm:py-24 ${className}`}>
      <div className="wrap">
        <h2 className="mb-10 max-w-2xl border-l-4 border-gold pl-4 font-serif text-3xl sm:text-4xl">{title}</h2>
        {children}
      </div>
    </section>
  );
}
