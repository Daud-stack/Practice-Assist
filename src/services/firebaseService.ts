import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, collection, doc, getDocs, getDoc, addDoc, setDoc, query, where, orderBy, limit, serverTimestamp, Timestamp } from 'firebase/firestore';
import { ClinicalRecord, Patient, Appointment } from '../types/clinical';
import { initializeAuth, getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from 'firebase/auth';
// @ts-ignore
import { getReactNativePersistence } from '@firebase/auth';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || "dummy-api-key",
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || "dummy-auth-domain",
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || "dummy-project-id",
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || "dummy-storage-bucket",
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "dummy-sender-id",
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || "dummy-app-id",
  // databaseURL is no longer needed for Firestore
};

console.log("🔥 FIREBASE CONFIG LOADED. Project ID:", firebaseConfig.projectId);

export const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const db = getFirestore(app);

// Initialize Auth with AsyncStorage for persistence between app sessions.
let auth: any;
try {
  // @ts-ignore
  auth = initializeAuth(app, {
    // @ts-ignore
    persistence: getReactNativePersistence(ReactNativeAsyncStorage)
  });
} catch (e: any) {
  if (e.code === 'auth/already-initialized') {
    auth = getAuth(app);
  } else {
    throw e;
  }
}
export { auth };

export async function registerUser(email: string, pass: string) {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
    return userCredential.user;
  } catch (error) {
    console.error("Register Error:", error);
    throw error;
  }
}

export async function loginUser(email: string, pass: string) {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, pass);
    return userCredential.user;
  } catch (error) {
    console.error("Login Error:", error);
    throw error;
  }
}

export async function logoutUser() {
  try {
    await signOut(auth);
  } catch (error) {
    console.error("Logout Error:", error);
    throw error;
  }
}

export async function getPatientByName(patientName: string): Promise<Patient | null> {
  try {
    if (!auth.currentUser) throw new Error("Must be logged in.");
    
    const patientsRef = collection(db, 'practitioner_patients');
    const q = query(
      patientsRef, 
      where('userId', '==', auth.currentUser.uid),
      where('name', '==', patientName),
      limit(1)
    );
    
    const snapshot = await getDocs(q);
    
    if (!snapshot.empty) {
      const docData = snapshot.docs[0];
      return { id: docData.id, ...docData.data() } as Patient;
    }
    return null;
  } catch (error) {
    console.error("Patient Lookup Error:", error);
    return null;
  }
}

export async function getOrCreatePatient(patientName: string): Promise<Patient> {
  try {
    if (!auth.currentUser) throw new Error("Must be logged in to manage patients.");
    
    // Check if patient exists for this user
    const existingPatient = await getPatientByName(patientName);
    if (existingPatient) {
      return existingPatient;
    }
    
    // Create new patient
    const patientsRef = collection(db, 'practitioner_patients');
    const newDocRef = await addDoc(patientsRef, {
      name: patientName,
      userId: auth.currentUser.uid,
      createdAt: serverTimestamp()
    });
    
    return { id: newDocRef.id, name: patientName, userId: auth.currentUser.uid } as unknown as Patient;
  } catch (error) {
    console.error("Patient Error:", error);
    throw error;
  }
}

export async function getPatients(pageSize = 20, lastDoc?: any) {
  try {
    if (!auth.currentUser) throw new Error("Must be logged in.");
    
    const patientsRef = collection(db, 'practitioner_patients');
    const q = query(patientsRef, where('userId', '==', auth.currentUser.uid), limit(pageSize));
    const snapshot = await getDocs(q);
    
    const patients: Patient[] = [];
    snapshot.forEach((docSnap) => {
      patients.push({ id: docSnap.id, ...docSnap.data() } as Patient);
    });
    
    // Sort alphabetically by name
    patients.sort((a, b) => a.name.localeCompare(b.name));
    
    return {
        patients,
        lastDoc: snapshot.docs[snapshot.docs.length - 1] || null
    };
  } catch (error) {
    console.error("Fetch Patients Error:", error);
    throw error;
  }
}

export async function getClinicalHistory(pageSize = 20, lastDoc?: any, patientId?: string) {
  try {
    if (!auth.currentUser) throw new Error("Must be logged in.");
    
    const notesRef = collection(db, 'practitioner_clinical_notes');
    let q;
    
    if (patientId) {
      q = query(
        notesRef, 
        where('userId', '==', auth.currentUser.uid),
        where('patientId', '==', patientId)
      );
    } else {
      q = query(
        notesRef, 
        where('userId', '==', auth.currentUser.uid)
      );
    }
    
    const snapshot = await getDocs(q);
    
    let records: ClinicalRecord[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      records.push({ 
        id: docSnap.id, 
        ...data,
        createdAt: data.createdAt?.toMillis ? data.createdAt.toMillis() : data.createdAt 
      } as ClinicalRecord);
    });

    records.sort((a, b) => {
      const timeA = a.createdAt || 0;
      const timeB = b.createdAt || 0;
      return timeB - timeA;
    });

    return {
      records: records.slice(0, pageSize),
      lastDoc: null
    };
  } catch (error) {
    console.error("Fetch History Error:", error);
    return { records: [], lastDoc: null };
  }
}

export async function saveClinicalDocument(clinicalData: any, originalInput: string, patientId: string) {
  try {
    if (!auth.currentUser) {
      throw new Error("Must be logged in to save documents.");
    }
    
    const sanitizedData = JSON.parse(JSON.stringify(clinicalData));
    
    const notesRef = collection(db, 'practitioner_clinical_notes');
    
    const newDocRef = await addDoc(notesRef, {
      ...sanitizedData,
      originalInput,
      patientId,
      userId: auth.currentUser.uid,
      createdAt: serverTimestamp()
    });
    
    return newDocRef.id;
  } catch (error) {
    console.error("Firestore Save Error:", error);
    throw error;
  }
}

export async function getPatientLastVisit(patientId: string): Promise<ClinicalRecord | null> {
  try {
    if (!auth.currentUser) throw new Error("Must be logged in to fetch last visit.");

    const history = await getClinicalHistory(1, undefined, patientId);
    if (history.records.length > 0) {
      return history.records[0];
    }
    
    return null;
  } catch (error) {
    console.error("Fetch Last Visit Error:", error);
    return null;
  }
}

export async function getAllPatientsWithHistory() {
  try {
    const patientsData = await getPatients(100);
    const historyData = await getClinicalHistory(500);
    
    const patientsWithHistory = patientsData.patients.map((p: any) => {
      return {
        ...p,
        history: historyData.records.filter((r: any) => r.patientId === p.id)
      };
    });
    return patientsWithHistory;
  } catch (error) {
    console.error("Fetch All Patients History Error:", error);
    throw error;
  }
}

// ─── Appointments ──────────────────────────────────────────────────

export async function getAppointments(startDate?: Date, endDate?: Date): Promise<Appointment[]> {
  try {
    if (!auth.currentUser) throw new Error("Must be logged in.");

    const aptsRef = collection(db, 'practitioner_appointments');
    let q = query(aptsRef, where('userId', '==', auth.currentUser.uid));
    
    // For simplicity right now, we can fetch all for the user and filter locally 
    // to avoid complex composite index creation immediately.
    // If we only have a small number, this is perfectly fine for MVP.
    const snapshot = await getDocs(q);
    
    let appointments: Appointment[] = [];
    snapshot.forEach((docSnap) => {
      const data = docSnap.data();
      appointments.push({ 
        id: docSnap.id, 
        ...data,
        date: data.date?.toMillis ? data.date.toMillis() : data.date
      } as Appointment);
    });

    if (startDate) {
      appointments = appointments.filter(a => a.date >= startDate.getTime());
    }
    if (endDate) {
      appointments = appointments.filter(a => a.date <= endDate.getTime());
    }

    appointments.sort((a, b) => a.date - b.date);

    return appointments;
  } catch (error) {
    console.error("Fetch Appointments Error:", error);
    return [];
  }
}

export async function scheduleAppointment(appointmentData: Omit<Appointment, 'id' | 'userId'>): Promise<string> {
  try {
    if (!auth.currentUser) throw new Error("Must be logged in.");
    
    const aptsRef = collection(db, 'practitioner_appointments');
    const newDocRef = await addDoc(aptsRef, {
      ...appointmentData,
      userId: auth.currentUser.uid,
    });
    
    return newDocRef.id;
  } catch (error) {
    console.error("Schedule Appointment Error:", error);
    throw error;
  }
}

export async function updateAppointmentStatus(appointmentId: string, status: 'Scheduled' | 'Completed' | 'Cancelled'): Promise<void> {
  try {
    if (!auth.currentUser) throw new Error("Must be logged in.");
    const docRef = doc(db, 'practitioner_appointments', appointmentId);
    await setDoc(docRef, { status }, { merge: true });
  } catch (error) {
    console.error("Update Appointment Status Error:", error);
    throw error;
  }
}
