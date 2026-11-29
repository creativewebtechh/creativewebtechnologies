import { ArrowRight } from 'lucide-react';
import { assets } from '../../data/assets';
import { ButtonLink } from '../ui/ButtonLink';

export function AboutSection() {
  return (
    <section className="bg-white pb-16 md:pb-24">
      <div className="container">
        <div className="grid items-stretch gap-0 lg:grid-cols-[45fr_55fr]">
          <div className="relative z-10 lg:pr-8">
            <img
              src={assets.aboutTeam}
              alt="Software developers collaborating around computers in a modern office"
              loading="lazy"
              className="h-full min-h-[360px] w-full rounded-[32px] object-cover shadow-soft md:min-h-[520px]"
            />
            <span className="absolute bottom-6 left-6 h-1.5 w-24 rounded-full bg-brand-orange" aria-hidden="true" />
          </div>

          <div className="relative -mt-8 rounded-[32px] bg-brand-turquoise px-7 py-12 text-white shadow-panel md:px-12 md:py-16 lg:ml-[-64px] lg:mt-16 lg:pl-24">
            <span className="absolute left-8 top-10 h-1.5 w-20 rounded-full bg-white/80" aria-hidden="true" />
            <span className="absolute right-10 top-12 h-1.5 w-14 rotate-90 rounded-full bg-brand-orange" aria-hidden="true" />
            <h2 className="max-w-xl text-3xl font-extrabold leading-tight md:text-5xl">
              About CREATIVEWEB TECHNOLOGIES LIMITED
            </h2>
            <div className="mt-6 max-w-2xl space-y-4 text-sm leading-7 text-white/90 md:text-base">
              <p>At CREATIVEWEB TECHNOLOGIES LIMITED, we believe in building innovative technology solutions that help businesses grow.</p>
              <p>We specialize in custom software engineering, web development, cloud technologies and DevOps solutions.</p>
              <p>Our goal is to deliver scalable, secure and efficient digital products while empowering individuals with practical technology skills.</p>
            </div>
            <ButtonLink to="/about" variant="orange" className="mt-9">
              Learn more <ArrowRight size={18} />
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
