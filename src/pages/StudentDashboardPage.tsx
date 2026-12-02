import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  CreditCard,
  Download,
  FileText,
  RefreshCw,
  Send,
  Sparkles,
  Upload,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { ButtonLink } from '../components/ui/ButtonLink';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Textarea } from '../components/ui/Textarea';
import { DashboardShell } from '../components/layout/DashboardShell';
import { useAuth } from '../context/AuthContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import {
  api,
  apiUrl,
  ApiError,
  type Enrollment,
  type ResendVerificationResponse,
} from '../lib/api';

type StudentTab = 'overview' | 'enrollments' | 'notes' | 'submissions';

interface StudentNote {
  id: number;
  title: string;
  filename: string;
  file_size: number;
  course_title: string | null;
  course_slug: string | null;
  created_at: string;
  download_path: string;
}

interface StudentSubmission {
  id: number;
  title: string;
  message: string;
  course_id: number | null;
  course_title: string | null;
  filename: string | null;
  file_size: number;
  status: 'submitted' | 'reviewed';
  admin_remark: string | null;
  reviewed_at: string | null;
  created_at: string;
  has_file: boolean;
  download_path: string | null;
}

const navItems = [
  { to: '/student', label: 'Overview', end: true },
  { to: '/student/enrollments', label: 'My enrolments' },
  { to: '/student/notes', label: 'Course notes' },
  { to: '/student/submissions', label: 'My submissions' },
];

const titles: Record<StudentTab, [string, string]> = {
  overview: ['My learning', 'A clear view of your courses, notes, payments and tutor feedback.'],
  enrollments: ['My enrolments', 'Track course duration, payment status and total paid in one place.'],
  notes: ['Course notes', 'Download the PDF notes your academy tutors have shared with you.'],
  submissions: ['My submissions', 'Send a note or PDF to your tutor and read their feedback here.'],
};

function studentTab(pathname: string): StudentTab {
  if (pathname.startsWith('/student/notes')) return 'notes';
  if (pathname.startsWith('/student/submissions')) return 'submissions';
  if (pathname.startsWith('/student/enrollments')) return 'enrollments';
  return 'overview';
}

function formatBytes(bytes: number): string {
  if (bytes <= 0) return '';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function formatDate(value: string): string {
  return value.slice(0, 10);
}

export function StudentDashboardPage() {
  const location = useLocation();
  const tab = studentTab(location.pathname);
  const [searchParams] = useSearchParams();
  const { user } = useAuth();

  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [notes, setNotes] = useState<StudentNote[]>([]);
  const [submissions, setSubmissions] = useState<StudentSubmission[]>([]);
  const [loadingEnrollments, setLoadingEnrollments] = useState(true);
  const [loadingNotes, setLoadingNotes] = useState(true);
  const [loadingSubmissions, setLoadingSubmissions] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyEnrollment, setBusyEnrollment] = useState<number | null>(null);
  const [resending, setResending] = useState(false);

  const [form, setForm] = useState({
    title: '',
    course_id: '',
    message: '',
    file_name: '',
    file_base64: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [formStatus, setFormStatus] = useState<{ message: string; ok: boolean } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useDocumentMeta({
    title: titles[tab][0],
    description: titles[tab][1],
  });

  const loadEnrollments = useCallback(async () => {
    setLoadingEnrollments(true);
    setError('');
    try {
      const response = await api.get<{ enrollments: Enrollment[] }>('/me/enrollments');
      setEnrollments(response.enrollments);
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : 'Unable to load your dashboard.');
    } finally {
      setLoadingEnrollments(false);
    }
  }, []);

  const loadNotes = useCallback(async () => {
    setLoadingNotes(true);
    setError('');
    try {
      const response = await api.get<{ notes: StudentNote[] }>('/me/notes');
      setNotes(response.notes);
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : 'Unable to load course notes.');
    } finally {
      setLoadingNotes(false);
    }
  }, []);

  const loadSubmissions = useCallback(async () => {
    setLoadingSubmissions(true);
    setError('');
    try {
      const response = await api.get<{ submissions: StudentSubmission[] }>('/me/submissions');
      setSubmissions(response.submissions);
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : 'Unable to load your submissions.');
    } finally {
      setLoadingSubmissions(false);
    }
  }, []);

  useEffect(() => {
    void loadEnrollments();
  }, [loadEnrollments]);

  useEffect(() => {
    if (tab === 'notes') void loadNotes();
  }, [loadNotes, tab]);

  useEffect(() => {
    if (tab === 'submissions') void loadSubmissions();
  }, [loadSubmissions, tab]);

  useEffect(() => {
    const payment = searchParams.get('payment');
    if (payment === 'verified') {
      setNotice('Payment verified. Your enrolment has been updated.');
      void loadEnrollments();
    } else if (payment === 'cancelled') {
      setNotice('Payment was cancelled. You can try again from your enrolments.');
    }
  }, [loadEnrollments, searchParams]);

  const totals = useMemo(() => {
    const paid = enrollments.filter((item) => item.payment_status === 'paid');
    return {
      courses: enrollments.length,
      paidCourses: paid.length,
      amountPaid: paid.reduce((sum, item) => sum + item.amount_paid, 0),
      pending: enrollments.length - paid.length,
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
      await loadEnrollments();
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
      setNotice(
        response.verification_email_sent
          ? response.message
          : `${response.message} Check the local verification link in the response.`
      );
    } catch (requestError) {
      setNotice(requestError instanceof ApiError ? requestError.message : 'Unable to resend the verification email.');
    } finally {
      setResending(false);
    }
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (file === null) {
      setForm((current) => ({ ...current, file_name: '', file_base64: '' }));
      return;
    }
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setFormStatus({ message: 'Choose a PDF file to attach.', ok: false });
      event.target.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setFormStatus({ message: 'The PDF must be 10 MB or smaller.', ok: false });
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      setForm((current) => ({ ...current, file_name: file.name, file_base64: result }));
      setFormStatus(null);
    };
    reader.onerror = () => {
      setFormStatus({ message: 'That file could not be read. Try another PDF.', ok: false });
    };
    reader.readAsDataURL(file);
  };

  const submitNote = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setFormStatus(null);
    try {
      const response = await api.post<{ message: string }>('/me/submissions', form);
      setForm({ title: '', course_id: '', message: '', file_name: '', file_base64: '' });
      if (fileInputRef.current !== null) {
        fileInputRef.current.value = '';
      }
      setFormStatus({ message: response.message, ok: true });
      await loadSubmissions();
    } catch (requestError) {
      setFormStatus({
        message: requestError instanceof ApiError ? requestError.message : 'Unable to submit your note.',
        ok: false,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const refresh = () => {
    void loadEnrollments();
    if (tab === 'notes') void loadNotes();
    if (tab === 'submissions') void loadSubmissions();
  };

  const renderOverview = () => (
    <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
      <section className="rounded-3xl border border-brand-border bg-white p-6 shadow-soft sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-brand-charcoal">Continue learning</h2>
            <p className="mt-1 text-sm text-muted">Your most recent academy pathways.</p>
          </div>
          <ButtonLink to="/student/enrollments" variant="outline" size="sm">View all</ButtonLink>
        </div>
        {loadingEnrollments ? (
          <p className="mt-6 text-muted">Loading courses…</p>
        ) : enrollments.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-dashed border-brand-border bg-brand-light p-6 text-center">
            <p className="font-bold text-brand-charcoal">No enrolments yet.</p>
            <p className="mt-1 text-sm text-muted">Choose a pathway from the academy catalogue to get started.</p>
            <ButtonLink to="/academy" variant="orange" size="sm" className="mt-4">Explore courses</ButtonLink>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {enrollments.slice(0, 3).map((enrollment) => (
              <Link
                key={enrollment.enrollment_id}
                to="/student/enrollments"
                className="flex items-center justify-between gap-4 rounded-2xl border border-brand-border px-4 py-3 transition hover:border-brand-turquoise/50 hover:bg-brand-pale/40"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold text-brand-charcoal">{enrollment.title}</p>
                  <p className="mt-0.5 text-xs text-muted">{enrollment.level} · {enrollment.duration_label}</p>
                </div>
                <span
                  className={`badge shrink-0 ${
                    enrollment.payment_status === 'paid'
                      ? 'bg-brand-pale text-brand-turquoiseDark'
                      : 'bg-brand-orange/10 text-brand-orangeDark'
                  }`}
                >
                  {enrollment.payment_status}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-3xl border border-brand-border bg-white p-6 shadow-soft sm:p-7">
        <h2 className="text-xl font-bold text-brand-charcoal">Quick actions</h2>
        <p className="mt-1 text-sm text-muted">Everything you need to keep moving.</p>
        <div className="mt-5 grid gap-3">
          <ButtonLink to="/student/notes" variant="orange" className="justify-between">
            <span className="inline-flex items-center gap-2"><FileText size={17} /> Course notes</span>
            <span aria-hidden="true">→</span>
          </ButtonLink>
          <ButtonLink to="/student/submissions" variant="outline" className="justify-between">
            <span className="inline-flex items-center gap-2"><Send size={17} /> Submit a note</span>
            <span aria-hidden="true">→</span>
          </ButtonLink>
          <ButtonLink to="/academy" variant="ghost" className="justify-between">
            <span className="inline-flex items-center gap-2"><Sparkles size={17} /> Browse academy</span>
            <span aria-hidden="true">→</span>
          </ButtonLink>
        </div>
        {totals.pending > 0 && (
          <p className="mt-5 rounded-2xl bg-brand-orange/10 px-4 py-3 text-sm font-medium text-brand-orangeDark">
            {totals.pending} {totals.pending === 1 ? 'course is' : 'courses are'} awaiting payment.
          </p>
        )}
      </section>
    </div>
  );

  const renderEnrollments = () => (
    <section>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-brand-charcoal">Enrolments</h2>
          <p className="mt-1 text-sm text-muted">Pay for pending courses or review completed ones.</p>
        </div>
        <ButtonLink to="/academy" variant="outline" size="sm">Browse courses</ButtonLink>
      </div>

      {loadingEnrollments ? (
        <p className="text-muted">Loading enrolments…</p>
      ) : enrollments.length === 0 ? (
        <div className="rounded-3xl border border-brand-border bg-white p-8 text-center shadow-soft">
          <p className="text-lg font-bold text-brand-charcoal">No enrolments yet.</p>
          <p className="mt-2 text-sm text-muted">Choose a pathway from the academy catalogue to get started.</p>
          <ButtonLink to="/academy" variant="orange" className="mt-5">Explore courses</ButtonLink>
        </div>
      ) : (
        <div className="grid gap-4">
          {enrollments.map((enrollment) => (
            <article
              key={enrollment.enrollment_id}
              className="rounded-3xl border border-brand-border bg-white p-5 shadow-soft transition hover:border-brand-turquoise/40 sm:p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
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
                    {enrollment.level} ·{' '}
                    <span className="inline-flex items-center gap-1">
                      <Clock3 size={14} />{enrollment.duration_label}
                    </span>
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="text-xs uppercase tracking-widest text-muted">Amount paid</p>
                  <p className="text-lg font-bold text-brand-charcoal">₦{enrollment.amount_paid.toLocaleString()}</p>
                  {enrollment.price_ngn !== null && enrollment.payment_status !== 'paid' && (
                    <p className="text-xs text-muted">Fee: ₦{enrollment.price_ngn.toLocaleString()}</p>
                  )}
                </div>
              </div>

              {enrollment.skills.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {enrollment.skills.map((skill) => (
                    <span key={skill} className="rounded-pill border border-brand-border px-3 py-1 text-[11px] font-semibold text-brand-charcoal">
                      {skill}
                    </span>
                  ))}
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-brand-border pt-4">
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
    </section>
  );

  const renderNotes = () => (
    <section>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-brand-charcoal">Course notes</h2>
          <p className="mt-1 text-sm text-muted">PDFs shared by your tutors for courses you are enrolled in.</p>
        </div>
        <ButtonLink to="/student/submissions" variant="orange" size="sm">Submit a note</ButtonLink>
      </div>

      {loadingNotes ? (
        <p className="text-muted">Loading notes…</p>
      ) : notes.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-brand-border bg-white p-8 text-center shadow-soft">
          <FileText className="mx-auto text-brand-turquoiseDark" size={28} />
          <p className="mt-3 text-lg font-bold text-brand-charcoal">No notes yet.</p>
          <p className="mt-2 text-sm text-muted">Your tutor&apos;s shared PDFs will appear here.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {notes.map((note) => (
            <article key={note.id} className="flex h-full flex-col rounded-3xl border border-brand-border bg-white p-5 shadow-soft transition hover:-translate-y-0.5 hover:shadow-panel">
              <div className="flex items-start gap-3">
                <span className="rounded-2xl bg-brand-pale p-3 text-brand-turquoiseDark">
                  <FileText size={20} />
                </span>
                <div className="min-w-0">
                  <h3 className="font-bold leading-snug text-brand-charcoal">{note.title}</h3>
                  <p className="mt-1 text-xs text-muted">
                    {note.course_title ?? 'Academy note'} · {formatBytes(note.file_size) || 'PDF'} · {formatDate(note.created_at)}
                  </p>
                </div>
              </div>
              <div className="mt-auto pt-5">
                <a
                  href={apiUrl(note.download_path)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-brand-pale px-4 py-2.5 text-sm font-bold text-brand-turquoiseDark transition hover:bg-brand-turquoise/15"
                >
                  <Download size={16} /> View PDF
                </a>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );

  const renderSubmissions = () => (
    <section className="space-y-6">
      <form onSubmit={submitNote} className="rounded-3xl border border-brand-border bg-white p-6 shadow-soft sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-brand-charcoal">Submit a note</h2>
            <p className="mt-1 text-sm text-muted">Send a message or PDF to your tutor for review and feedback.</p>
          </div>
          <span className="rounded-full bg-brand-pale px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-brand-turquoiseDark">
            Tutor reviewed
          </span>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Input
            label="Title"
            value={form.title}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
            placeholder="e.g. Week 3 React exercise"
            required
          />
          <Select
            label="Course (optional)"
            value={form.course_id}
            onChange={(event) => setForm({ ...form, course_id: event.target.value })}
            options={[
              { value: '', label: 'General note' },
              ...enrollments.map((enrollment) => ({ value: String(enrollment.course_id), label: enrollment.title })),
            ]}
          />
        </div>

        <div className="mt-4">
          <Textarea
            label="Note"
            value={form.message}
            onChange={(event) => setForm({ ...form, message: event.target.value })}
            placeholder="Share your question, progress update or anything your tutor should review."
            rows={4}
          />
        </div>

        <label className="mt-4 block">
          <span className="label">Attach PDF (optional)</span>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            onChange={handleFileChange}
            className="mt-1 block w-full rounded-2xl border border-brand-border bg-white px-4 py-3 text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-brand-pale file:px-4 file:py-2 file:text-xs file:font-bold file:text-brand-turquoiseDark"
          />
          <span className="mt-1 block text-xs text-muted">PDF up to 10 MB.</span>
        </label>

        {form.file_name !== '' && (
          <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-brand-pale px-3 py-1 text-xs font-semibold text-brand-turquoiseDark">
            <FileText size={14} /> {form.file_name}
          </p>
        )}

        {formStatus !== null && (
          <p className={`mt-4 text-sm font-medium ${formStatus.ok ? 'text-brand-turquoiseDark' : 'text-red-600'}`} role="status">
            {formStatus.message}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <Button type="submit" variant="orange" disabled={submitting}>
            <Upload className="mr-2 h-4 w-4" />
            {submitting ? 'Submitting…' : 'Submit note'}
          </Button>
          <span className="text-xs text-muted">Your tutor will review this and leave a remark.</span>
        </div>
      </form>

      <div>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-brand-charcoal">Submission history</h2>
            <p className="mt-1 text-sm text-muted">Your notes and the feedback you have received.</p>
          </div>
          <Button variant="ghost" size="sm" onClick={() => void loadSubmissions()} disabled={loadingSubmissions}>
            <RefreshCw className="mr-2 h-4 w-4" /> Refresh
          </Button>
        </div>

        {loadingSubmissions ? (
          <p className="text-muted">Loading submissions…</p>
        ) : submissions.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-brand-border bg-white p-8 text-center shadow-soft">
            <Send className="mx-auto text-brand-turquoiseDark" size={28} />
            <p className="mt-3 text-lg font-bold text-brand-charcoal">Nothing submitted yet.</p>
            <p className="mt-2 text-sm text-muted">Use the form above to send your first note.</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {submissions.map((submission) => (
              <article key={submission.id} className="rounded-3xl border border-brand-border bg-white p-5 shadow-soft sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-bold text-brand-charcoal">{submission.title}</h3>
                    <p className="mt-1 text-xs text-muted">
                      {submission.course_title ?? 'General note'} · {formatDate(submission.created_at)}
                    </p>
                  </div>
                  <span
                    className={`badge ${
                      submission.status === 'reviewed'
                        ? 'bg-brand-pale text-brand-turquoiseDark'
                        : 'bg-brand-orange/10 text-brand-orangeDark'
                    }`}
                  >
                    {submission.status}
                  </span>
                </div>

                {submission.message !== '' && (
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-muted">{submission.message}</p>
                )}

                {submission.has_file && submission.download_path !== null && (
                  <a
                    href={apiUrl(submission.download_path)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-brand-turquoiseDark hover:text-brand-orange"
                  >
                    <Download size={15} /> {submission.filename ?? 'View attachment'}
                    {submission.file_size > 0 ? ` (${formatBytes(submission.file_size)})` : ''}
                  </a>
                )}

                {submission.status === 'reviewed' && (
                  <div className="mt-4 rounded-2xl border border-brand-turquoise/25 bg-brand-pale/70 p-4">
                    <p className="text-[10px] font-bold uppercase tracking-widest text-brand-turquoiseDark">Tutor remark</p>
                    <p className="mt-1 whitespace-pre-wrap text-sm text-brand-charcoal">
                      {submission.admin_remark ?? 'Reviewed by the academy team.'}
                    </p>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );

  return (
    <DashboardShell title={titles[tab][0]} subtitle={titles[tab][1]} navItems={navItems}>
      {user?.role === 'student' && !user.email_verified && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-brand-orange/30 bg-brand-pale p-5">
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

      <section className="relative mb-6 overflow-hidden rounded-[2rem] bg-gradient-to-br from-ink via-brand-turquoiseDark to-brand-turquoise p-6 text-white shadow-panel sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 h-48 w-48 rounded-full bg-brand-orange/20 blur-2xl" />
        <div className="relative">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-brand-turquoise">
            <Sparkles className="mr-2 inline h-3.5 w-3.5" /> Academy portal
          </p>
          <h2 className="mt-2 text-2xl font-bold sm:text-3xl">Welcome back, {user?.name?.split(' ')[0] ?? 'student'}.</h2>
          <p className="mt-2 max-w-2xl text-sm text-white/75 sm:text-base">
            Keep track of your courses, download tutor notes and send work for feedback — all in one place.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              ['Courses', loadingEnrollments ? '—' : String(totals.courses)],
              ['Paid', loadingEnrollments ? '—' : String(totals.paidCourses)],
              ['Pending', loadingEnrollments ? '—' : String(totals.pending)],
              ['Total paid', loadingEnrollments ? '—' : `₦${totals.amountPaid.toLocaleString()}`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-sm">
                <p className="text-[10px] font-bold uppercase tracking-widest text-white/60">{label}</p>
                <p className="mt-1 text-lg font-bold">{value}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink to="/student/notes" variant="orange" size="sm">View notes</ButtonLink>
            <ButtonLink to="/student/submissions" variant="outline" size="sm" className="border-white/40 text-white hover:text-brand-turquoise">
              Submit work
            </ButtonLink>
          </div>
        </div>
      </section>

      {notice !== '' && (
        <div className="mb-5 flex items-center gap-2 rounded-2xl border border-brand-turquoise/30 bg-brand-pale px-4 py-3 text-sm text-brand-charcoal" role="status">
          <CheckCircle2 size={16} className="text-brand-turquoiseDark" />
          {notice}
        </div>
      )}

      {error !== '' && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          <span className="flex items-center gap-2"><AlertCircle size={16} />{error}</span>
          <Button variant="ghost" size="sm" onClick={refresh}>Retry</Button>
        </div>
      )}

      {tab === 'overview' && renderOverview()}
      {tab === 'enrollments' && renderEnrollments()}
      {tab === 'notes' && renderNotes()}
      {tab === 'submissions' && renderSubmissions()}
    </DashboardShell>
  );
}
