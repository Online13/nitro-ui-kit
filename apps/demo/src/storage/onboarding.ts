import { readBoolean, write } from './store';

/** The onboarding marker: set once "Start exploring" is pressed. */

const ONBOARDING_KEY = 'onboarding.done';

/** True once the onboarding was completed. False when absent or when storage fails. Never throws. */
export function isOnboardingDone(): boolean {
  return readBoolean(ONBOARDING_KEY) === true;
}

/**
 * Saves the onboarding as done. Returns false when storage failed: the app goes on, and shows the
 * onboarding again on the next launch. Never throws.
 */
export function setOnboardingDone(): boolean {
  return write(ONBOARDING_KEY, true);
}
