import { useDocumentMeta } from '../hooks/useDocumentMeta';

export function TermsPage() {
  useDocumentMeta({
    title: 'Terms of service',
    description: 'Terms governing use of the CREATIVEWEB TECHNOLOGIES LIMITED website and academy.',
  });

  return (
    <section className="section">
      <div className="container max-w-4xl">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-brand-turquoiseDark">Legal</p>
        <h1 className="section-heading mt-3">Terms of service</h1>
        <div className="mt-8 space-y-6 leading-7 text-muted">
          <p>
            This website provides information about CREATIVEWEB TECHNOLOGIES LIMITED services and academy programmes. Submitting a form does not create a contract; project scope, fees and delivery terms are agreed separately.
          </p>
          <p>
            Academy accounts are for the registered learner. Course access, fees, duration and payment status are shown in the student dashboard and are subject to confirmation by the academy.
          </p>
          <p>
            You may not misuse this website, attempt to access restricted areas without authorisation or submit false registration information.
          </p>
          <p>
            Content and materials on this website belong to CREATIVEWEB TECHNOLOGIES LIMITED or its licensors and may not be copied or redistributed without permission.
          </p>
        </div>
      </div>
    </section>
  );
}
