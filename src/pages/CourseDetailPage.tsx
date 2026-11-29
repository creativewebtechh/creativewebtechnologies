import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Clock3, Layers3 } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { ButtonLink } from '../components/ui/ButtonLink';
import { useAuth } from '../context/AuthContext';
import { courses as curriculum } from '../data/courses';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { api, ApiError, type ApiCourse } from '../lib/api';

export function CourseDetailPage() {
  const { slug = '' } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [course, setCourse] = useState<ApiCourse | null>(null);
  const [live, setLive] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [enrolling, setEnrolling] = useState(false);

  useDocumentMeta({
    title: course?.title ?? 'Course',
    description: course?.description,
  });

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .get<{ course: ApiCourse }>(`/courses/${encodeURIComponent(slug)}`)
      .then((response) => {
        if (active) {
          setCourse(response.course);
          setLive(true);
        }
      })
      .catch((requestError: unknown) => {
        const preview = curriculum.find((item) => item.slug === slug);
        if (active && preview) {
          setCourse({
            id: 0,
            slug: preview.slug,
            title: preview.title,
            description: preview.description,
            objectives: preview.objectives,
            skills: preview.skills,
            level: preview.level,
            duration_label: preview.duration,
            price_ngn: null,
          });
          setLive(false);
        } else if (active) {
          setError(requestError instanceof ApiError ? requestError.message : 'Course not found.');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const handleEnrol = async () => {
    if (user === null) {
      navigate(`/register?course=${encodeURIComponent(slug)}`);
      return;
    }
    if (user.role !== 'student') {
      navigate('/admin');
      return;
    }
    if (!live || course === null) {
      setActionError('Enrolment requires the live academy service. Please try again shortly.');
      return;
    }

    setEnrolling(true);
    setActionError('');
    try {
      await api.post<{ message: string; enrollment_id: number }>('/enrollments', {
        course_id: course.id,
      });
      navigate('/student/enrollments');
    } catch (requestError) {
      setActionError(
        requestError instanceof ApiError ? requestError.message : 'Unable to enrol right now.'
      );
    } finally {
      setEnrolling(false);
    }
  };

  if (loading) {
    return (
      <div className="section">
        <div className="container">
          <p className="text-muted">Loading course…</p>
        </div>
      </div>
    );
  }

  if (error !== '' || course === null) {
    return (
      <div className="section">
        <div className="container max-w-xl">
          <AlertCircle className="text-brand-orange" size={36} />
          <h1 className="mt-4 text-3xl font-bold text-brand-charcoal">Course unavailable</h1>
          <p className="mt-2 text-muted">{error || 'This course could not be found.'}</p>
          <ButtonLink to="/academy" variant="outline" className="mt-6">
            Back to academy
          </ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <>
      <section className="bg-gradient pt-32 pb-20 text-white">
        <div className="container">
          <Link to="/academy" className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-brand-turquoise">
            <ArrowLeft size={16} /> All courses
          </Link>
          <p className="mt-8 text-xs font-bold uppercase tracking-[0.22em] text-brand-turquoise">{course.level} pathway</p>
          <h1 className="mt-3 max-w-4xl text-4xl font-bold md:text-5xl">{course.title}</h1>
          <p className="mt-5 max-w-3xl text-lg text-white/70">{course.description}</p>
          <div className="mt-8 flex flex-wrap gap-3 text-sm">
            <span className="inline-flex items-center gap-2 rounded-pill bg-white/10 px-4 py-2">
              <Clock3 size={16} /> {course.duration_label}
            </span>
            <span className="inline-flex items-center gap-2 rounded-pill bg-white/10 px-4 py-2">
              <Layers3 size={16} /> {course.skills.length} skill areas
            </span>
            <span className="inline-flex items-center gap-2 rounded-pill bg-brand-orange px-4 py-2 font-semibold">
              {course.price_ngn === null ? 'Fee set by academy' : `₦${course.price_ngn.toLocaleString()}`}
            </span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container grid gap-10 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <h2 className="text-2xl font-bold text-brand-charcoal">What you will learn</h2>
            <ul className="mt-6 grid gap-3 sm:grid-cols-2">
              {course.objectives.map((objective) => (
                <li key={objective} className="rounded-2xl border border-brand-border bg-white p-5 text-sm text-brand-charcoal">
                  {objective}
                </li>
              ))}
            </ul>
            <h2 className="mt-10 text-2xl font-bold text-brand-charcoal">Skills covered</h2>
            <div className="mt-5 flex flex-wrap gap-2">
              {course.skills.map((skill) => (
                <span key={skill} className="badge bg-brand-pale text-brand-turquoiseDark">{skill}</span>
              ))}
            </div>
          </div>

          <aside className="h-fit rounded-panel border border-brand-border bg-white p-7 shadow-soft">
            <h2 className="text-xl font-bold text-brand-charcoal">Enrol on this pathway</h2>
            <p className="mt-3 text-sm leading-7 text-muted">
              Create an academy account or sign in, then track your course, duration, payment status and total paid from your student dashboard.
            </p>
            {!live && (
              <p className="mt-4 text-sm text-brand-orangeDark">
                Live enrolment is unavailable while the academy service is offline.
              </p>
            )}
            {actionError !== '' && (
              <p className="mt-4 text-sm font-medium text-red-600" role="alert">{actionError}</p>
            )}
            <Button variant="orange" size="lg" className="mt-6 w-full" onClick={handleEnrol} disabled={enrolling}>
              {enrolling ? 'Enrolling…' : user?.role === 'student' ? 'Enrol now' : 'Create account to enrol'}
            </Button>
            {user?.role === 'student' && (
              <ButtonLink to="/student/enrollments" variant="outline" size="md" className="mt-3 w-full">
                Go to my dashboard
              </ButtonLink>
            )}
          </aside>
        </div>
      </section>
    </>
  );
}
