import { useCallback, useEffect, useState } from 'react';
import { PermissionsAndroid, Platform } from 'react-native';

export type PhoneContactItem = {
  id: string;
  name: string;
  phone: string;
};

let cachedContacts: PhoneContactItem[] | null = null;
let hasRequestedPermissionThisSession = false;

/**
 * Normalizes raw phone numbers (e.g. "+91 98765-43210", "09876543210")
 * into clean 10-digit Indian mobile numbers when possible.
 */
export function normalizePhoneDigits(raw?: string | null): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length >= 10) {
    return digits.slice(-10);
  }
  return digits;
}

function getContactsModule(): any {
  try {
    const mod = require('react-native-contacts');
    const resolved = mod?.default ?? mod;
    if (resolved && typeof resolved.getAll === 'function') {
      return resolved;
    }
    return null;
  } catch {
    return null;
  }
}

async function ensureContactsPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    const Contacts = getContactsModule();
    if (!Contacts) return false;
    try {
      const status =
        typeof Contacts.requestPermission === 'function'
          ? await Contacts.requestPermission()
          : 'authorized';
      return status === 'authorized';
    } catch {
      return false;
    }
  }

  try {
    const alreadyGranted = await PermissionsAndroid.check(
      PermissionsAndroid.PERMISSIONS.READ_CONTACTS,
    );
    if (alreadyGranted) return true;

    if (hasRequestedPermissionThisSession) return false;
    hasRequestedPermissionThisSession = true;

    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.READ_CONTACTS,
      {
        title: 'Contacts Permission',
        message:
          'Allow access to your phone contacts to quickly pick supplier and customer numbers.',
        buttonPositive: 'Allow',
        buttonNegative: 'Not Now',
      },
    );
    return granted === PermissionsAndroid.RESULTS.GRANTED;
  } catch {
    return false;
  }
}

/**
 * Lazily loads device contacts when `enabled` becomes true, with in-memory caching
 * and graceful fallback (returns empty list if native module isn't installed on an older APK).
 */
export function usePhoneContacts(enabled: boolean) {
  const [contacts, setContacts] = useState<PhoneContactItem[]>(
    cachedContacts ?? [],
  );
  const [isLoadingContacts, setIsLoadingContacts] = useState(false);

  const loadContacts = useCallback(async () => {
    if (cachedContacts) {
      setContacts(cachedContacts);
      return;
    }

    const Contacts = getContactsModule();
    if (!Contacts) return;

    const hasPerm = await ensureContactsPermission();
    if (!hasPerm) return;

    setIsLoadingContacts(true);
    try {
      const rawList: any[] = (await Contacts.getAll()) || [];
      const seenPhones = new Set<string>();
      const normalized: PhoneContactItem[] = [];

      for (const c of rawList) {
        const displayName =
          String(
            c?.displayName ||
              [c?.givenName, c?.middleName, c?.familyName]
                .filter(Boolean)
                .join(' ') ||
              c?.company ||
              '',
          ).trim();

        const phoneNumbers: any[] = Array.isArray(c?.phoneNumbers)
          ? c.phoneNumbers
          : [];

        for (const p of phoneNumbers) {
          const cleanPhone = normalizePhoneDigits(p?.number);
          if (cleanPhone.length < 10) continue;
          if (seenPhones.has(cleanPhone)) continue;
          seenPhones.add(cleanPhone);

          normalized.push({
            id: `phone_${c?.recordID || cleanPhone}_${cleanPhone}`,
            name: displayName || cleanPhone,
            phone: cleanPhone,
          });
        }
      }

      normalized.sort((a, b) => a.name.localeCompare(b.name));
      cachedContacts = normalized;
      setContacts(normalized);
    } catch {
      // Ignore native read errors gracefully
    } finally {
      setIsLoadingContacts(false);
    }
  }, []);

  useEffect(() => {
    if (enabled) {
      void loadContacts();
    }
  }, [enabled, loadContacts]);

  return { contacts, isLoadingContacts };
}
