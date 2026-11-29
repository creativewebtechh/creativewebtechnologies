import { useState, type FormEvent } from 'react';
import { AlertCircle, CheckCircle2, Mail, MessageCircle, Phone } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Textarea } from '../components/ui/Textarea';
import { siteConfig } from '../data/site';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { api, ApiError, type ApiFieldErrors } from '../lib/api';
import { validateContact } from '../lib/validation';

const projectTypes = [
  { value: '', label: 'Select project type' },
  { value: 'mobile-app', label: 'Mobile app' },
  { value: 'website', label: 'Website' },
  { value: 'web-application', label: 'Web application' },
  { value: 'ecommerce', label: 'E-commerce' },
  { value: 'ui-ux', label: 'UI/UX design' },
  { value: 'api-development', label: 'API development' },
  { value: 'custom-software', label: 'Custom software' },
  { value: 'other', label: 'Other' },
];

const budgetOptions = [
  { value: '', label: 'Select budget range' },
  { value: '150000-300000', label: '₦150,000 - ₦300,000' },
  { value: '300000-700000', label: '₦300,000 - ₦700,000' },
  { value: '700000-1500000', label: '₦700,000 - ₦1,500,000' },
  { value: '1500000-3000000', label: '₦1,500,000 - ₦3,000,000' },
  { value: '3000000+', label: '₦3,000,000+' },
];

const timelineOptions = [
  { value: '', label: 'Select timeline' },
  { value: '1-2-months', label: '1-2 months' },
  { value: '3-4-months', label: '3-4 months' },
  { value: '5-6-months', label: '5-6 months' },
  { value: '6-plus-months', label: '6+ months' },
];

const initialValues = {
  name: '',
  email: '',
  phone: '',
  project_type: '',
  budget: '',
  timeline: '',
  message: '',
};

export function ContactPage() {
  useDocumentMeta({
    title: 'Contact',
    description: 'Contact CREATIVEWEB TECHNOLOGIES LIMITED to discuss a website, software product, cloud project or training programme.',
  });

  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<ApiFieldErrors>({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reference, setReference] = useState('');

  const setField = (field: keyof typeof initialValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: '' }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationErrors = validateContact(values);
    setErrors(validationErrors);
    if (Object.keys(validationErrors).length > 0) {
      setFormError('Please correct the highlighted fields.');
      return;
    }

    setIsSubmitting(true);
    setFormError('');
    try {
      const response = await api.post<{ message: string; reference: string }>('/contact', values);
      setReference(response.reference);
      setValues(initialValues);
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.errors ?? {});
        setFormError(error.message);
      } else {
        setFormError('We could not send your message. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <section className="bg-gradient pt-32 pb-16 text-white">
        <div className="container">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-brand-turquoise">Contact us</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-bold md:text-5xl">
            Tell us what you want to build.
          </h1>
          <p className="mt-5 max-w-2xl text-lg text-white/70">
            Send a project brief and our team will review it, ask the right questions and respond with a practical next step.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container grid gap-10 lg:grid-cols-[0.85fr_1.15fr]">
          <div>
            <h2 className="text-2xl font-bold text-brand-charcoal">Get in touch</h2>
            <p className="mt-3 max-w-md text-muted">
              Prefer a conversation? Reach us directly using the channels below.
            </p>

            <div className="mt-8 space-y-4">
              <a href={`mailto:${siteConfig.email}`} className="card flex items-center gap-4 hover:border-brand-turquoise">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-pale text-brand-turquoiseDark">
                  <Mail size={20} />
                </span>
                <span>
                  <span className="block text-xs uppercase tracking-widest text-muted">Email</span>
                  <span className="font-semibold text-brand-charcoal">{siteConfig.email}</span>
                </span>
              </a>
              <a href={`tel:${siteConfig.phone}`} className="card flex items-center gap-4 hover:border-brand-turquoise">
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-pale text-brand-turquoiseDark">
                  <Phone size={20} />
                </span>
                <span>
                  <span className="block text-xs uppercase tracking-widest text-muted">Phone</span>
                  <span className="font-semibold text-brand-charcoal">{siteConfig.phone}</span>
                </span>
              </a>
              <a
                href={`https://wa.me/${siteConfig.whatsapp}`}
                target="_blank"
                rel="noopener noreferrer"
                className="card flex items-center gap-4 hover:border-brand-turquoise"
              >
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-pale text-brand-turquoiseDark">
                  <MessageCircle size={20} />
                </span>
                <span>
                  <span className="block text-xs uppercase tracking-widest text-muted">WhatsApp</span>
                  <span className="font-semibold text-brand-charcoal">Start a conversation</span>
                </span>
              </a>
            </div>
          </div>

          <div className="rounded-panel border border-brand-border bg-white p-6 shadow-soft md:p-9">
            {reference !== '' ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="mx-auto text-brand-turquoiseDark" size={48} />
                <h3 className="mt-4 text-2xl font-bold text-brand-charcoal">Message received</h3>
                <p className="mt-2 text-muted">
                  Your reference is <strong className="text-brand-charcoal">{reference}</strong>. We will respond shortly.
                </p>
                <Button className="mt-6" variant="outline" onClick={() => setReference('')}>
                  Send another message
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                <div className="grid gap-6 md:grid-cols-2">
                  <Input
                    label="Your name"
                    value={values.name}
                    error={errors.name}
                    onChange={(event) => setField('name', event.target.value)}
                    placeholder="Your name"
                    autoComplete="name"
                  />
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

                <div className="grid gap-6 md:grid-cols-2">
                  <Input
                    label="Phone number"
                    type="tel"
                    value={values.phone}
                    error={errors.phone}
                    onChange={(event) => setField('phone', event.target.value)}
                    placeholder="+234 800 000 0000"
                    autoComplete="tel"
                  />
                  <Select
                    label="Project type"
                    options={projectTypes}
                    value={values.project_type}
                    error={errors.project_type}
                    onChange={(event) => setField('project_type', event.target.value)}
                  />
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                  <Select
                    label="Budget range"
                    options={budgetOptions}
                    value={values.budget}
                    error={errors.budget}
                    onChange={(event) => setField('budget', event.target.value)}
                  />
                  <Select
                    label="Timeline"
                    options={timelineOptions}
                    value={values.timeline}
                    error={errors.timeline}
                    onChange={(event) => setField('timeline', event.target.value)}
                  />
                </div>

                <Textarea
                  label="Project description"
                  value={values.message}
                  error={errors.message}
                  onChange={(event) => setField('message', event.target.value)}
                  placeholder="Tell us about the product, audience and outcome you need."
                  rows={6}
                />

                {formError !== '' && (
                  <p className="flex items-center gap-2 text-sm font-medium text-red-600" role="alert">
                    <AlertCircle size={16} />
                    {formError}
                  </p>
                )}

                <Button type="submit" variant="orange" size="lg" disabled={isSubmitting} className="w-full">
                  {isSubmitting ? 'Sending…' : 'Send message'}
                </Button>
              </form>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
