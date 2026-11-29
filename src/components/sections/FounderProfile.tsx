import { ArrowRight, Github, Linkedin } from 'lucide-react';
import { assets } from '../../data/assets';
import { founder } from '../../data/founder';
import { technologyIcons } from '../../data/techStack';
import { ButtonLink } from '../ui/ButtonLink';

export function FounderProfile() {
  return (
    <section className="section bg-white">
      <div className="container grid gap-12 lg:grid-cols-[0.42fr_0.58fr] lg:items-start">
        <div className="relative">
          <div className="organic-shape absolute inset-4 bg-brand-pale" aria-hidden="true" />
          <img
            src={assets.founder}
            alt="Founder and developer profile placeholder"
            loading="lazy"
            className="relative z-10 mx-auto w-full max-w-sm rounded-[32px] object-cover shadow-panel"
          />
          <div className="absolute bottom-0 left-0 z-20 rounded-2xl border border-brand-border bg-white px-5 py-3 shadow-soft">
            <span className="block text-[10px] font-extrabold uppercase tracking-[0.16em] text-brand-orange">Founder</span>
            <span className="block text-sm font-bold text-brand-charcoal">Developer &amp; engineer</span>
          </div>
        </div>

        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-brand-turquoiseDark">Founder and developer</p>
          <h2 className="section-heading mt-4">Built by an engineer, for ambitious ideas.</h2>
          <p className="mt-5 text-sm font-bold leading-7 text-brand-charcoal md:text-base">{founder.role}</p>
          <div className="mt-6 space-y-4 text-sm leading-8 text-muted">
            {founder.biography.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>

          <div className="mt-9 grid gap-6 md:grid-cols-2">
            <div>
              <h3 className="text-sm font-extrabold uppercase tracking-[0.12em] text-brand-charcoal">Technical skills</h3>
              <div className="mt-4 flex flex-wrap gap-2">
                {founder.skills.map((skill) => (
                  <span key={skill} className="rounded-pill bg-brand-pale px-3 py-1.5 text-xs font-semibold text-brand-turquoiseDark">
                    {skill}
                  </span>
                ))}
              </div>
              <h3 className="mt-7 text-sm font-extrabold uppercase tracking-[0.12em] text-brand-charcoal">Technology stack</h3>
              <div className="mt-4 flex flex-wrap gap-2">
                {technologyIcons.map((technology) => (
                  <span key={technology.name} className="rounded-pill border border-brand-border px-3 py-1.5 text-xs font-semibold text-brand-charcoal">
                    {technology.label}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-sm font-extrabold uppercase tracking-[0.12em] text-brand-charcoal">Project portfolio focus</h3>
              <ul className="mt-4 space-y-4">
                {founder.portfolio.map((item) => (
                  <li key={item.title} className="rounded-2xl border border-brand-border p-4">
                    <p className="text-sm font-bold text-brand-charcoal">{item.title}</p>
                    <p className="mt-1 text-xs leading-6 text-muted">{item.description}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <ButtonLink to="/contact" variant="orange" size="sm">
              Contact <ArrowRight size={16} />
            </ButtonLink>
            {founder.github ? (
              <a href={founder.github} target="_blank" rel="noopener noreferrer" className="btn btn-outline px-5 py-2.5 text-xs">
                <Github size={16} /> GitHub
              </a>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-pill border border-dashed border-brand-border px-5 py-2.5 text-xs font-semibold text-muted">
                <Github size={16} /> GitHub link to be added
              </span>
            )}
            {founder.linkedin ? (
              <a href={founder.linkedin} target="_blank" rel="noopener noreferrer" className="btn btn-outline px-5 py-2.5 text-xs">
                <Linkedin size={16} /> LinkedIn
              </a>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-pill border border-dashed border-brand-border px-5 py-2.5 text-xs font-semibold text-muted">
                <Linkedin size={16} /> LinkedIn link to be added
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
