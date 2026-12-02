import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Download, FileText, RefreshCw, Trash2, Upload } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Textarea } from '../components/ui/Textarea';
import { DashboardShell } from '../components/layout/DashboardShell';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { api, apiUrl, ApiError } from '../lib/api';

type Tab = 'overview' | 'requests' | 'courses' | 'students' | 'enrollments' | 'payments' | 'notes' | 'submissions' | 'settings' | 'admins';

interface Overview {
  contacts: number;
  pending_contacts: number;
  quotes: number;
  pending_quotes: number;
  students: number;
  courses: number;
  paid_enrollments: number;
  revenue_ngn: number;
}

interface RequestRow {
  id: number;
  name: string;
  email: string;
  phone: string;
  company?: string;
  project_type: string;
  message?: string;
  description?: string;
  budget: string;
  timeline: string;
  status: string;
  admin_notes: string | null;
  created_at: string;
}

interface AdminCourse {
  id: number;
  slug: string;
  title: string;
  description: string;
  objectives: string | string[];
  skills: string | string[];
  level: string;
  duration_label: string;
  price_ngn: number | null;
  active: number;
  sort_order: number;
}

interface StudentRow {
  id: number;
  name: string;
  email: string;
  phone: string;
  created_at: string;
  enrollments: number;
  total_paid: number;
}

interface EnrollmentRow {
  id: number;
  status: string;
  created_at: string;
  student_name: string;
  email: string;
  course_title: string;
  price_ngn: number | null;
  amount_paid: number;
}

interface PaymentRow {
  id: number;
  tx_ref: string;
  amount_ngn: number;
  currency: string;
  status: string;
  paid_at: string | null;
  created_at: string;
  student_name: string;
  course_title: string;
}

interface AdminRow {
  id: number;
  name: string;
  email: string;
  role: string;
  created_at: string;
}

interface AdminNote {
  id: number;
  title: string;
  filename: string;
  file_size: number;
  course_id: number | null;
  course_title: string | null;
  student_id: number | null;
  student_name: string | null;
  student_email: string | null;
  created_at: string;
  download_path: string;
}

interface AdminNoteCourse {
  id: number;
  title: string;
  slug: string;
}

interface AdminNoteStudent {
  id: number;
  name: string;
  email: string;
}

interface NotesResponse {
  notes: AdminNote[];
  courses: AdminNoteCourse[];
  students: AdminNoteStudent[];
}

interface AdminSubmission {
  id: number;
  title: string;
  message: string;
  course_title: string | null;
  student_name: string;
  student_email: string;
  filename: string | null;
  file_size: number;
  status: 'submitted' | 'reviewed';
  admin_remark: string | null;
  reviewed_at: string | null;
  created_at: string;
  has_file: boolean;
  download_path: string | null;
}

interface SettingsSnapshot {
  payment: {
    secret_key_set: boolean;
    secret_hash_set: boolean;
    currency: string;
    redirect_url: string;
  };
  smtp: {
    host: string;
    port: string;
    username: string;
    password_set: boolean;
    encryption: string;
    auth: string;
    helo: string;
    timeout: string;
    from_email: string;
    from_name: string;
    notification_email: string;
  };
}

const navItems = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/requests', label: 'Requests' },
  { to: '/admin/courses', label: 'Courses' },
  { to: '/admin/students', label: 'Students' },
  { to: '/admin/enrollments', label: 'Enrolments' },
  { to: '/admin/payments', label: 'Payments' },
  { to: '/admin/notes', label: 'Notes' },
  { to: '/admin/submissions', label: 'Submissions' },
  { to: '/admin/settings', label: 'Settings' },
  { to: '/admin/admins', label: 'Admins' },
];

const titles: Record<Tab, [string, string]> = {
  overview: ['Operations overview', 'Enquiries, academy growth and verified revenue at a glance.'],
  requests: ['Incoming requests', 'Review contact messages and quote briefs and update their status.'],
  courses: ['Course management', 'Set a fee above zero to make a course purchasable, then control its visibility.'],
  students: ['Students', 'See registered students, enrolment counts and total payments.'],
  enrollments: ['Enrolments', 'Track every learner pathway and update enrolment status.'],
  payments: ['Payments', 'Review Flutterwave transactions and correct payment status when needed.'],
  notes: ['PDF course notes', 'Upload PDF notes for a course or a specific student to view in their portal.'],
  submissions: ['Student submissions', 'Read student notes, open attached PDFs and leave tutor feedback.'],
  settings: ['Payment and email settings', 'Connect Flutterwave and SMTP so students can pay and receive account emails.'],
  admins: ['Administrators', 'Add trusted team members who can access this dashboard.'],
};

function tabFromPath(pathname: string): Tab {
  if (pathname.startsWith('/admin/requests')) return 'requests';
  if (pathname.startsWith('/admin/courses')) return 'courses';
  if (pathname.startsWith('/admin/students')) return 'students';
  if (pathname.startsWith('/admin/enrollments')) return 'enrollments';
  if (pathname.startsWith('/admin/payments')) return 'payments';
  if (pathname.startsWith('/admin/notes')) return 'notes';
  if (pathname.startsWith('/admin/submissions')) return 'submissions';
  if (pathname.startsWith('/admin/settings')) return 'settings';
  if (pathname.startsWith('/admin/admins')) return 'admins';
  return 'overview';
}

function messageFrom(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

function asList(value: string | string[] | undefined): string[] {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string' || value.trim() === '') return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function money(value: number): string {
  return `₦${Number(value).toLocaleString()}`;
}

function fileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function shortDate(value: string): string {
  return value.slice(0, 10);
}

export function AdminDashboardPage() {
  useDocumentMeta({
    title: 'Admin dashboard',
    description: 'Administration dashboard for CREATIVEWEB TECHNOLOGIES LIMITED enquiries, academy and payments.',
  });

  const location = useLocation();
  const [tab, setTab] = useState<Tab>(() => tabFromPath(location.pathname));
  const [requestType, setRequestType] = useState<'contact' | 'quote'>('contact');
  const [overview, setOverview] = useState<Overview | null>(null);
  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [courses, setCourses] = useState<AdminCourse[]>([]);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [enrollments, setEnrollments] = useState<EnrollmentRow[]>([]);
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [notesData, setNotesData] = useState<NotesResponse | null>(null);
  const [submissions, setSubmissions] = useState<AdminSubmission[]>([]);
  const [settings, setSettings] = useState<SettingsSnapshot | null>(null);
  const [admins, setAdmins] = useState<AdminRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setTab(tabFromPath(location.pathname));
  }, [location.pathname]);

  const load = useCallback(
    async (nextTab: Tab, type: 'contact' | 'quote') => {
      setLoading(true);
      setError('');
      try {
        if (nextTab === 'overview') {
          setOverview(await api.get<Overview>('/admin/overview'));
        } else if (nextTab === 'requests') {
          const response = await api.get<{ requests: RequestRow[] }>(`/admin/requests?type=${type}`);
          setRequests(response.requests);
        } else if (nextTab === 'courses') {
          const response = await api.get<{ courses: AdminCourse[] }>('/admin/courses');
          setCourses(response.courses);
        } else if (nextTab === 'students') {
          const response = await api.get<{ students: StudentRow[] }>('/admin/students');
          setStudents(response.students);
        } else if (nextTab === 'enrollments') {
          const response = await api.get<{ enrollments: EnrollmentRow[] }>('/admin/enrollments');
          setEnrollments(response.enrollments);
        } else if (nextTab === 'payments') {
          const response = await api.get<{ payments: PaymentRow[] }>('/admin/payments');
          setPayments(response.payments);
        } else if (nextTab === 'notes') {
          setNotesData(await api.get<NotesResponse>('/admin/notes'));
        } else if (nextTab === 'submissions') {
          const response = await api.get<{ submissions: AdminSubmission[] }>('/admin/submissions');
          setSubmissions(response.submissions);
        } else if (nextTab === 'settings') {
          const response = await api.get<{ settings: SettingsSnapshot }>('/admin/settings');
          setSettings(response.settings);
        } else {
          const response = await api.get<{ admins: AdminRow[] }>('/admin/admins');
          setAdmins(response.admins);
        }
      } catch (requestError) {
        setError(messageFrom(requestError, 'Unable to load dashboard data.'));
      } finally {
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    void load(tab, requestType);
  }, [load, requestType, tab]);

  const refresh = async () => {
    setNotice('');
    await load(tab, requestType);
  };

  const renderContent = () => {
    if (loading) {
      return <p className="text-muted">Loading dashboard…</p>;
    }

    if (tab === 'overview') {
      if (overview === null) return null;
      const cards: [string, string][] = [
        ['Contact messages', `${overview.pending_contacts} pending / ${overview.contacts} total`],
        ['Quote requests', `${overview.pending_quotes} pending / ${overview.quotes} total`],
        ['Students', String(overview.students)],
        ['Active courses', String(overview.courses)],
        ['Paid enrolments', String(overview.paid_enrollments)],
        ['Verified revenue', money(overview.revenue_ngn)],
      ];
      return (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map(([label, value]) => (
            <div key={label} className="rounded-3xl border border-brand-border bg-white p-6 shadow-soft">
              <p className="text-xs font-bold uppercase tracking-widest text-muted">{label}</p>
              <p className="mt-2 text-2xl font-bold text-brand-charcoal">{value}</p>
            </div>
          ))}
        </div>
      );
    }

    if (tab === 'requests') {
      return (
        <div>
          <div className="mb-6 flex flex-wrap gap-2">
            {(['contact', 'quote'] as const).map((type) => (
              <Button
                key={type}
                variant={requestType === type ? 'primary' : 'outline'}
                size="sm"
                onClick={() => setRequestType(type)}
              >
                {type === 'contact' ? 'Contact messages' : 'Quote requests'}
              </Button>
            ))}
          </div>
          {requests.length === 0 ? (
            <p className="text-muted">No requests found.</p>
          ) : (
            <div className="space-y-4">
              {requests.map((request) => (
                <RequestCard
                  key={`${requestType}-${request.id}`}
                  request={request}
                  type={requestType}
                  onSaved={refresh}
                />
              ))}
            </div>
          )}
        </div>
      );
    }

    if (tab === 'courses') {
      return <CourseManager courses={courses} onSaved={refresh} />;
    }

    if (tab === 'students') {
      return (
        <div className="overflow-x-auto rounded-3xl border border-brand-border bg-white shadow-soft">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-brand-light text-xs uppercase tracking-widest text-muted">
              <tr><th className="p-4">Student</th><th className="p-4">Phone</th><th className="p-4">Enrolments</th><th className="p-4">Total paid</th><th className="p-4">Joined</th></tr>
            </thead>
            <tbody>
              {students.map((student) => (
                <tr key={student.id} className="border-t border-brand-border">
                  <td className="p-4"><strong>{student.name}</strong><br /><span className="text-muted">{student.email}</span></td>
                  <td className="p-4">{student.phone}</td>
                  <td className="p-4">{student.enrollments}</td>
                  <td className="p-4 font-bold">{money(student.total_paid)}</td>
                  <td className="p-4 text-muted">{student.created_at.slice(0, 10)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (tab === 'enrollments') {
      return (
        <div className="space-y-3">
          {enrollments.map((enrollment) => (
            <EnrollmentCard key={enrollment.id} enrollment={enrollment} onSaved={refresh} />
          ))}
          {enrollments.length === 0 && <p className="text-muted">No enrolments found.</p>}
        </div>
      );
    }

    if (tab === 'payments') {
      return (
        <div className="space-y-3">
          {payments.map((payment) => (
            <PaymentCard key={payment.id} payment={payment} onSaved={refresh} />
          ))}
          {payments.length === 0 && <p className="text-muted">No payments found.</p>}
        </div>
      );
    }

    if (tab === 'notes') {
      return notesData === null ? null : <NotesManager data={notesData} onSaved={refresh} />;
    }

    if (tab === 'submissions') {
      return <SubmissionsManager submissions={submissions} onSaved={refresh} />;
    }

    if (tab === 'settings') {
      return settings === null ? null : <SettingsManager settings={settings} onSaved={refresh} />;
    }

    return <AdminManager admins={admins} onSaved={refresh} />;
  };

  return (
    <DashboardShell title={titles[tab][0]} subtitle={titles[tab][1]} navItems={navItems}>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-muted">Signed in as administrator</p>
        <Button variant="outline" size="sm" onClick={() => void refresh()}>
          <RefreshCw className="mr-2 h-4 w-4" /> Refresh
        </Button>
      </div>

      {notice !== '' && (
        <div className="mb-5 flex items-center gap-2 rounded-2xl border border-brand-turquoise/30 bg-brand-pale px-4 py-3 text-sm" role="status">
          <CheckCircle2 size={16} className="text-brand-turquoiseDark" /> {notice}
        </div>
      )}
      {error !== '' && (
        <div className="mb-5 flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
          <AlertCircle size={16} /> {error}
        </div>
      )}

      {renderContent()}
    </DashboardShell>
  );
}

function RequestCard({
  request,
  type,
  onSaved,
}: {
  request: RequestRow;
  type: 'contact' | 'quote';
  onSaved: () => Promise<void>;
}) {
  const [status, setStatus] = useState(request.status);
  const [notes, setNotes] = useState(request.admin_notes ?? '');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await api.patch(`/admin/requests/${type}/${request.id}`, { status, admin_notes: notes });
      await onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="rounded-3xl border border-brand-border bg-white p-6 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-brand-charcoal">{request.name}</h3>
          <p className="text-sm text-muted">{request.email}{request.phone !== '' ? ` · ${request.phone}` : ''}</p>
        </div>
        <span className="badge bg-brand-pale text-brand-turquoiseDark">#{request.id}</span>
      </div>
      <p className="mt-4 text-sm font-semibold text-brand-charcoal">{request.project_type}</p>
      <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-muted">
        {request.description ?? request.message}
      </p>
      {type === 'quote' && (
        <p className="mt-2 text-xs text-muted">Budget: {request.budget} · Timeline: {request.timeline}</p>
      )}
      <div className="mt-5 grid gap-4 border-t border-brand-border pt-5 sm:grid-cols-[180px_1fr_auto] sm:items-end">
        <Select
          label="Status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          options={[
            { value: 'pending', label: 'Pending' },
            { value: 'contacted', label: 'Contacted' },
            { value: 'closed', label: 'Closed' },
          ]}
        />
        <Input
          label="Internal notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          placeholder="Add a note for your team"
        />
        <Button variant="orange" size="sm" onClick={() => void save()} disabled={saving}>
          {saving ? 'Saving…' : 'Save'}
        </Button>
      </div>
    </article>
  );
}

function CourseManager({
  courses,
  onSaved,
}: {
  courses: AdminCourse[];
  onSaved: () => Promise<void>;
}) {
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({
    slug: '',
    title: '',
    description: '',
    level: 'Foundational',
    duration_label: '',
    price_ngn: '',
  });

  const create = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await api.post('/admin/courses', {
      ...form,
      active: true,
      objectives: [],
      skills: [],
      sort_order: courses.length + 1,
    });
    setForm({ slug: '', title: '', description: '', level: 'Foundational', duration_label: '', price_ngn: '' });
    setCreating(false);
    await onSaved();
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <Button variant={creating ? 'outline' : 'orange'} size="sm" onClick={() => setCreating((value) => !value)}>
          {creating ? 'Cancel' : 'Add course'}
        </Button>
      </div>

      {creating && (
        <form onSubmit={create} className="rounded-3xl border border-brand-border bg-white p-6 shadow-soft">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required />
            <Input label="Slug" value={form.slug} onChange={(event) => setForm({ ...form, slug: event.target.value })} required />
            <Input label="Level" value={form.level} onChange={(event) => setForm({ ...form, level: event.target.value })} />
            <Input label="Duration" value={form.duration_label} onChange={(event) => setForm({ ...form, duration_label: event.target.value })} />
            <Input label="Price (NGN)" type="number" min="0" step="0.01" value={form.price_ngn} onChange={(event) => setForm({ ...form, price_ngn: event.target.value })} />
          </div>
          <div className="mt-4">
            <Textarea label="Description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} required rows={4} />
          </div>
          <Button type="submit" variant="orange" size="sm" className="mt-5">Create course</Button>
        </form>
      )}

      {courses.map((course) => (
        <CourseRow key={course.id} course={course} onSaved={onSaved} />
      ))}
      {courses.length === 0 && !creating && <p className="text-muted">No courses found.</p>}
    </div>
  );
}

function CourseRow({ course, onSaved }: { course: AdminCourse; onSaved: () => Promise<void> }) {
  const [price, setPrice] = useState(course.price_ngn === null ? '' : String(course.price_ngn));
  const [active, setActive] = useState(course.active === 1);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await api.patch(`/admin/courses/${course.id}`, {
        slug: course.slug,
        title: course.title,
        description: course.description,
        level: course.level,
        duration_label: course.duration_label,
        objectives: asList(course.objectives),
        skills: asList(course.skills),
        price_ngn: price,
        active,
        sort_order: course.sort_order,
      });
      await onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="rounded-3xl border border-brand-border bg-white p-6 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-brand-charcoal">{course.title}</h3>
          <p className="text-sm text-muted">/{course.slug} · {course.level} · {course.duration_label}</p>
        </div>
        <span className={`badge ${course.active === 1 ? 'bg-brand-pale text-brand-turquoiseDark' : 'bg-brand-light text-muted'}`}>
          {course.active === 1 ? 'Visible' : 'Hidden'}
        </span>
      </div>
      <p className="mt-3 line-clamp-2 text-sm text-muted">{course.description}</p>
      <div className="mt-5 flex flex-wrap items-end gap-4 border-t border-brand-border pt-5">
        <label className="w-40">
          <span className="label">Fee (NGN)</span>
          <input className="input" type="number" min="0" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} />
        </label>
        <label className="flex items-center gap-2 pb-3 text-sm font-semibold text-brand-charcoal">
          <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />
          Visible on site
        </label>
        <Button variant="primary" size="sm" onClick={() => void save()} disabled={saving}>
          {saving ? 'Saving…' : 'Save course'}
        </Button>
      </div>
    </article>
  );
}

function EnrollmentCard({ enrollment, onSaved }: { enrollment: EnrollmentRow; onSaved: () => Promise<void> }) {
  const [status, setStatus] = useState(enrollment.status);
  const [saving, setSaving] = useState(false);

  return (
    <article className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-brand-border bg-white p-5 shadow-soft">
      <div>
        <h3 className="font-bold text-brand-charcoal">{enrollment.student_name} · {enrollment.course_title}</h3>
        <p className="text-sm text-muted">{enrollment.email} · Paid {money(enrollment.amount_paid)} of {enrollment.price_ngn === null ? 'unset fee' : money(enrollment.price_ngn)}</p>
      </div>
      <div className="flex items-center gap-3">
        <Select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          options={[
            { value: 'pending_payment', label: 'Pending payment' },
            { value: 'paid', label: 'Paid' },
            { value: 'completed', label: 'Completed' },
            { value: 'cancelled', label: 'Cancelled' },
          ]}
        />
        <Button
          size="sm"
          onClick={async () => {
            setSaving(true);
            try {
              await api.patch(`/admin/enrollments/${enrollment.id}`, { status });
              await onSaved();
            } finally {
              setSaving(false);
            }
          }}
          disabled={saving}
        >
          Save
        </Button>
      </div>
    </article>
  );
}

function PaymentCard({ payment, onSaved }: { payment: PaymentRow; onSaved: () => Promise<void> }) {
  const [status, setStatus] = useState(payment.status);
  const [saving, setSaving] = useState(false);

  return (
    <article className="rounded-3xl border border-brand-border bg-white p-5 shadow-soft">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="font-bold text-brand-charcoal">{payment.student_name} · {payment.course_title}</h3>
          <p className="text-sm text-muted">{payment.tx_ref} · {money(payment.amount_ngn)} {payment.currency}</p>
        </div>
        <span className="badge bg-brand-pale text-brand-turquoiseDark">{payment.status}</span>
      </div>
      <div className="mt-4 flex flex-wrap items-end gap-3 border-t border-brand-border pt-4">
        <Select
          label="Payment status"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          options={[
            { value: 'pending', label: 'Pending' },
            { value: 'successful', label: 'Successful' },
            { value: 'failed', label: 'Failed' },
            { value: 'refunded', label: 'Refunded' },
          ]}
        />
        <Button
          variant="orange"
          size="sm"
          onClick={async () => {
            setSaving(true);
            try {
              await api.patch(`/admin/payments/${payment.id}`, { status, amount_ngn: payment.amount_ngn });
              await onSaved();
            } finally {
              setSaving(false);
            }
          }}
          disabled={saving}
        >
          {saving ? 'Saving…' : 'Update payment'}
        </Button>
      </div>
    </article>
  );
}

function AdminManager({ admins, onSaved }: { admins: AdminRow[]; onSaved: () => Promise<void> }) {
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [saving, setSaving] = useState(false);

  const create = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    try {
      await api.post('/admin/admins', form);
      setForm({ name: '', email: '', password: '' });
      await onSaved();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={create} className="rounded-3xl border border-brand-border bg-white p-6 shadow-soft">
        <h2 className="text-lg font-bold text-brand-charcoal">Add administrator</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Input label="Name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required />
          <Input label="Email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
          <Input label="Password" type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} required />
        </div>
        <Button type="submit" variant="orange" size="sm" className="mt-5" disabled={saving}>
          {saving ? 'Creating…' : 'Create administrator'}
        </Button>
      </form>

      <div className="overflow-x-auto rounded-3xl border border-brand-border bg-white shadow-soft">
        <table className="w-full min-w-[600px] text-left text-sm">
          <thead className="bg-brand-light text-xs uppercase tracking-widest text-muted">
            <tr><th className="p-4">Name</th><th className="p-4">Email</th><th className="p-4">Role</th><th className="p-4">Created</th></tr>
          </thead>
          <tbody>
            {admins.map((admin) => (
              <tr key={admin.id} className="border-t border-brand-border">
                <td className="p-4 font-semibold">{admin.name}</td>
                <td className="p-4">{admin.email}</td>
                <td className="p-4">{admin.role}</td>
                <td className="p-4 text-muted">{admin.created_at.slice(0, 10)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function SettingsManager({
  settings,
  onSaved,
}: {
  settings: SettingsSnapshot;
  onSaved: () => Promise<void>;
}) {
  const [form, setForm] = useState({
    flw_secret_key: '',
    flw_secret_hash: '',
    flw_currency: settings.payment.currency,
    flw_redirect_url: settings.payment.redirect_url,
    smtp_host: settings.smtp.host,
    smtp_port: settings.smtp.port,
    smtp_username: settings.smtp.username,
    smtp_password: '',
    smtp_encryption: settings.smtp.encryption,
    smtp_auth: settings.smtp.auth,
    smtp_helo: settings.smtp.helo,
    smtp_timeout: settings.smtp.timeout,
    mail_from_email: settings.smtp.from_email,
    mail_from_name: settings.smtp.from_name,
    contact_notification_email: settings.smtp.notification_email,
  });
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ message: string; ok: boolean } | null>(null);

  const update =
    (field: keyof typeof form) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setForm((current) => ({ ...current, [field]: event.target.value }));
    };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setStatus(null);
    try {
      const response = await api.patch<{ message: string; settings: SettingsSnapshot }>(
        '/admin/settings',
        form
      );
      setForm((current) => ({
        ...current,
        flw_secret_key: '',
        flw_secret_hash: '',
        smtp_password: '',
      }));
      setStatus({ message: response.message, ok: true });
      await onSaved();
    } catch (requestError) {
      setStatus({ message: messageFrom(requestError, 'Unable to save settings.'), ok: false });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-6">
      <section className="rounded-3xl border border-brand-border bg-white p-6 shadow-soft">
        <h2 className="text-lg font-bold text-brand-charcoal">Payment gateway</h2>
        <p className="mt-1 text-sm text-muted">
          Add your Flutterwave credentials to enable checkout. Set a course fee above zero in Courses to
          make that course purchasable. Secrets are never shown again once saved; leave a secret blank to
          keep the current value.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Input
            label="Flutterwave secret key"
            type="password"
            autoComplete="off"
            value={form.flw_secret_key}
            onChange={update('flw_secret_key')}
            placeholder={settings.payment.secret_key_set ? 'Configured — leave blank to keep' : 'FLWSECK-...'}
          />
          <Input
            label="Webhook secret hash"
            type="password"
            autoComplete="off"
            value={form.flw_secret_hash}
            onChange={update('flw_secret_hash')}
            placeholder={settings.payment.secret_hash_set ? 'Configured — leave blank to keep' : 'Webhook verify hash'}
          />
          <Input
            label="Currency"
            value={form.flw_currency}
            onChange={update('flw_currency')}
            placeholder="NGN"
          />
          <Input
            label="Payment redirect URL"
            value={form.flw_redirect_url}
            onChange={update('flw_redirect_url')}
            placeholder="https://your-domain/student/enrollments"
          />
        </div>
      </section>

      <section className="rounded-3xl border border-brand-border bg-white p-6 shadow-soft">
        <h2 className="text-lg font-bold text-brand-charcoal">Email / SMTP</h2>
        <p className="mt-1 text-sm text-muted">
          Used for student verification emails and contact/quote notifications. Leave the password blank to
          keep the saved value.
        </p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Input label="SMTP host" value={form.smtp_host} onChange={update('smtp_host')} placeholder="smtp.example.com" />
          <Input label="SMTP port" type="number" min="1" max="65535" value={form.smtp_port} onChange={update('smtp_port')} />
          <Input label="SMTP username" autoComplete="off" value={form.smtp_username} onChange={update('smtp_username')} />
          <Input
            label="SMTP password"
            type="password"
            autoComplete="off"
            value={form.smtp_password}
            onChange={update('smtp_password')}
            placeholder={settings.smtp.password_set ? 'Configured — leave blank to keep' : 'SMTP password'}
          />
          <Select
            label="Encryption"
            value={form.smtp_encryption}
            onChange={update('smtp_encryption')}
            options={[
              { value: 'tls', label: 'TLS (starttls)' },
              { value: 'ssl', label: 'SSL' },
              { value: 'none', label: 'None' },
            ]}
          />
          <Select
            label="Authentication"
            value={form.smtp_auth}
            onChange={update('smtp_auth')}
            options={[
              { value: 'auto', label: 'Auto detect' },
              { value: 'login', label: 'LOGIN' },
              { value: 'plain', label: 'PLAIN' },
              { value: 'none', label: 'None' },
            ]}
          />
          <Input label="SMTP HELO host" value={form.smtp_helo} onChange={update('smtp_helo')} placeholder="Optional" />
          <Input label="SMTP timeout (seconds)" type="number" min="1" value={form.smtp_timeout} onChange={update('smtp_timeout')} />
          <Input label="From email" type="email" value={form.mail_from_email} onChange={update('mail_from_email')} placeholder="academy@your-domain.com" />
          <Input label="From name" value={form.mail_from_name} onChange={update('mail_from_name')} />
          <Input
            label="Notification email"
            type="email"
            value={form.contact_notification_email}
            onChange={update('contact_notification_email')}
            placeholder="Where contact and quote alerts are sent"
          />
        </div>
      </section>

      {status !== null && (
        <p
          className={`text-sm font-medium ${status.ok ? 'text-brand-turquoiseDark' : 'text-red-600'}`}
          role="status"
        >
          {status.message}
        </p>
      )}

      <div className="flex justify-end">
        <Button type="submit" variant="orange" disabled={saving}>
          {saving ? 'Saving…' : 'Save settings'}
        </Button>
      </div>
    </form>
  );
}

function NotesManager({ data, onSaved }: { data: NotesResponse; onSaved: () => Promise<void> }) {
  const [form, setForm] = useState({
    title: '',
    course_id: '',
    student_id: '',
    file_name: '',
    file_base64: '',
  });
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ message: string; ok: boolean } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    if (file === null) {
      setForm((current) => ({ ...current, file_name: '', file_base64: '' }));
      return;
    }
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setStatus({ message: 'Choose a PDF file to upload.', ok: false });
      event.target.value = '';
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setStatus({ message: 'The PDF must be 10 MB or smaller.', ok: false });
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      setForm((current) => ({ ...current, file_name: file.name, file_base64: result }));
      setStatus(null);
    };
    reader.onerror = () => setStatus({ message: 'That file could not be read. Try another PDF.', ok: false });
    reader.readAsDataURL(file);
  };

  const upload = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setStatus(null);
    try {
      const response = await api.post<{ message: string }>('/admin/notes', form);
      setForm({ title: '', course_id: '', student_id: '', file_name: '', file_base64: '' });
      if (fileInputRef.current !== null) {
        fileInputRef.current.value = '';
      }
      setStatus({ message: response.message, ok: true });
      await onSaved();
    } catch (requestError) {
      setStatus({ message: messageFrom(requestError, 'Unable to upload note.'), ok: false });
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: number) => {
    if (!window.confirm('Delete this PDF note?')) return;
    try {
      await api.delete(`/admin/notes/${id}`);
      await onSaved();
    } catch (requestError) {
      setStatus({ message: messageFrom(requestError, 'Unable to delete note.'), ok: false });
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={upload} className="rounded-3xl border border-brand-border bg-white p-6 shadow-soft">
        <h2 className="text-lg font-bold text-brand-charcoal">Upload PDF note</h2>
        <p className="mt-1 text-sm text-muted">
          Choose a course to share with every enrolled student, or target one specific student. If both are
          selected, only that student sees the note.
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          <Input
            label="Note title"
            value={form.title}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
            placeholder="e.g. Week 2 CSS layout"
            required
          />
          <Select
            label="Course"
            value={form.course_id}
            onChange={(event) => setForm({ ...form, course_id: event.target.value })}
            options={[
              { value: '', label: 'No course (student only)' },
              ...data.courses.map((course) => ({ value: String(course.id), label: course.title })),
            ]}
          />
          <Select
            label="Student (optional)"
            value={form.student_id}
            onChange={(event) => setForm({ ...form, student_id: event.target.value })}
            options={[
              { value: '', label: 'All students in course' },
              ...data.students.map((student) => ({ value: String(student.id), label: `${student.name} (${student.email})` })),
            ]}
          />
        </div>

        <label className="mt-4 block">
          <span className="label">PDF file</span>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf,.pdf"
            onChange={handleFileChange}
            required
            className="mt-1 block w-full rounded-2xl border border-brand-border bg-white px-4 py-3 text-sm text-muted file:mr-3 file:rounded-full file:border-0 file:bg-brand-pale file:px-4 file:py-2 file:text-xs file:font-bold file:text-brand-turquoiseDark"
          />
          <span className="mt-1 block text-xs text-muted">PDF up to 10 MB.</span>
        </label>

        {form.file_name !== '' && (
          <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-brand-pale px-3 py-1 text-xs font-semibold text-brand-turquoiseDark">
            <FileText size={14} /> {form.file_name}
          </p>
        )}

        {status !== null && (
          <p className={`mt-4 text-sm font-medium ${status.ok ? 'text-brand-turquoiseDark' : 'text-red-600'}`} role="status">
            {status.message}
          </p>
        )}

        <div className="mt-5">
          <Button type="submit" variant="orange" size="sm" disabled={saving}>
            <Upload className="mr-2 h-4 w-4" />
            {saving ? 'Uploading…' : 'Upload note'}
          </Button>
        </div>
      </form>

      <section>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-brand-charcoal">Uploaded notes</h2>
            <p className="mt-1 text-sm text-muted">{data.notes.length} note{data.notes.length === 1 ? '' : 's'} available to students.</p>
          </div>
        </div>

        {data.notes.length === 0 ? (
          <p className="rounded-3xl border border-dashed border-brand-border bg-white p-8 text-center text-sm text-muted">
            No PDF notes uploaded yet.
          </p>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {data.notes.map((note) => (
              <article key={note.id} className="rounded-3xl border border-brand-border bg-white p-5 shadow-soft">
                <div className="flex items-start gap-3">
                  <span className="rounded-2xl bg-brand-pale p-3 text-brand-turquoiseDark">
                    <FileText size={20} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold leading-snug text-brand-charcoal">{note.title}</h3>
                    <p className="mt-1 text-xs text-muted">
                      {note.student_name !== null ? `For ${note.student_name}` : note.course_title ?? 'General note'}
                      {note.student_name !== null && note.course_title !== null ? ` · ${note.course_title}` : ''}
                      {' · '}{fileSize(note.file_size) || 'PDF'} · {shortDate(note.created_at)}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <a
                    href={apiUrl(note.download_path)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 rounded-full bg-brand-pale px-4 py-2 text-xs font-bold text-brand-turquoiseDark hover:bg-brand-turquoise/15"
                  >
                    <Download size={14} /> View PDF
                  </a>
                  <Button variant="ghost" size="sm" onClick={() => void remove(note.id)}>
                    <Trash2 className="mr-2 h-4 w-4" /> Delete
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function SubmissionsManager({
  submissions,
  onSaved,
}: {
  submissions: AdminSubmission[];
  onSaved: () => Promise<void>;
}) {
  if (submissions.length === 0) {
    return (
      <p className="rounded-3xl border border-dashed border-brand-border bg-white p-8 text-center text-sm text-muted">
        No student submissions yet.
      </p>
    );
  }

  return (
    <div className="space-y-4">
      {submissions.map((submission) => (
        <SubmissionReviewCard key={submission.id} submission={submission} onSaved={onSaved} />
      ))}
    </div>
  );
}

function SubmissionReviewCard({
  submission,
  onSaved,
}: {
  submission: AdminSubmission;
  onSaved: () => Promise<void>;
}) {
  const [remark, setRemark] = useState(submission.admin_remark ?? '');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ message: string; ok: boolean } | null>(null);

  const save = async () => {
    setSaving(true);
    setStatus(null);
    try {
      await api.patch(`/admin/submissions/${submission.id}`, {
        admin_remark: remark,
        status: 'reviewed',
      });
      setStatus({ message: 'Feedback saved and the student can now see it.', ok: true });
      await onSaved();
    } catch (requestError) {
      setStatus({ message: messageFrom(requestError, 'Unable to save feedback.'), ok: false });
    } finally {
      setSaving(false);
    }
  };

  return (
    <article className="rounded-3xl border border-brand-border bg-white p-5 shadow-soft sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-bold text-brand-charcoal">{submission.title}</h3>
          <p className="mt-1 text-sm text-muted">
            {submission.student_name} · {submission.student_email}
          </p>
          <p className="mt-0.5 text-xs text-muted">
            {submission.course_title ?? 'General note'} · {shortDate(submission.created_at)}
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
        <p className="mt-4 whitespace-pre-wrap rounded-2xl bg-brand-light p-4 text-sm leading-7 text-brand-charcoal">
          {submission.message}
        </p>
      )}

      {submission.has_file && submission.download_path !== null && (
        <a
          href={apiUrl(submission.download_path)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-2 text-sm font-bold text-brand-turquoiseDark hover:text-brand-orange"
        >
          <Download size={15} /> {submission.filename ?? 'Open attachment'}
          {submission.file_size > 0 ? ` (${fileSize(submission.file_size)})` : ''}
        </a>
      )}

      <div className="mt-4 border-t border-brand-border pt-4">
        <Textarea
          label="Tutor remark"
          value={remark}
          onChange={(event) => setRemark(event.target.value)}
          placeholder="Give the student feedback on this submission."
          rows={3}
        />
        {status !== null && (
          <p className={`mt-2 text-sm font-medium ${status.ok ? 'text-brand-turquoiseDark' : 'text-red-600'}`} role="status">
            {status.message}
          </p>
        )}
        <div className="mt-3 flex justify-end">
          <Button variant="orange" size="sm" onClick={() => void save()} disabled={saving}>
            {saving ? 'Saving…' : 'Save feedback'}
          </Button>
        </div>
      </div>
    </article>
  );
}
