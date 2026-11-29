import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { siteConfig } from '../data/site';

export function PrivacyPage() {
  useDocumentMeta({
    title: 'Privacy policy',
    description: 'How CREATIVEWEB TECHNOLOGIES LIMITED handles information submitted through this website and academy.',
  });

  return (
    <section className="section">
      <div className="container max-w-4xl">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-brand-turquoiseDark">Legal</p>
        <h1 className="section-heading mt-3">Privacy policy</h1>
        <div className="mt-8 space-y-6 leading-7 text-muted">
          <p>
            CREATIVEWEB TECHNOLOGIES LIMITED collects information you provide through contact forms, quote requests and academy registration so that we can respond to enquiries, deliver training and manage enrolments.
          </p>
          <p>
            We use submitted details only for the purpose they were provided: responding to requests, administering your account, processing payments and improving our services. We do not sell personal information.
          </p>
          <p>
            Payment details are handled by our payment provider. Our systems store enrolment and payment status, not full card details.
          </p>
          <p>
            To request access, correction or deletion of information you submitted, contact{' '}
            <a className="font-semibold text-brand-turquoiseDark" href={`mailto:${siteConfig.email}`}>{siteConfig.email}</a>.
          </p>
        </div>
      </div>
    </section>
  );
}
