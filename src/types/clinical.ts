export interface Patient {
  id: string;
  userId: string;
  name: string;
  createdAt: any; // Firebase Timestamp or string
  dateOfBirth?: string;
  gender?: string;
  allergies?: string[];
  medicalHistory?: string[];
}

export interface EncounterVitals {
  bp_systolic?: string;
  bp_diastolic?: string;
  heart_rate?: string;
  temperature?: string;
  spo2?: string;
  respiratory_rate?: string;
  weight?: string;
  height?: string;
}

export interface Prescription {
  medication: string;
  dosage: string;
  instructions: string;
}

export interface Orders {
  prescriptions?: Prescription[];
  labs?: string[];
  imaging?: string[];
  referrals?: string[];
}

export interface CodingItem {
  code: string;
  description: string;
}

export interface Coding {
  diagnoses?: CodingItem[];
  procedures?: CodingItem[];
}

export interface Billing {
  billable_items?: string[];
  flags?: string[];
}

export interface AdminTasks {
  tasks?: string[];
}

export interface ClinicalRecord {
  id?: string;
  userId: string;
  patientId: string;
  patientName: string;
  encounterType: string;
  date: string;
  createdAt: any; // Firebase Timestamp or string
  chiefComplaint?: string;
  vitals?: EncounterVitals;
  clinical_note: string;
  clinical_note_sections?: Record<string, string>;
  orders?: Orders;
  coding?: Coding;
  billing?: Billing;
  admin_tasks?: AdminTasks;
  checklist?: string[];
  audioUrl?: string;
  isDraft?: boolean;
}

export interface Appointment {
  id?: string;
  patientId: string;
  patientName: string;
  date: any; // Firebase Timestamp or string
  durationMinutes: number;
  reason: string;
  status: 'Scheduled' | 'Completed' | 'Cancelled';
  userId: string;
}
