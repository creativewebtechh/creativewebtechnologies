import { ArrowRight } from 'lucide-react';
import { assets } from '../../data/assets';
import { ButtonLink } from '../ui/ButtonLink';

export function CTASection() {
  return (
    <section className="bg-white py-16 md:py-24">
      <div className="container">
        <div className="grid items-center gap-0 lg:grid-cols-[45fr_55fr]">
          <div className="relative z-10 lg:pr-10">
            <img
              src={assets.ctaPhone}
              alt="Person using a smartphone with a modern digital application interface"
              loading="lazy"
              className="h-full min-h-[340px] w-full rounded-[32px] object-cover shadow-soft md:min-h-[460px]"
            />
            <span className="absolute bottom-6 right-6 h-1.5 w-24 rounded-full bg-brand-turquoise" aria-hidden="true" />
          </div>
          <div className="relative -mt-8 rounded-[32px] bg-brand-orange px-7 py-12 text-white shadow-panel md:px-12 md:py-16 lg:ml-[-64px] lg:mt-0 lg:pl-24">
            <span className="absolute left-8 top-10 h-1.5 w-20 rounded-full bg-brand-turquoise" aria-hidden="true" />
            <span className="absolute right-10 top-12 h-1.5 w-14 rotate-90 rounded-full bg-white/70" aria-hidden="true" />
            <h2 className="max-w-2xl text-3xl font-extrabold leading-tight md:text-5xl">
              Let&apos;s Work Together To Create Your Amazing Project!
            </h2>
            <p className="mt-6 max-w-2xl text-sm leading-7 text-white/90 md:text-base">
              Whether you need a professional website, custom software, cloud infrastructure or expert technical
              guidance, CREATIVEWEB TECHNOLOGIES LIMITED is ready to help bring your ideas to life.
            </p>
            <ButtonLink to="/contact" variant="primary" className="mt-9 bg-brand-turquoise shadow-none hover:bg-brand-turquoiseDark">
              Contact us <ArrowRight size={18} />
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
