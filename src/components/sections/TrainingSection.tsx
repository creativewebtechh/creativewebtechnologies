import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { courses } from '../../data/courses';
import { CourseCard } from './CourseCard';

export function TrainingSection() {
  return (
    <section className="section bg-brand-light">
      <div className="container">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-3xl">
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-brand-orange">Technology Academy</p>
            <h2 className="section-heading mt-4">Learn. Build. Innovate.</h2>
            <p className="mt-5 max-w-2xl text-base leading-8 text-muted">
              Develop practical, industry-relevant technology skills through hands-on learning and guided projects.
            </p>
          </div>
          <Link
            to="/academy"
            className="inline-flex items-center gap-2 self-start text-sm font-extrabold text-brand-turquoiseDark hover:text-brand-orange"
          >
            View academy <ArrowUpRight size={17} />
          </Link>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <CourseCard key={course.slug} course={course} />
          ))}
        </div>
      </div>
    </section>
  );
}
