import { ArrowUpRight, Clock3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Course } from '../../data/courses';

export function CourseCard({ course }: { course: Course }) {
  return (
    <article className="card flex h-full flex-col p-6">
      <div className="flex items-center justify-between gap-3">
        <span className="badge bg-brand-pale text-brand-turquoiseDark">{course.level}</span>
        <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted">
          <Clock3 size={14} /> {course.duration}
        </span>
      </div>
      <h3 className="mt-5 text-lg font-extrabold text-brand-charcoal">{course.title}</h3>
      <p className="mt-3 text-sm leading-7 text-muted">{course.description}</p>

      <div className="mt-5">
        <h4 className="text-xs font-extrabold uppercase tracking-[0.12em] text-brand-charcoal">Learning objectives</h4>
        <ul className="mt-2 space-y-1.5 text-sm text-muted">
          {course.objectives.map((objective) => (
            <li key={objective}>• {objective}</li>
          ))}
        </ul>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {course.skills.map((skill) => (
          <span key={skill} className="rounded-pill border border-brand-border px-3 py-1 text-[11px] font-semibold text-brand-charcoal">
            {skill}
          </span>
        ))}
      </div>

      <Link
        to={`/academy/courses/${course.slug}`}
        className="mt-6 inline-flex items-center justify-between gap-2 border-t border-brand-border pt-4 text-sm font-extrabold text-brand-orange hover:text-brand-orangeDark"
      >
        Enquire <ArrowUpRight size={17} />
      </Link>
    </article>
  );
}
