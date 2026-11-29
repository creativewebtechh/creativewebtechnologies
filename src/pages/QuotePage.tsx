import { useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, Check, CheckCircle2 } from 'lucide-react';
import clsx from 'clsx';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Textarea } from '../components/ui/Textarea';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { api, ApiError, type ApiFieldErrors } from '../lib/api';
import { validateQuote, validateQuoteStep } from '../lib/validation';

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

const steps = [
  'What are you building?',
  'Tell us about the project',
  'Budget and timeline',
  'Your contact information',
  'Review and submit',
];

const initialValues = {
  project_type: '',
  description: '',
  budget: '',
  timeline: '',
  name: '',
  email: '',
  phone: '',
  company: '',
};

export function QuotePage() {
  useDocumentMeta({
    title: 'Get a quote',
    description: 'Request a project quote from CREATIVEWEB TECHNOLOGIES LIMITED for software, web, cloud or DevOps work.',
  });

  const [currentStep, setCurrentStep] = useState(1);
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<ApiFieldErrors>({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [reference, setReference] = useState('');

  const setField = (field: keyof typeof initialValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: '' }));
  };

  const handleNext = () => {
    const stepErrors = validateQuoteStep(currentStep, values);
    setErrors(stepErrors);
    if (Object.keys(stepErrors).length > 0) {
      setFormError('Please complete the highlighted fields before continuing.');
      return;
    }
    setFormError('');
    setCurrentStep((step) => Math.min(step + 1, steps.length));
  };

  const handleBack = () => {
    setErrors({});
    setFormError('');
    setCurrentStep((step) => Math.max(step - 1, 1));
  };

  const handleSubmit = async () => {
    const allErrors = validateQuote(values);
    setErrors(allErrors);
    if (Object.keys(allErrors).length > 0) {
      setFormError('Please correct the highlighted fields.');
      const firstStep = Object.keys(allErrors)[0];
      if (firstStep === 'project_type') {
        setCurrentStep(1);
      } else if (firstStep === 'description') {
        setCurrentStep(2);
      } else if (firstStep === 'budget' || firstStep === 'timeline') {
        setCurrentStep(3);
      } else if (['name', 'email', 'phone'].includes(firstStep)) {
        setCurrentStep(4);
      }
      return;
    }

    setIsSubmitting(true);
    setFormError('');
    try {
      const response = await api.post<{ message: string; reference: string }>('/quotes', values);
      setReference(response.reference);
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.errors ?? {});
        setFormError(error.message);
      } else {
        setFormError('We could not submit your quote request. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-brand-charcoal">What are you building?</h2>
            <Select
              label="Project type"
              options={projectTypes}
              value={values.project_type}
              error={errors.project_type}
              onChange={(event) => setField('project_type', event.target.value)}
            />
          </div>
        );
      case 2:
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-brand-charcoal">Tell us about the project</h2>
            <Textarea
              label="Project description"
              value={values.description}
              error={errors.description}
              onChange={(event) => setField('description', event.target.value)}
              placeholder="Describe the product, the problem it solves and the outcome you need."
              rows={7}
            />
          </div>
        );
      case 3:
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-brand-charcoal">Budget and timeline</h2>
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
        );
      case 4:
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-brand-charcoal">Your contact information</h2>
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
                label="Company"
                value={values.company}
                error={errors.company}
                onChange={(event) => setField('company', event.target.value)}
                placeholder="Company name (optional)"
                autoComplete="organization"
              />
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              <Input
                label="Email address"
                type="email"
                value={values.email}
                error={errors.email}
                onChange={(event) => setField('email', event.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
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
          </div>
        );
      default:
        return (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold text-brand-charcoal">Review and submit</h2>
            <dl className="grid gap-4 rounded-2xl border border-brand-border bg-brand-light p-6 sm:grid-cols-2">
              {[
                ['Project type', projectTypes.find((item) => item.value === values.project_type)?.label ?? ''],
                ['Budget', budgetOptions.find((item) => item.value === values.budget)?.label ?? ''],
                ['Timeline', timelineOptions.find((item) => item.value === values.timeline)?.label ?? ''],
                ['Contact', `${values.name} · ${values.email}`],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="text-xs font-bold uppercase tracking-widest text-muted">{label}</dt>
                  <dd className="mt-1 font-semibold text-brand-charcoal">{value}</dd>
                </div>
              ))}
              <div className="sm:col-span-2">
                <dt className="text-xs font-bold uppercase tracking-widest text-muted">Description</dt>
                <dd className="mt-1 whitespace-pre-wrap text-sm text-brand-charcoal">{values.description}</dd>
              </div>
            </dl>
          </div>
        );
    }
  };

  if (reference !== '') {
    return (
      <>
        <section className="bg-gradient pt-32 pb-16 text-white">
          <div className="container">
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-brand-turquoise">Quote request</p>
            <h1 className="mt-3 text-4xl font-bold md:text-5xl">Get a quote</h1>
          </div>
        </section>
        <section className="section">
          <div className="container max-w-xl text-center">
            <CheckCircle2 className="mx-auto text-brand-turquoiseDark" size={48} />
            <h2 className="mt-4 text-2xl font-bold text-brand-charcoal">Request received</h2>
            <p className="mt-2 text-muted">
              Your reference is <strong className="text-brand-charcoal">{reference}</strong>. We will review the brief and respond within 24-48 hours.
            </p>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <section className="bg-gradient pt-32 pb-16 text-white">
        <div className="container">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-brand-turquoise">Project enquiry</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-bold md:text-5xl">Get a clear, practical quote.</h1>
          <p className="mt-5 max-w-2xl text-lg text-white/70">
            Share the essentials in five short steps. We will review scope, timing and budget before responding.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container max-w-3xl">
          <ol className="mb-10 flex items-center justify-between gap-1" aria-label="Quote form progress">
            {steps.map((step, index) => (
              <li key={step} className="flex flex-1 items-center">
                <span
                  className={clsx(
                    'flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors',
                    currentStep > index + 1
                      ? 'bg-brand-turquoise text-white'
                      : currentStep === index + 1
                        ? 'bg-brand-orange text-white'
                        : 'bg-brand-border text-muted'
                  )}
                >
                  {currentStep > index + 1 ? <Check size={16} /> : index + 1}
                </span>
                {index < steps.length - 1 && (
                  <span
                    className={clsx(
                      'mx-1 h-1 flex-1 rounded-full',
                      currentStep > index + 1 ? 'bg-brand-turquoise' : 'bg-brand-border'
                    )}
                  />
                )}
              </li>
            ))}
          </ol>

          <div className="rounded-panel border border-brand-border bg-white p-6 shadow-soft md:p-9">
            {renderStep()}

            <p className="mt-5 text-sm text-muted">
              Step {currentStep} of {steps.length}: {steps[currentStep - 1]}
            </p>

            {formError !== '' && (
              <p className="mt-4 flex items-center gap-2 text-sm font-medium text-red-600" role="alert">
                <AlertCircle size={16} />
                {formError}
              </p>
            )}

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
              {currentStep > 1 ? (
                <Button variant="ghost" onClick={handleBack}>
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Previous
                </Button>
              ) : (
                <span />
              )}

              {currentStep < steps.length ? (
                <Button variant="orange" onClick={handleNext}>
                  Next
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              ) : (
                <Button variant="orange" onClick={handleSubmit} disabled={isSubmitting}>
                  {isSubmitting ? 'Submitting…' : 'Submit quote request'}
                </Button>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
