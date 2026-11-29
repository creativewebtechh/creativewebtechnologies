import { detailedServices } from '../../data/detailedServices';
import { ServiceCard } from './ServiceCard';

export function DetailedServices() {
  return (
    <div className="mt-14 md:mt-20">
      <div className="mx-auto max-w-3xl text-center">
        <h3 className="text-2xl font-extrabold text-brand-charcoal md:text-4xl">Engineering services built around outcomes</h3>
        <p className="mt-4 text-sm leading-7 text-muted md:text-base">
          Explore the practical capabilities behind each area of our work, from first architecture decisions through
          delivery and ongoing improvement.
        </p>
      </div>
      <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
        {detailedServices.map((service) => (
          <ServiceCard key={service.id} {...service} />
        ))}
      </div>
    </div>
  );
}
