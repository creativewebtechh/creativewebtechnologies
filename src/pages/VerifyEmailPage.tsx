import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Mail } from 'lucide-react';
import { ButtonLink } from '../components/ui/ButtonLink';
import { useAuth } from '../context/AuthContext';
import { useDocumentMeta } from '../hooks/useDocumentMeta';
import { api, ApiError, setSessionData, type VerificationResponse } from '../lib/api';

type VerificationStatus = 'idle' | 'verifying' | 'verified' | 'error';

interface LocationState {
  sent?: boolean;
  devToken?: string;
}

export function VerifyEmailPage() {
  useDocumentMeta({
    title: 'Verify your email',
    description: 'Verify your CREATIVEWEB TECHNOLOGIES LIMITED academy email address.',
  });

  const [searchParams] = useSearchParams();
  const location = useLocation();
  const { refresh } = useAuth();
  const token = searchParams.get('token') ?? '';
  const state = (location.state ?? null) as LocationState | null;
  const [status, setStatus] = useState<VerificationStatus>(token === '' ? 'idle' : 'verifying');
  const [message, setMessage] = useState('');
  const started = useRef(false);

  useEffect(() => {
    if (token === '' || started.current) {
      return;
    }
    started.current = true;

    api
      .post<VerificationResponse>('/email/verify', { token })
      .then(async (response) => {
        setSessionData(response);
        await refresh();
        setStatus('verified');
        setMessage(response.message);
      })
      .catch((error: unknown) => {
        setStatus('error');
        setMessage(error instanceof ApiError ? error.message : 'Unable to verify this email right now.');
      });
  }, [refresh, token]);

  const devLink = state?.devToken ? `${window.location.origin}/verify-email?token=${state.devToken}` : '';

  return (
    <section className="section">
      <div className="container max-w-3xl">
        <div className="rounded-panel border border-brand-border bg-white p-8 shadow-soft md:p-10">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-pale text-brand-turquoiseDark">
            {status === 'verified' ? <CheckCircle2 size={28} /> : status === 'error' ? <AlertCircle size={28} /> : <Mail size={28} />}
          </div>

          <h1 className="section-heading mt-6">
            {status === 'verified' ? 'Email verified' : status === 'verifying' ? 'Verifying your email…' : 'Verify your email'}
          </h1>

          <p className="mt-4 text-muted">
            {status === 'verified'
              ? 'Your academy email address is confirmed. You can now manage enrolments and make payments.'
              : status === 'verifying'
                ? 'Please wait while we confirm your verification link.'
                : status === 'error'
                  ? message
                  : state?.sent === false
                    ? 'We could not send the verification email automatically. Open your student dashboard to request a new one.'
                    : 'We sent a verification link to your email address. Open it to confirm your account.'}
          </p>

          {status === 'verified' && (
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink to="/student" variant="primary">Go to dashboard</ButtonLink>
              <Link to="/academy" className="inline-flex items-center font-bold text-brand-turquoiseDark hover:text-brand-orange">
                Browse courses
              </Link>
            </div>
          )}

          {status === 'error' && (
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink to="/student" variant="orange">Resend from dashboard</ButtonLink>
              <Link to="/login" className="inline-flex items-center font-bold text-brand-turquoiseDark hover:text-brand-orange">
                Back to sign in
              </Link>
            </div>
          )}

          {(status === 'idle' || status === 'verifying') && (
            <div className="mt-8 rounded-2xl bg-brand-pale p-5 text-sm text-muted">
              <p className="font-bold text-brand-charcoal">Did not receive the email?</p>
              <p className="mt-2">Check your spam folder, then use the resend option in your student dashboard.</p>
              {devLink !== '' && (
                <p className="mt-3 break-all">
                  Local development link: <a className="font-bold text-brand-turquoiseDark" href={devLink}>{devLink}</a>
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
