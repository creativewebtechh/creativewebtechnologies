import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { useAuth } from '../context/AuthContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { api, ApiError, type ApiCourse, type ApiFieldErrors } from '../lib/api';
import { validateRegistration } from '../lib/validation';

export function RegisterPage() {
  useDocumentMeta({
    title: 'Academy registration',
    description: 'Create a CREATIVEWEB TECHNOLOGIES LIMITED academy account to enrol on a technology training pathway.',
  });

  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const courseSlug = searchParams.get('course') ?? '';
  const [courses, setCourses] = useState<ApiCourse[]>([]);
  const [values, setValues] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    password_confirmation: '',
    course_id: '',
  });
  const [errors, setErrors] = useState<ApiFieldErrors>({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .get<{ courses: ApiCourse[] }>('/courses')
      .then((response) => {
        if (!active) {
          return;
        }
        setCourses(response.courses);
        const selected = courseSlug === '' ? undefined : response.courses.find((course) => course.slug === courseSlug);
        if (selected) {
          setValues((current) => ({ ...current, course_id: String(selected.id) }));
        }
      })
      .catch(() => {
        if (active) {
          setCourses([]);
        }
      });
    return () => {
      active = false;
    };
  }, [courseSlug]);

  const setField = (field: keyof typeof values, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: '' }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateRegistration(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      setFormError('Please correct the highlighted fields.');
      return;
    }

    const courseId = Number.parseInt(values.course_id, 10);
    setIsSubmitting(true);
    setFormError('');
    try {
      const response = await register({
        name: values.name,
        email: values.email,
        phone: values.phone,
        password: values.password,
        password_confirmation: values.password_confirmation,
        ...(Number.isFinite(courseId) && courseId > 0 ? { course_id: courseId } : {}),
      });
      navigate('/verify-email', {
        replace: true,
        state: {
          sent: response.verification_email_sent,
          devToken: response.dev_verification_token,
        },
      });
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.errors ?? {});
        setFormError(error.message);
      } else {
        setFormError('Registration is unavailable right now. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="section">
      <div className="container grid gap-12 lg:grid-cols-[0.85fr_1.15fr]">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-brand-turquoiseDark">Student registration</p>
          <h1 className="section-heading mt-3">Start learning with us.</h1>
          <p className="section-subheading mt-5 text-left">
            Your account gives you a personal dashboard for courses, learning duration, payment history and enrolment status.
          </p>
          <div className="mt-8 rounded-3xl bg-brand-pale p-6">
            <p className="font-bold text-brand-charcoal">What happens next?</p>
            <ul className="mt-3 space-y-2 text-sm text-muted">
              <li>1. Create your student account.</li>
              <li>2. Verify your email address from the message we send.</li>
              <li>3. Choose a course and manage enrolments in your dashboard.</li>
            </ul>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="rounded-panel border border-brand-border bg-white p-7 shadow-soft md:p-9" noValidate>
          <div className="grid gap-6 md:grid-cols-2">
            <Input
              label="Full name"
              value={values.name}
              error={errors.name}
              onChange={(event) => setField('name', event.target.value)}
              placeholder="Your name"
              autoComplete="name"
            />
            <Input
              label="Phone number"
              type="tel"
              value={values.phone}
              error={errors.phone}
              onChange={(event) => setField('phone', event.target.value)}
              placeholder="+234 800 000 0000"
              autoComplete="tel"
            />
          </div>

          <div className="mt-6">
            <Input
              label="Email address"
              type="email"
              value={values.email}
              error={errors.email}
              onChange={(event) => setField('email', event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
            />
          </div>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <Input
              label="Password"
              type="password"
              value={values.password}
              error={errors.password}
              onChange={(event) => setField('password', event.target.value)}
              placeholder="At least 8 characters"
              autoComplete="new-password"
            />
            <Input
              label="Confirm password"
              type="password"
              value={values.password_confirmation}
              error={errors.password_confirmation}
              onChange={(event) => setField('password_confirmation', event.target.value)}
              placeholder="Repeat your password"
              autoComplete="new-password"
            />
          </div>

          <div className="mt-6">
            <Select
              label="Starting course (optional)"
              options={[
                { value: '', label: 'Choose a course later' },
                ...courses.map((course) => ({ value: String(course.id), label: `${course.title} · ${course.duration_label}` })),
              ]}
              value={values.course_id}
              error={errors.course_id}
              onChange={(event) => setField('course_id', event.target.value)}
            />
          </div>

          {formError !== '' && (
            <p className="mt-5 flex items-center gap-2 text-sm font-medium text-red-600" role="alert">
              <AlertCircle size={16} />
              {formError}
            </p>
          )}

          <Button type="submit" variant="orange" size="lg" className="mt-7 w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Creating account…' : 'Create student account'}
          </Button>
          <p className="mt-6 text-center text-sm text-muted">
            Already registered? <Link to="/login" className="font-bold text-brand-turquoiseDark hover:text-brand-orange">Sign in</Link>
          </p>
        </form>
      </div>
    </section>
  );
}
