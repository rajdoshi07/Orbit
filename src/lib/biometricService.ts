import { BiometricAuth } from '@aparajita/capacitor-biometric-auth';
import { Preferences } from '@capacitor/preferences';

const BIOMETRIC_ENABLED_KEY = 'biometric_login_enabled';
const BIOMETRIC_CREDENTIALS_KEY = 'biometric_credentials'; // Note: In a real app, use SECURE storage

export const biometricService = {
    async isAvailable(): Promise<boolean> {
        try {
            const result = await BiometricAuth.checkBiometry();
            return result.isAvailable;
        } catch {
            return false;
        }
    },

    async authenticate(): Promise<boolean> {
        try {
            const result = await BiometricAuth.authenticate({
                reason: 'Scan your fingerprint to log in',
                cancelTitle: 'Cancel',
            });
            return true; // If it doesn't throw, it's successful
        } catch {
            return false;
        }
    },

    async isEnabled(): Promise<boolean> {
        const { value } = await Preferences.get({ key: BIOMETRIC_ENABLED_KEY });
        return value === 'true';
    },

    async setEnabled(enabled: boolean): Promise<void> {
        await Preferences.set({ key: BIOMETRIC_ENABLED_KEY, value: enabled.toString() });
    },

    async saveCredentials(email: string): Promise<void> {
        // Only save email for now. Password should be retrieved from secure storage or use Supabase refresh token
        await Preferences.set({ key: BIOMETRIC_CREDENTIALS_KEY, value: JSON.stringify({ email }) });
    },

    async getStoredEmail(): Promise<string | null> {
        const { value } = await Preferences.get({ key: BIOMETRIC_CREDENTIALS_KEY });
        if (!value) return null;
        try {
            const { email } = JSON.parse(value);
            return email;
        } catch {
            return null;
        }
    }
};
