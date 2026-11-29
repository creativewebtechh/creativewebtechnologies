import { ArrowUpRight, Check, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';

interface ServiceCardProps {
  title: string;
  icon: LucideIcon;
  description: string;
  features: string[];
  benefits: string[];
  slug: string;
}

export function ServiceCard({ title, icon: Icon, description, features, benefits, slug }: ServiceCardProps) {
  return (
    <article className="card flex h-full flex-col p-7">
      <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-pale text-brand-turquoiseDark">
        <Icon size={26} strokeWidth={1.8} />
      </span>
      <h3 className="mt-6 text-xl font-extrabold text-brand-charcoal">{title}</h3>
      <p className="mt-3 text-sm leading-7 text-muted">{description}</p>

      <div className="mt-6">
        <h4 className="text-xs font-extrabold uppercase tracking-[0.14em] text-brand-charcoal">What is included</h4>
        <ul className="mt-3 grid gap-2">
          {features.map((feature) => (
            <li key={feature} className="flex items-start gap-2 text-sm text-muted">
              <Check size={16} className="mt-0.5 shrink-0 text-brand-turquoise" />
              {feature}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-6 rounded-2xl bg-brand-light p-4">
        <h4 className="text-xs font-extrabold uppercase tracking-[0.14em] text-brand-charcoal">Key benefits</h4>
        <ul className="mt-2 space-y-1.5 text-sm text-muted">
          {benefits.map((benefit) => (
            <li key={benefit}>• {benefit}</li>
          ))}
        </ul>
      </div>

      <Link
        to={`/services/${slug}`}
        className="mt-7 inline-flex items-center gap-2 text-sm font-extrabold text-brand-orange hover:text-brand-orangeDark"
      >
        Learn more <ArrowUpRight size={17} />
      </Link>
    </article>
  );
}
