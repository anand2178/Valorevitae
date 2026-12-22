import type { FirebaseApp } from 'firebase/app';
import type { AppCheck } from 'firebase/app-check';
import type { Auth, GoogleAuthProvider } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore/lite';
import firebaseConfig from '../../firebase-applet-config.json';

export const googleOAuthClientId = firebaseConfig.oAuthClientId || '';
export const SESSION_HINT_KEY = 'vv_has_session';
export const PENDING_REDIRECT_KEY = 'vv_pending_auth_redirect';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

let cachedAppPromise: Promise<FirebaseApp> | null = null;
let cachedAppCheckPromise: Promise<AppCheck | null> | null = null;
let cachedAuthInstance: Auth | null = null;
let cachedAuthPromise: Promise<{
  auth: Auth;
  googleProvider: GoogleAuthProvider;
}> | null = null;
let cachedDbPromise: Promise<FirestoreBundle> | null = null;

export interface FirestoreBundle {
  db: Firestore;
  collection: typeof import('firebase/firestore/lite').collection;
  deleteDoc: typeof import('firebase/firestore/lite').deleteDoc;
  doc: typeof import('firebase/firestore/lite').doc;
  getDoc: typeof import('firebase/firestore/lite').getDoc;
  getDocs: typeof import('firebase/firestore/lite').getDocs;
  limit: typeof import('firebase/firestore/lite').limit;
  query: typeof import('firebase/firestore/lite').query;
  runTransaction: typeof import('firebase/firestore/lite').runTransaction;
  setDoc: typeof import('firebase/firestore/lite').setDoc;
  updateDoc: typeof import('firebase/firestore/lite').updateDoc;
  where: typeof import('firebase/firestore/lite').where;
  writeBatch: typeof import('firebase/firestore/lite').writeBatch;
}

export function getFirebaseApp(): Promise<FirebaseApp> {
  if (!cachedAppPromise) {
    cachedAppPromise = import('firebase/app').then(({ initializeApp }) =>
      initializeApp(firebaseConfig)
    );
  }
  return cachedAppPromise;
}

export function getAppCheckSiteKey(): string {
  const envKey = (import.meta.env.VITE_FIREBASE_APP_CHECK_SITE_KEY || '').trim();
  const configKey = (firebaseConfig.recaptchaSiteKey || '').trim();
  return envKey || configKey;
}

/**
 * Lazily initializes Firebase App Check (reCAPTCHA v3) when a site key is configured.
 * Safe no-op if the site key has not been added yet so local preview keeps working.
 */
export function initAppCheck(): Promise<AppCheck | null> {
  if (typeof window === 'undefined') {
    return Promise.resolve(null);
  }
  if (!cachedAppCheckPromise) {
    const siteKey = getAppCheckSiteKey();
    if (!siteKey) {
      cachedAppCheckPromise = Promise.resolve(null);
      return cachedAppCheckPromise;
    }

    cachedAppCheckPromise = Promise.all([
      getFirebaseApp(),
      import('firebase/app-check'),
    ])
      .then(([app, appCheckMod]) => {
        if (import.meta.env.DEV) {
          const debugToken = (import.meta.env.VITE_FIREBASE_APP_CHECK_DEBUG_TOKEN || '').trim();
          const globalTarget = globalThis as { FIREBASE_APPCHECK_DEBUG_TOKEN?: string | boolean };
          if (debugToken) {
            globalTarget.FIREBASE_APPCHECK_DEBUG_TOKEN = debugToken;
          }
        }
        return appCheckMod.initializeAppCheck(app, {
          provider: new appCheckMod.ReCaptchaV3Provider(siteKey),
          isTokenAutoRefreshEnabled: true,
        });
      })
      .catch((err) => {
        console.warn('App Check initialization skipped:', err);
        return null;
      });
  }
  return cachedAppCheckPromise;
}

export function getFirebaseDb(): Promise<FirestoreBundle> {
  if (!cachedDbPromise) {
    cachedDbPromise = Promise.all([
      getFirebaseApp(),
      import('firebase/firestore/lite'),
    ]).then(([app, fs]) => ({
      db: fs.getFirestore(app, firebaseConfig.firestoreDatabaseId),
      collection: fs.collection,
      deleteDoc: fs.deleteDoc,
      doc: fs.doc,
      getDoc: fs.getDoc,
      getDocs: fs.getDocs,
      limit: fs.limit,
      query: fs.query,
      runTransaction: fs.runTransaction,
      setDoc: fs.setDoc,
      updateDoc: fs.updateDoc,
      where: fs.where,
      writeBatch: fs.writeBatch,
    }));
  }
  return cachedDbPromise;
}

export function getFirebaseAuth(): Promise<{
  auth: Auth;
  googleProvider: GoogleAuthProvider;
}> {
  if (!cachedAuthPromise) {
    cachedAuthPromise = Promise.all([
      getFirebaseApp(),
      import('firebase/auth'),
    ]).then(([app, authMod]) => {
      let authInstance: Auth;
      try {
        authInstance = authMod.initializeAuth(app, {
          persistence: [
            authMod.indexedDBLocalPersistence,
            authMod.browserLocalPersistence,
            authMod.browserSessionPersistence,
            authMod.inMemoryPersistence,
          ],
          popupRedirectResolver: authMod.browserPopupRedirectResolver,
        });
      } catch {
        authInstance = authMod.getAuth(app);
      }
      cachedAuthInstance = authInstance;

      const googleProvider = new authMod.GoogleAuthProvider();
      googleProvider.setCustomParameters({ prompt: 'select_account' });

      return { auth: authInstance, googleProvider };
    });
  }
  return cachedAuthPromise;
}

export function markPendingAuthRedirect(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.setItem(PENDING_REDIRECT_KEY, '1');
  } catch {
    // ignore storage access issues
  }
}

export function hasPendingAuthRedirect(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return sessionStorage.getItem(PENDING_REDIRECT_KEY) === '1';
  } catch {
    return false;
  }
}

export function clearPendingAuthRedirect(): void {
  if (typeof window === 'undefined') return;
  try {
    sessionStorage.removeItem(PENDING_REDIRECT_KEY);
  } catch {
    // ignore storage access issues
  }
}

export function hasLikelyAuthSession(): boolean {
  if (typeof window === 'undefined') return false;
  if (hasPendingAuthRedirect()) return true;
  try {
    if (localStorage.getItem(SESSION_HINT_KEY) === '1') {
      return true;
    }
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('firebase:authUser:')) {
        return true;
      }
    }
  } catch {
    // ignore storage access issues
  }
  const combined = `${window.location.search}${window.location.hash}`;
  return /(?:[?&#](?:code|state|oobCode|mode|apiKey)=|__\/auth\/)/.test(combined);
}

export function setAuthSessionHint(signedIn: boolean): void {
  try {
    if (signedIn) {
      localStorage.setItem(SESSION_HINT_KEY, '1');
    } else {
      localStorage.removeItem(SESSION_HINT_KEY);
    }
  } catch {
    // ignore storage access issues
  }
}

export function logFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  const currentUser = cachedAuthInstance?.currentUser;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  return errInfo;
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo = logFirestoreError(error, operationType, path);
  throw new Error(JSON.stringify(errInfo));
}
