import { useState } from 'react';
import { failureOf } from '@fit-nation/shared';
import { useAuth } from '../hooks/useAuth';

/**
 * Under the email in the profile while it isn't confirmed (back-end ADR-0016).
 * Nothing waits for it. It goes away by itself: the user is asked for again
 * when this tab comes back into view.
 */
export function ConfirmEmailLine() {
  const { user, resendVerification, refetchUser } = useAuth();
  const [state, setState] = useState<'open' | 'sending' | 'sent' | 'failed'>('open');

  if (!user || user.email_verified_at !== null) return null;

  async function sendAgain() {
    setState('sending');
    try {
      await resendVerification();
      setState('sent');
    } catch (error) {
      // Refused only when it is confirmed already, which this tab then doesn't know yet.
      if (failureOf(error).kind === 'validation') await refetchUser();
      else setState('failed');
    }
  }

  return (
    <p className="text-xs text-red-400 mt-2" role="status">
      {state === 'sent' ? (
        <>Sent to {user.email}. It can take a minute. Look in your spam folder too.</>
      ) : (
        <>
          {state === 'failed' ? "That didn't work." : `Confirm your email: tap the link we sent to ${user.email}.`}{' '}
          <button type="button" onClick={sendAgain} disabled={state === 'sending'} className="underline font-semibold disabled:opacity-60">
            {state === 'sending' ? 'Sending...' : state === 'failed' ? 'Try again' : 'Send it again'}
          </button>
        </>
      )}
    </p>
  );
}
