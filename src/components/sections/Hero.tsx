import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { assets } from '../../data/assets';
import { ButtonLink } from '../ui/ButtonLink';

export function Hero() {
  return (
    <section className="overflow-hidden bg-white pt-10 md:pt-14">
      <div className="container grid items-center gap-10 pb-16 md:pb-20 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14 lg:pb-24">
        <div className="relative z-10 max-w-2xl">
          <p className="mb-6 inline-flex items-center gap-2 rounded-pill border border-brand-border bg-brand-pale px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-brand-turquoiseDark">
            <span className="h-2 w-2 rounded-full bg-brand-orange" />
            Software engineering company
          </p>
          <h1 className="text-[2.65rem] font-extrabold leading-[1.05] text-brand-charcoal sm:text-5xl lg:text-[4.25rem]">
            Driving Digital
            <br />
            Innovation Behind
            <br />
            <span className="text-brand-turquoise">Your Success</span>
          </h1>
          <p className="mt-7 max-w-xl text-base leading-8 text-muted md:text-lg">
            Your trusted software engineering partner for innovative web applications, scalable cloud solutions,
            DevOps engineering and professional technology training.
          </p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
            <ButtonLink to="/contact" variant="primary" size="lg">
              Contact us <ArrowRight size={18} />
            </ButtonLink>
            <ButtonLink to="/services" variant="outline" size="lg">
              Explore services <ArrowRight size={18} />
            </ButtonLink>
          </div>
          <Link
            to="/about"
            className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-brand-charcoal underline decoration-brand-orange decoration-2 underline-offset-4 hover:text-brand-turquoiseDark"
          >
            Learn about CREATIVEWEB TECHNOLOGIES LIMITED
          </Link>
        </div>

        <div className="relative mx-auto w-full max-w-[620px]">
          <div className="organic-shape absolute inset-x-5 bottom-5 top-8 bg-brand-pale md:inset-x-10" aria-hidden="true" />
          <span className="absolute -left-1 top-16 h-1 w-20 rotate-[-28deg] rounded-full bg-brand-orange md:left-0" aria-hidden="true" />
          <span className="absolute right-2 top-10 h-1 w-24 rotate-[24deg] rounded-full bg-brand-turquoise md:right-4" aria-hidden="true" />
          <img
            src={assets.heroIllustration}
            alt="Developer working at a desk with code on a monitor, laptop and technology symbols"
            className="relative z-10 w-full object-contain"
          />
          <div className="absolute bottom-8 left-2 z-20 rounded-2xl bg-brand-orange px-6 py-4 text-white shadow-[0_18px_45px_rgba(243,108,50,0.28)] md:left-8">
            <span className="block text-[10px] font-extrabold uppercase tracking-[0.18em]">Quality</span>
            <span className="block text-sm font-extrabold uppercase tracking-[0.12em]">Engineering</span>
          </div>
        </div>
      </div>
    </section>
  );
}
