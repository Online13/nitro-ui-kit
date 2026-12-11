import { appStorage } from '../../../services/storage/app-storage';

/** The onboarding marker: set once "Start exploring" is pressed. */
export const onboardingStorage = { isDone, setDone };

const ONBOARDING_KEY = 'onboarding.done';

/** True once the onboarding was completed. False when absent or when storage fails. Never throws. */
function isDone(): boolean {
  return appStorage.readBoolean(ONBOARDING_KEY) === true;
}

/**
 * Saves the onboarding as done. Returns false when storage failed: the app goes on, and shows the
 * onboarding again on the next launch. Never throws.
 */
function setDone(): boolean {
  return appStorage.write(ONBOARDING_KEY, true);
}
