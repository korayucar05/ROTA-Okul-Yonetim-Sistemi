import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, doc, getDocFromServer, collection, getDocs, setDoc, deleteDoc } from 'firebase/firestore';

// Get the config from environment variables injected by AI Studio
const getFirebaseConfig = () => {
  const envConfig = (import.meta as any).env?.VITE_FIREBASE_CONFIG;
  if (envConfig) {
    try {
      return JSON.parse(envConfig);
    } catch (e) {
      console.error("Failed to parse VITE_FIREBASE_CONFIG", e);
    }
  }
  
  // Fallback to local dev config if available or just empty object to prevent hard crash
  return {};
};

const firebaseConfig = getFirebaseConfig();

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId || "(default)");

// Error Handling according to Firebase Integration Skill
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
  }
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: null,
      email: null,
      emailVerified: null,
      isAnonymous: null,
      tenantId: null,
      providerInfo: []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Recursive function to sanitize any object/array for Firestore by removing/normalizing undefined values
function cleanUndefined(obj: any): any {
  if (obj === null || obj === undefined) {
    return null;
  }
  if (Array.isArray(obj)) {
    return obj.map(item => cleanUndefined(item)).filter(item => item !== undefined);
  }
  if (typeof obj === 'object') {
    const cleaned: any = {};
    for (const key of Object.keys(obj)) {
      const val = obj[key];
      if (val !== undefined) {
        cleaned[key] = cleanUndefined(val);
      }
    }
    return cleaned;
  }
  return obj;
}

// Robust generic sync function for any collection
export async function syncCollectionToFirestore(collectionName: string, dataArray: any[]) {
  try {
    if (Object.keys(firebaseConfig).length === 0) return;
    
    const querySnapshot = await getDocs(collection(db, collectionName));
    const existingDocIds = new Set<string>();
    querySnapshot.forEach(doc => {
      existingDocIds.add(doc.id);
    });

    // Write / Update new items
    for (const item of dataArray) {
      if (!item || !item.id) continue;
      const docRef = doc(db, collectionName, item.id);
      const cleanedItem = cleanUndefined(item);
      await setDoc(docRef, cleanedItem);
      existingDocIds.delete(item.id);
    }

    // Delete items that no longer exist
    for (const idToDelete of existingDocIds) {
      const docRef = doc(db, collectionName, idToDelete);
      await deleteDoc(docRef);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, collectionName);
  }
}

// Fetch helper
export async function fetchCollectionFromFirestore(collectionName: string): Promise<any[]> {
  try {
    if (Object.keys(firebaseConfig).length === 0) return [];
    
    const querySnapshot = await getDocs(collection(db, collectionName));
    const data: any[] = [];
    querySnapshot.forEach(doc => {
      data.push(doc.data());
    });
    return data;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, collectionName);
    return [];
  }
}

// Simple connection test to verify setup
export const testFirebaseConnection = async () => {
  try {
    if (Object.keys(firebaseConfig).length === 0) {
      console.warn("Firebase config is empty. Ensure Firebase is properly setup.");
      return false;
    }
    
    // Attempt a basic read to test connectivity
    await getDocFromServer(doc(db, '_connection_test', 'ping'));
    console.log("Firebase connection successful.");
    return true;
  } catch (error: any) {
    if (error.code === 'permission-denied') {
      console.log("Firebase connection successful (permission denied is expected for test read).");
      return true;
    }
    console.error("Firebase connection test failed:", error);
    return false;
  }
};

export { app, db };
