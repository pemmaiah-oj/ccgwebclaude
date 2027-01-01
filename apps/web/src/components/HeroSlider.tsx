
'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';

interface HeroSlide {
  id: number;
  eyebrow: string;
  title: string;
  highlight: string;
  description: string;
  image: string;
  imageAlt: string;
  primaryText: string;
  primaryLink: string;
  secondaryText: string;
  secondaryLink: string;
}

const slides: HeroSlide[] = [
  {
    id: 1,
    eyebrow: 'Admissions Open · 2027–28',
    title: 'Empowering Minds.',
    highlight: 'Building Future Leaders.',
    description:
      'Quality education, innovation and holistic development in the heart of Kodagu. Discover opportunities to learn, grow and build your future at Cauvery College.',
    image: '/images/campus-main.jpg',
    imageAlt: 'Cauvery College campus',
    primaryText: 'Apply for Admission',
    primaryLink: '/admissions-2027',
    secondaryText: 'Explore Programmes',
    secondaryLink: '#programmes',
  },
  {
    id: 2,
    eyebrow: 'Learn · Innovate · Excel',
    title: 'Discover Your',
    highlight: 'Potential with Technology.',
    description:
      'Explore computer science, artificial intelligence, data analytics and emerging technologies through practical and project-based learning.',
    image: '/images/computer-lab.jpg',
    imageAlt: 'Computer laboratory at Cauvery College',
    primaryText: 'Explore Academics',
    primaryLink: '/academics',
    secondaryText: 'Our Department',
    secondaryLink: '#department',
  },
  {
    id: 3,
    eyebrow: 'Beyond the Classroom',
    title: 'Learn. Participate.',
    highlight: 'Lead. Achieve.',
    description:
      'Experience a vibrant campus through student clubs, cultural celebrations, sports, events and opportunities to develop your talents.',
    image: '/images/students.jpeg',
    imageAlt: 'Students of Cauvery College',
    primaryText: 'Explore Campus Life',
    primaryLink: '/campus-life',
    secondaryText: 'Discover Cauvery',
    secondaryLink: '#about',
  },
];

const SLIDE_INTERVAL = 5000;

export default function HeroSlider() {
  const [activeIndex, setActiveIndex] = useState(0);

  const nextSlide = useCallback(() => {
    setActiveIndex((current) => (current + 1) % slides.length);
  }, []);

  const previousSlide = useCallback(() => {
    setActiveIndex(
      (current) => (current - 1 + slides.length) % slides.length,
    );
  }, []);

  const goToSlide = (index: number) => {
    setActiveIndex(index);
  };

  // Automatic slide transition every 5 seconds.
  useEffect(() => {
    const timer = window.setInterval(() => {
      nextSlide();
    }, SLIDE_INTERVAL);

    return () => window.clearInterval(timer);
  }, [nextSlide]);

  const activeSlide = slides[activeIndex];

  return (
    <section
      aria-label="Cauvery College highlights"
      aria-roledescription="carousel"
      className="relative isolate min-h-[580px] overflow-hidden bg-navy text-white sm:min-h-[680px] lg:min-h-[720px]"
    >
      {/* BACKGROUND IMAGES */}
      {slides.map((slide, index) => (
        <div
          key={slide.id}
          className={`absolute inset-0 -z-20 transition-opacity duration-1000 ${
            activeIndex === index ? 'opacity-100' : 'opacity-0'
          }`}
          aria-hidden="true"
        >
          <Image
            src={slide.image}
            alt=""
            fill
            priority={index === 0}
            sizes="100vw"
            className="object-cover"
          />
        </div>
      ))}

      {/* IMAGE OVERLAYS */}
      <div className="absolute inset-0 -z-10 bg-linear-to-r from-navy-900/95 via-navy-900/80 to-navy-900/30" />

      <div className="absolute inset-0 -z-10 bg-linear-to-t from-navy-900/70 via-transparent to-transparent" />

      {/* SLIDE CONTENT */}
      <div className="wrap flex min-h-[580px] items-center py-20 sm:min-h-[680px] lg:min-h-[720px]">
        <div
          key={activeSlide.id}
          className="max-w-3xl animate-[hero-enter_700ms_ease-out]"
        >
          <div className="mb-7 inline-flex items-center gap-3 border border-gold/60 bg-navy/50 px-4 py-2 backdrop-blur-sm">
            <span className="size-2 rounded-full bg-gold" />

            <span className="text-xs font-bold uppercase tracking-[0.18em] text-white sm:text-sm">
              {activeSlide.eyebrow}
            </span>
          </div>

          <p className="mb-5 text-sm font-semibold uppercase tracking-[0.22em] text-gold sm:text-base">
            Cauvery College · Gonikoppal
          </p>

          <h1 className="max-w-3xl font-serif text-5xl font-bold leading-[1.08] sm:text-6xl lg:text-7xl">
            {activeSlide.title}

            <span className="mt-2 block text-gold">
              {activeSlide.highlight}
            </span>
          </h1>

          <p className="mt-7 max-w-xl text-base leading-8 text-white/85 sm:text-lg">
            {activeSlide.description}
          </p>

          <div className="mt-9 flex flex-wrap gap-4">
            <Link
              href={activeSlide.primaryLink}
              className="btn btn-gold px-7 py-4 text-sm sm:text-base"
            >
              {activeSlide.primaryText} →
            </Link>

            <Link
              href={activeSlide.secondaryLink}
              className="btn border border-white/70 bg-white/5 px-7 py-4 text-sm text-white backdrop-blur-sm hover:bg-white hover:text-navy sm:text-base"
            >
              {activeSlide.secondaryText}
            </Link>
          </div>

          <div className="mt-12 flex flex-wrap gap-x-8 gap-y-3 border-t border-white/25 pt-6 text-xs font-medium text-white/80 sm:text-sm">
            <span>NAAC Re-accredited Institution</span>
            <span>Affiliated to Kodagu University</span>
          </div>
        </div>
      </div>

      {/* SLIDER CONTROLS */}
      <div className="wrap absolute bottom-6 left-0 right-0 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={previousSlide}
            aria-label="Previous banner"
            className="grid size-10 place-items-center border border-white/50 bg-navy/40 text-xl text-white transition hover:border-gold hover:bg-gold hover:text-navy"
          >
            ‹
          </button>

          <button
            type="button"
            onClick={nextSlide}
            aria-label="Next banner"
            className="grid size-10 place-items-center border border-white/50 bg-navy/40 text-xl text-white transition hover:border-gold hover:bg-gold hover:text-navy"
          >
            ›
          </button>

          <span className="ml-2 text-xs font-semibold tracking-widest text-white/80">
            {String(activeIndex + 1).padStart(2, '0')} / 03
          </span>
        </div>

        <div className="flex items-center gap-2">
          {slides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => goToSlide(index)}
              aria-label={`Show banner ${index + 1}`}
              aria-current={activeIndex === index ? 'true' : undefined}
              className={`h-2 rounded-full transition-all duration-300 ${
                activeIndex === index
                  ? 'w-9 bg-gold'
                  : 'w-2 bg-white/60 hover:bg-white'
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
