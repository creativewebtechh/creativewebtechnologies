import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Textarea } from '../components/ui/Textarea';
import { DashboardShell } from '../components/layout/DashboardShell';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { api, ApiError } from '../lib/api';

type Tab = 'overview' | 'requests' | 'courses' | 'students' | 'enrollments' | 'payments' | 'admins';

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

const navItems = [
  { to: '/admin', label: 'Overview', end: true },
  { to: '/admin/requests', label: 'Requests' },
  { to: '/admin/courses', label: 'Courses' },
  { to: '/admin/students', label: 'Students' },
  { to: '/admin/enrollments', label: 'Enrolments' },
  { to: '/admin/payments', label: 'Payments' },
  { to: '/admin/admins', label: 'Admins' },
];

const titles: Record<Tab, [string, string]> = {
  overview: ['Operations overview', 'Enquiries, academy growth and verified revenue at a glance.'],
  requests: ['Incoming requests', 'Review contact messages and quote briefs and update their status.'],
  courses: ['Course management', 'Configure course details, visibility and fees.'],
  students: ['Students', 'See registered students, enrolment counts and total payments.'],
  enrollments: ['Enrolments', 'Track every learner pathway and update enrolment status.'],
  payments: ['Payments', 'Review Flutterwave transactions and correct payment status when needed.'],
  admins: ['Administrators', 'Add trusted team members who can access this dashboard.'],
};

function tabFromPath(pathname: string): Tab {
  if (pathname.startsWith('/admin/requests')) return 'requests';
  if (pathname.startsWith('/admin/courses')) return 'courses';
  if (pathname.startsWith('/admin/students')) return 'students';
  if (pathname.startsWith('/admin/enrollments')) return 'enrollments';
  if (pathname.startsWith('/admin/payments')) return 'payments';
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
