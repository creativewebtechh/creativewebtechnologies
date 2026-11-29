import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { useAuth } from '../context/AuthContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { ApiError, type ApiFieldErrors } from '../lib/api';
import { validateLogin } from '../lib/validation';

export function LoginPage({ roleHint = 'student' }: { roleHint?: 'admin' | 'student' }) {
  useDocumentMeta({
    title: roleHint === 'admin' ? 'Administrator sign in' : 'Student sign in',
    description: 'Sign in to your CREATIVEWEB TECHNOLOGIES LIMITED academy or administration dashboard.',
  });

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState<ApiFieldErrors>({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const setField = (field: keyof typeof values, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: '' }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateLogin(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      setFormError('Enter a valid email and password.');
      return;
    }

    setIsSubmitting(true);
    setFormError('');
    try {
      const user = await login(values.email, values.password);
      const state = location.state as { from?: string } | null;
      const requested = state?.from;
      if (requested !== undefined && requested !== '' && ((user.role === 'admin' && requested.startsWith('/admin')) || (user.role === 'student' && requested.startsWith('/student')))) {
        navigate(requested, { replace: true });
      } else {
        navigate(user.role === 'admin' ? '/admin' : '/student', { replace: true });
      }
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.errors ?? {});
        setFormError(error.message);
      } else {
        setFormError('Sign in is unavailable right now. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="section">
      <div className="container grid gap-12 lg:grid-cols-2 lg:items-center">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-brand-turquoiseDark">
            {roleHint === 'admin' ? 'Administration' : 'Academy portal'}
          </p>
          <h1 className="section-heading mt-3">
            {roleHint === 'admin' ? 'Administrator sign in.' : 'Welcome back.'}
          </h1>
          <p className="section-subheading mt-5 text-left">
            {roleHint === 'admin'
              ? 'Manage enquiries, students, courses, enrolments and payments.'
              : 'Access your courses, track duration, view payments and continue learning.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="rounded-panel border border-brand-border bg-white p-7 shadow-soft md:p-9" noValidate>
          <Input
            label="Email address"
            type="email"
            value={values.email}
            error={errors.email}
            onChange={(event) => setField('email', event.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
          />
          <div className="mt-6">
            <Input
              label="Password"
              type="password"
              value={values.password}
              error={errors.password}
              onChange={(event) => setField('password', event.target.value)}
              placeholder="Your password"
              autoComplete="current-password"
            />
          </div>

          {formError !== '' && (
            <p className="mt-5 flex items-center gap-2 text-sm font-medium text-red-600" role="alert">
              <AlertCircle size={16} />
              {formError}
            </p>
          )}

          <Button type="submit" variant="orange" size="lg" className="mt-7 w-full" disabled={isSubmitting}>
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </Button>

          {roleHint === 'student' && (
            <p className="mt-6 text-center text-sm text-muted">
              New to the academy? <Link to="/register" className="font-bold text-brand-turquoiseDark hover:text-brand-orange">Create an account</Link>
            </p>
          )}
        </form>
      </div>
    </section>
  );
}
