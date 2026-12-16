/**
 * Which phone service an account uses for texts and reminder calls: Twilio (the default, and everything
 * saved before Telnyx existed) or Telnyx. Only one is in use at a time; the other's saved details stay
 * where they are, unused, so switching back needs nothing typed again.
 */
import type { PhoneProvider, SiteSettings } from '../../shared/types';
import type { Ctx } from './ctx';
import { getSecrets } from './repo';
import { getTelnyxAccount, telnyxDestinationProblem, telnyxFeaturesOf } from './telnyx';
import { getTwilioAccount, twilioFeatures } from './twilio';

export async function phoneProvider(ctx: Ctx): Promise<PhoneProvider> {
  return (await getSecrets(ctx)).phone?.provider === 'telnyx' ? 'telnyx' : 'twilio';
}

export function providerLabel(provider: PhoneProvider): 'Twilio' | 'Telnyx' {
  return provider === 'telnyx' ? 'Telnyx' : 'Twilio';
}

/** What the phone service in use can do right now. */
export async function phoneFeatures(ctx: Ctx): Promise<{ sms: boolean; calls: boolean }> {
  if ((await phoneProvider(ctx)) === 'telnyx') return telnyxFeaturesOf(await getTelnyxAccount(ctx));
  return twilioFeatures(ctx);
}

/** The number texts and calls come from with the service in use ('' when none is saved). */
export async function phoneFromNumber(ctx: Ctx): Promise<string> {
  if ((await phoneProvider(ctx)) === 'telnyx') return (await getTelnyxAccount(ctx))?.fromNumber ?? '';
  return (await getTwilioAccount(ctx))?.fromNumber ?? '';
}

/**
 * What the booking form may offer a guest, and what a booking may record consent to.
 *   calls         the service can place calls (a callback number is optional: a call without one still goes out)
 *   usCanadaOnly  the line in use is Telnyx, which only calls and texts numbers in the US and Canada
 */
export interface BookingPhoneFeatures {
  sms: boolean;
  calls: boolean;
  usCanadaOnly: boolean;
}

// `_site` is kept so callers that already pass the site stay unchanged; nothing in it affects the answer now.
export async function bookingPhoneFeatures(ctx: Ctx, _site?: SiteSettings): Promise<BookingPhoneFeatures> {
  const [provider, features] = await Promise.all([phoneProvider(ctx), phoneFeatures(ctx)]);
  return { sms: features.sms, calls: features.calls, usCanadaOnly: provider === 'telnyx' };
}

/** What a guest with this number (E.164) can agree to: on a Telnyx line, nothing for a number outside the US and Canada. */
export function phoneFeaturesFor(features: BookingPhoneFeatures, e164: string | undefined): { sms: boolean; calls: boolean } {
  if (features.usCanadaOnly && (!e164 || telnyxDestinationProblem(e164))) return { sms: false, calls: false };
  return { sms: features.sms, calls: features.calls };
}
