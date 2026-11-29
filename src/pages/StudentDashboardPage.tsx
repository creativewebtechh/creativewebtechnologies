import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Clock3, CreditCard, RefreshCw } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { ButtonLink } from '../components/ui/ButtonLink';
import { DashboardShell } from '../components/layout/DashboardShell';
import { useAuth } from '../context/AuthContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { api, ApiError, type Enrollment, type ResendVerificationResponse } from '../lib/api';

const navItems = [
  { to: '/student', label: 'Overview', end: true },
  { to: '/student/enrollments', label: 'My enrolments' },
];

export function StudentDashboardPage() {
  useDocumentMeta({
    title: 'Student dashboard',
    description: 'Track academy courses, learning duration, payment status and total amount paid.',
  });

  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyEnrollment, setBusyEnrollment] = useState<number | null>(null);
  const [resending, setResending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get<{ enrollments: Enrollment[] }>('/me/enrollments');
      setEnrollments(response.enrollments);
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : 'Unable to load your dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const payment = searchParams.get('payment');
    if (payment === 'verified') {
      setNotice('Payment verified. Your enrolment has been updated.');
      void load();
    } else if (payment === 'cancelled') {
      setNotice('Payment was cancelled. You can try again below.');
    }
  }, [load, searchParams]);

  const totals = useMemo(() => {
    const paid = enrollments.filter((item) => item.payment_status === 'paid');
    return {
      courses: enrollments.length,
      paidCourses: paid.length,
      amountPaid: paid.reduce((sum, item) => sum + item.amount_paid, 0),
    };
  }, [enrollments]);

  const handlePay = async (enrollmentId: number) => {
    setBusyEnrollment(enrollmentId);
    setNotice('');
    try {
      const response = await api.post<{ checkout_url: string }>('/payments/initialize', {
        enrollment_id: enrollmentId,
      });
      window.location.assign(response.checkout_url);
    } catch (requestError) {
      setNotice(requestError instanceof ApiError ? requestError.message : 'Unable to start payment.');
      setBusyEnrollment(null);
    }
  };

  const handleVerify = async (enrollment: Enrollment) => {
    if (enrollment.tx_ref === null || enrollment.tx_ref === '') {
      setNotice('No payment reference is linked to this enrolment yet.');
      return;
    }
    setBusyEnrollment(enrollment.enrollment_id);
    setNotice('');
    try {
      await api.post<{ message: string }>(`/payments/verify/${encodeURIComponent(enrollment.tx_ref)}`, {});
      setNotice('Payment status checked.');
      await load();
    } catch (requestError) {
      setNotice(requestError instanceof ApiError ? requestError.message : 'Unable to verify this payment.');
    } finally {
      setBusyEnrollment(null);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setNotice('');
    try {
      const response = await api.post<ResendVerificationResponse>('/email/resend', {});
      setNotice(response.verification_email_sent ? response.message : `${response.message} Check the local verification link in the response.`);
    } catch (requestError) {
      setNotice(requestError instanceof ApiError ? requestError.message : 'Unable to resend the verification email.');
    } finally {
      setResending(false);
    }
  };

  return (
    <DashboardShell
      title="My learning"
      subtitle="A clear view of your courses, duration, skills and payments."
      navItems={navItems}
    >
      {user?.role === 'student' && !user.email_verified && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-panel border border-brand-orange/30 bg-brand-pale p-5">
          <div>
            <p className="font-bold text-brand-charcoal">Verify your email address</p>
            <p className="mt-1 text-sm text-muted">Confirm your email to unlock course payments. Check your inbox or request a new link.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <ButtonLink to="/verify-email" variant="outline" size="sm">How it works</ButtonLink>
            <Button variant="orange" size="sm" onClick={() => void handleResend()} disabled={resending}>
              {resending ? 'Sending…' : 'Resend email'}
            </Button>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ['Courses', String(totals.courses)],
          ['Paid pathways', String(totals.paidCourses)],
          ['Total paid', `₦${totals.amountPaid.toLocaleString()}`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-3xl border border-brand-border bg-white p-6 shadow-soft">
            <p className="text-xs font-bold uppercase tracking-widest text-muted">{label}</p>
            <p className="mt-2 text-2xl font-bold text-brand-charcoal">{value}</p>
          </div>
        ))}
      </div>

      {notice !== '' && (
        <div className="mt-6 flex items-center gap-2 rounded-2xl border border-brand-turquoise/30 bg-brand-pale px-4 py-3 text-sm text-brand-charcoal" role="status">
          <CheckCircle2 size={16} className="text-brand-turquoiseDark" />
          {notice}
        </div>
      )}

      {error !== '' && (
        <div className="mt-6 flex items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          <span className="flex items-center gap-2"><AlertCircle size={16} />{error}</span>
          <Button variant="ghost" size="sm" onClick={() => void load()}>Retry</Button>
        </div>
      )}

      <div className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-bold text-brand-charcoal">Enrolments</h2>
          <ButtonLink to="/academy" variant="outline" size="sm">Browse courses</ButtonLink>
        </div>

        {loading ? (
          <p className="mt-6 text-muted">Loading enrolments…</p>
        ) : enrollments.length === 0 ? (
          <div className="mt-6 rounded-panel border border-brand-border bg-white p-8 text-center">
            <p className="text-lg font-bold text-brand-charcoal">No enrolments yet.</p>
            <p className="mt-2 text-sm text-muted">Choose a pathway from the academy catalogue to get started.</p>
            <ButtonLink to="/academy" variant="orange" className="mt-5">Explore courses</ButtonLink>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {enrollments.map((enrollment) => (
              <article key={enrollment.enrollment_id} className="rounded-3xl border border-brand-border bg-white p-6 shadow-soft">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-brand-charcoal">{enrollment.title}</h3>
                      <span
                        className={`badge ${
                          enrollment.payment_status === 'paid'
                            ? 'bg-brand-pale text-brand-turquoiseDark'
                            : 'bg-brand-orange/10 text-brand-orangeDark'
                        }`}
                      >
                        {enrollment.payment_status}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-muted">
                      {enrollment.level} · <span className="inline-flex items-center gap-1"><Clock3 size={14} />{enrollment.duration_label}</span>
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs uppercase tracking-widest text-muted">Amount paid</p>
                    <p className="text-lg font-bold text-brand-charcoal">₦{enrollment.amount_paid.toLocaleString()}</p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2">
                  {enrollment.skills.map((skill) => (
                    <span key={skill} className="rounded-pill border border-brand-border px-3 py-1 text-[11px] font-semibold text-brand-charcoal">
                      {skill}
                    </span>
                  ))}
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-brand-border pt-5">
                  <Link to={`/academy/courses/${enrollment.slug}`} className="text-sm font-bold text-brand-turquoiseDark hover:text-brand-orange">
                    View course details
                  </Link>
                  {enrollment.payment_status === 'pending' && (
                    <Button
                      variant="orange"
                      size="sm"
                      onClick={() => void handlePay(enrollment.enrollment_id)}
                      disabled={busyEnrollment === enrollment.enrollment_id}
                    >
                      <CreditCard className="mr-2 h-4 w-4" />
                      {busyEnrollment === enrollment.enrollment_id ? 'Opening checkout…' : 'Pay now'}
                    </Button>
                  )}
                  {enrollment.tx_ref !== null && enrollment.tx_ref !== '' && enrollment.payment_status === 'pending' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleVerify(enrollment)}
                      disabled={busyEnrollment === enrollment.enrollment_id}
                    >
                      <RefreshCw className="mr-2 h-4 w-4" />
                      Check payment
                    </Button>
                  )}
                </div>
                {enrollment.tx_ref !== null && enrollment.tx_ref !== '' && (
                  <p className="mt-3 text-xs text-muted">Reference: {enrollment.tx_ref}</p>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
