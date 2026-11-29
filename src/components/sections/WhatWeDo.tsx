import { Link } from 'react-router-dom';
import { technologyIcons } from '../../data/techStack';

export function WhatWeDo() {
  return (
    <section className="section bg-white">
      <div className="container text-center">
        <h2 className="section-heading">What We Do</h2>
        <p className="section-subheading mt-5">
          From modern web applications and custom software platforms to cloud infrastructure and enterprise
          solutions, we provide the engineering expertise needed to turn ideas into successful digital products.
        </p>

        <div className="no-scrollbar mt-12 flex snap-x snap-mandatory gap-6 overflow-x-auto px-1 pb-4 md:justify-center md:gap-8 md:overflow-visible md:px-0">
          {technologyIcons.map((technology) => (
            <Link
              key={technology.name}
              to={technology.href}
              className="group flex min-w-[112px] snap-center flex-col items-center gap-3"
              aria-label={`Explore ${technology.name} expertise`}
            >
              <span className="relative flex h-28 w-28 items-center justify-center rounded-full border-4 border-brand-orange bg-white shadow-icon transition-all duration-300 group-hover:-translate-y-2 group-hover:shadow-panel">
                <svg viewBox="0 0 24 24" className="h-11 w-11 fill-brand-charcoal transition-colors group-hover:fill-brand-turquoiseDark" aria-hidden="true">
                  <path d={technology.path} />
                </svg>
                <span className="absolute -bottom-1 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-white bg-brand-turquoise" aria-hidden="true" />
              </span>
              <span className="text-xs font-bold text-brand-charcoal">{technology.label}</span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
