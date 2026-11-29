import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, BookOpen, Clock3, Search } from 'lucide-react';
import { ButtonLink } from '../components/ui/ButtonLink';
import { courses as curriculum } from '../data/courses';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { api, type ApiCourse } from '../lib/api';

export function AcademyPage() {
  useDocumentMeta({
    title: 'Academy',
    description: 'Explore practical technology training from CREATIVEWEB TECHNOLOGIES LIMITED in web, software, cloud, DevOps and infrastructure.',
  });

  const [catalogue, setCatalogue] = useState<ApiCourse[]>([]);
  const [usingPreview, setUsingPreview] = useState(false);
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState('all');

  useEffect(() => {
    let active = true;
    api
      .get<{ courses: ApiCourse[] }>('/courses')
      .then((response) => {
        if (active) {
          setCatalogue(response.courses);
        }
      })
      .catch(() => {
        if (active) {
          setUsingPreview(true);
          setCatalogue(
            curriculum.map((course, index) => ({
              id: index + 1,
              slug: course.slug,
              title: course.title,
              description: course.description,
              objectives: course.objectives,
              skills: course.skills,
              level: course.level,
              duration_label: course.duration,
              price_ngn: null,
            }))
          );
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return catalogue.filter((course) => {
      const matchesLevel = level === 'all' || course.level.toLowerCase() === level;
      const haystack = `${course.title} ${course.description} ${course.skills.join(' ')}`.toLowerCase();
      return matchesLevel && (term === '' || haystack.includes(term));
    });
  }, [catalogue, level, query]);

  return (
    <>
      <section className="bg-gradient pt-32 pb-24 text-white">
        <div className="container grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-brand-turquoise">Academy</p>
            <h1 className="mt-3 text-4xl font-bold leading-tight md:text-6xl">
              Learn the skills that build real products.
            </h1>
            <p className="mt-6 max-w-2xl text-lg text-white/70">
              Practical training programmes in software engineering, cloud and infrastructure. Create an account to enrol, track your learning and manage payments in one place.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <ButtonLink to="/register" variant="orange" size="lg">
                Register for the academy
              </ButtonLink>
              <ButtonLink to="/login" variant="outline" size="lg" className="border-white/40 text-white hover:text-brand-turquoise">
                Student sign in
              </ButtonLink>
            </div>
          </div>

          <div className="relative">
            <div className="organic-shape overflow-hidden bg-brand-turquoise/20 p-3">
              <img
                src="/images/workspace-dark.svg"
                alt="Developer workspace with code and course material"
                className="h-full w-full rounded-[36%_64%_58%_42%_/_44%_42%_58%_56%] object-cover"
              />
            </div>
            <div className="absolute -bottom-5 left-5 rounded-2xl bg-white p-5 text-brand-charcoal shadow-panel">
              <p className="text-xs font-bold uppercase tracking-widest text-brand-turquoiseDark">13 pathways</p>
              <p className="mt-1 text-sm text-muted">From first line of HTML to Kubernetes operations.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-brand-turquoiseDark">Course catalogue</p>
              <h2 className="section-heading mt-2">Choose your pathway.</h2>
            </div>
            <div className="flex w-full flex-col gap-3 sm:flex-row md:w-auto">
              <label className="relative flex-1 md:w-72">
                <span className="sr-only">Search courses</span>
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={17} />
                <input
                  className="input pl-11"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search courses"
                />
              </label>
              <select
                className="input md:w-44"
                value={level}
                onChange={(event) => setLevel(event.target.value)}
                aria-label="Filter by level"
              >
                <option value="all">All levels</option>
                <option value="foundational">Foundational</option>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
              </select>
            </div>
          </div>

          {usingPreview && (
            <p className="mt-6 rounded-2xl border border-brand-orange/30 bg-brand-orange/5 px-4 py-3 text-sm text-brand-charcoal">
              The live catalogue is currently unavailable. Showing the programme preview; enrolment and payment require the API.
            </p>
          )}

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((course) => (
              <article key={course.slug} className="card flex h-full flex-col">
                <div className="flex items-center justify-between gap-3">
                  <span className="badge bg-brand-pale text-brand-turquoiseDark">{course.level}</span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted">
                    <Clock3 size={14} /> {course.duration_label}
                  </span>
                </div>
                <h3 className="mt-5 text-xl font-bold text-brand-charcoal">{course.title}</h3>
                <p className="mt-3 text-sm leading-7 text-muted">{course.description}</p>
                <div className="mt-5 flex flex-wrap gap-2">
                  {course.skills.map((skill) => (
                    <span key={skill} className="rounded-pill border border-brand-border px-3 py-1 text-[11px] font-semibold text-brand-charcoal">
                      {skill}
                    </span>
                  ))}
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-brand-border pt-4">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-muted">
                    <BookOpen size={14} />
                    {course.price_ngn === null ? 'Fee set by academy' : `₦${course.price_ngn.toLocaleString()}`}
                  </span>
                  <Link
                    to={`/academy/courses/${course.slug}`}
                    className="inline-flex items-center gap-1 text-sm font-bold text-brand-orange hover:text-brand-orangeDark"
                  >
                    View course <ArrowUpRight size={16} />
                  </Link>
                </div>
              </article>
            ))}
          </div>

          {filtered.length === 0 && (
            <p className="mt-10 text-center text-muted">No courses match your search.</p>
          )}
        </div>
      </section>
    </>
  );
}
