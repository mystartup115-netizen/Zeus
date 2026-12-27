
'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { useEffect, useRef, useState, type TouchEvent } from 'react';
import { homeSlides } from '@/data/home-slides';

export function HeroCarousel() {
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);

  // Automatically change slide every 5 seconds.
  // The timer restarts after a manual swipe or dot selection.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const timer = window.setTimeout(() => {
      setActiveIndex((current) => (current + 1) % homeSlides.length);
    }, 5000);

    return () => window.clearTimeout(timer);
  }, [activeIndex]);

  // Handle finger swipe.
  const handleTouchStart = (event: TouchEvent<HTMLDivElement>) => {
    touchStartX.current = event.changedTouches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event: TouchEvent<HTMLDivElement>) => {
    const touch = event.changedTouches[0];

    if (!touch || touchStartX.current === null) return;

    const difference = touch.clientX - touchStartX.current;
    touchStartX.current = null;

    // Ignore small accidental movements.
    if (Math.abs(difference) < 45) return;

    setActiveIndex((current) =>
      (current + (difference < 0 ? 1 : -1) + homeSlides.length) %
      homeSlides.length
    );
  };

  return (
    <section className="hero-carousel" aria-label="Clubside promotions">

      <div
        className="hero-carousel-viewport"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={() => {
          touchStartX.current = null;
        }}
      >
        <div
          className="hero-carousel-track"
          style={{
            transform: `translateX(-${activeIndex * 100}%)`,
          }}
        >
          {homeSlides.map((slide, index) => (
            <article
              className="hero-carousel-slide"
              key={slide.id}
              aria-hidden={index !== activeIndex}
            >
              <img
                src={slide.image}
                alt={slide.alt}
                loading={index === 0 ? 'eager' : 'lazy'}
                draggable={false}
              />

              <div className="hero-carousel-shade" />

              <div className="hero-carousel-copy">
                <p className="eyebrow">{slide.eyebrow}</p>

                <h1>{slide.title}</h1>

                <p>{slide.description}</p>

                <Link
                  href={slide.href}
                  className="button"
                  tabIndex={index === activeIndex ? 0 : -1}
                >
                  {slide.buttonLabel}
                  <ArrowRight size={17} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Three small navigation indicators */}
      <div className="hero-carousel-dots" aria-label="Choose a promotion">
        {homeSlides.map((slide, index) => (
          <button
            key={slide.id}
            type="button"
            className={index === activeIndex ? 'active' : ''}
            onClick={() => setActiveIndex(index)}
            aria-label={`Show promotion ${index + 1}`}
            aria-pressed={index === activeIndex}
          />
        ))}
      </div>

    </section>
  );
}
