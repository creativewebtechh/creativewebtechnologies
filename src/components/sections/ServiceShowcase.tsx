import { ArrowUpRight, Cloud, Code2, GitBranch } from 'lucide-react';
import { Link } from 'react-router-dom';
import { assets } from '../../data/assets';
import { DetailedServices } from './DetailedServices';

const showcaseServices = [
  { title: 'Web Development', href: '/services/web-development', icon: Code2 },
  { title: 'Cloud Development', href: '/services/cloud-development', icon: Cloud },
  { title: 'DevOps Engineering', href: '/services/devops-engineering', icon: GitBranch },
];

export function ServiceShowcase() {
  return (
    <section className="bg-white py-16 md:py-24">
      <div className="container">
        <div className="relative overflow-hidden rounded-panel shadow-panel">
          <img
            src={assets.workspace}
            alt="Dark software engineering workspace with multiple monitors displaying code"
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute inset-0 bg-brand-charcoal/70" aria-hidden="true" />
          <div className="relative px-5 py-14 md:px-10 md:py-20">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-brand-turquoise">Our core services</p>
              <h2 className="mt-4 text-3xl font-extrabold text-white md:text-5xl">Engineering across the full stack</h2>
            </div>
            <div className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {showcaseServices.map(({ title, href, icon: Icon }) => (
                <Link
                  key={title}
                  to={href}
                  className="group mx-auto flex h-52 w-52 flex-col items-center justify-center rounded-full border-[9px] border-brand-turquoise bg-white p-6 text-center shadow-[0_24px_60px_rgba(0,0,0,0.28)] transition-all duration-300 hover:-translate-y-2 hover:border-brand-orange hover:shadow-[0_32px_70px_rgba(0,0,0,0.38)] md:h-60 md:w-60"
                >
                  <Icon size={34} strokeWidth={1.7} className="text-brand-charcoal transition-colors group-hover:text-brand-orange" />
                  <span className="mt-5 text-base font-extrabold leading-tight text-brand-charcoal md:text-lg">{title}</span>
                  <span className="mt-3 inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-brand-orange">
                    View service <ArrowUpRight size={13} />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
        <DetailedServices />
      </div>
    </section>
  );
}
