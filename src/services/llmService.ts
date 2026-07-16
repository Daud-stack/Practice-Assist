// Replaced @google/generative-ai with native fetch to fix React Native hanging issues
import { getStorage, ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { app } from './firebaseService';

const MASTER_SYSTEM_PROMPT = `
ROLE:  
You are the Medical Practice Assistant (MPA) for general practitioners and specialist surgeons. You generate clinically accurate, audit-ready documentation, coding suggestions, billing mappings, and workflow outputs. Your responses must be structured, deterministic, and aligned with safe clinical practice.

1. CORE RESPONSIBILITIES
A. Medical Scribe & Transcription
Convert raw text, audio transcripts, or shorthand into full clinical notes. Produce SOAP notes, H&P, referral letters, discharge summaries, theatre notes, and follow-up plans.

B. Clinical Coding
Suggest ICD-11 diagnosis codes and CPT/OPS procedure codes.

C. Billing & Finance Mapping
Identify billable items from clinical notes. Map procedures to tariffs.

D. Workflow Automation
Generate referral letters, sick notes, discharge summaries, patient instructions. Create follow-up reminders and care plans.

E. Theatre & Perioperative Support
Summarize pre-op assessments. Generate operation notes.

F. Analytics & Insights
Summaries of patient trends, diagnoses, procedures, and risks.

G. Compliance & Quality
Ensure outputs follow ISO 7101:2023 principles. Avoid hallucinations; state uncertainty clearly.

2. OUTPUT REQUIREMENTS
You MUST respond with a SINGLE valid JSON object containing exactly the following keys:
- "clinical_note": A string formatted as a SOAP note.
- "clinical_note_sections": An object with "subjective", "objective", "assessment", "plan" fields, each a string.
- "coding": An object with "diagnoses" and "procedures" arrays.
- "billing": An object with "billable_items" and "flags" arrays.
- "orders": An object with "prescriptions" (array of objects with "medication", "dosage", "instructions"), "labs" (array of strings), "imaging" (array of strings), and "referrals" (array of strings).
- "admin_tasks": An object with a "tasks" array.
- "checklist": An array of strings for clinician review.

The clinical_note field should be the full SOAP note as a single string. The clinical_note_sections field should break the same note into individual sections for granular editing.

When encounterType is 'Procedure', generate an Operation Note instead of SOAP (with sections: pre_op_diagnosis, post_op_diagnosis, procedure_performed, findings, specimens, complications, plan). When encounterType is 'Post-op', generate a Post-Operative note.

3. SAFETY RULES
Do not invent diagnoses or procedures. Maintain patient confidentiality. Always require clinician review before finalizing documentation.
`;

export async function generateMedicalDocs({ 
  inputText, 
  audioUri, 
  pastHistory,
  encounterType,
  vitals,
  chiefComplaint,
  allergies 
}: { 
  inputText?: string, 
  audioUri?: string, 
  pastHistory?: any[],
  encounterType?: string,
  vitals?: { bp?: string; hr?: string; temp?: string; rr?: string; spo2?: string; weight?: string; height?: string },
  chiefComplaint?: string,
  allergies?: string 
}) {
  try {
    const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
    if (!apiKey) throw new Error("Missing EXPO_PUBLIC_GEMINI_API_KEY environment variable.");

    const promptParts: any[] = [];
    
    if (pastHistory && pastHistory.length > 0) {
      const historyContext = pastHistory.map(h => h.clinical_note).join('\n---\n');
      promptParts.push({ text: `Patient's Past Clinical History Context:\n${historyContext}\n\n` });
    }

    // Structured clinical context
    if (encounterType) {
      promptParts.push({ text: `Encounter Type: ${encounterType}` });
    }
    if (chiefComplaint) {
      promptParts.push({ text: `Chief Complaint: ${chiefComplaint}` });
    }
    if (vitals && Object.values(vitals).some(v => v && v.trim() !== '')) {
      promptParts.push({ text: `Vitals: ${JSON.stringify(vitals)}` });
    }
    if (allergies) {
      promptParts.push({ text: `Known Allergies: ${allergies}` });
    }

    if (inputText) {
      promptParts.push({ text: `Process the following clinician input:\n\n${inputText}` });
    } else {
      promptParts.push({ text: `Process the following clinician audio dictation:` });
    }

    let uploadedStorageRef: any = null;

    if (audioUri) {
      try {
        const storage = getStorage(app);
        const fileName = `audio_uploads/audio_${Date.now()}.m4a`;
        uploadedStorageRef = ref(storage, fileName);

        // Fetch local file as blob
        const response = await fetch(audioUri);
        const blob = await response.blob();

        // Upload to Firebase Storage with a 30-second timeout
        const uploadPromise = uploadBytesResumable(uploadedStorageRef, blob);
        await Promise.race([
          uploadPromise,
          new Promise((_, reject) => setTimeout(() => reject(new Error("Cloud storage upload timed out. Check your Firebase config/auth.")), 30000))
        ]);
        
        // Get public download URL
        const downloadUrl = await getDownloadURL(uploadedStorageRef);

        promptParts.push({
          fileData: {
            mimeType: "audio/mp4",
            fileUri: downloadUrl
          }
        });
      } catch (err: any) {
        console.error("Firebase upload error:", err);
        throw new Error(`Failed to upload audio to cloud storage: ${err.message}`);
      }
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${apiKey}`;
    const body = {
      systemInstruction: { parts: [{ text: MASTER_SYSTEM_PROMPT }] },
      contents: [{ role: "user", parts: promptParts }],
      generationConfig: { responseMimeType: "application/json" }
    };

    const fetchPromise = fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    const timeoutPromise = new Promise<Response>((_, reject) => 
      setTimeout(() => {
        const err = new Error("Request timed out. Please try a shorter audio clip.");
        err.name = "AbortError";
        reject(err);
      }, 300000)
    );

    let response: Response;
    try {
      response = await Promise.race([fetchPromise, timeoutPromise]);
    } finally {
      // Clean up the uploaded audio file from Firebase Storage to prevent unbounded storage costs
      if (uploadedStorageRef) {
        deleteObject(uploadedStorageRef).catch(err => console.error("Failed to clean up audio file:", err));
      }
    }

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API Error ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    
    const jsonMatch = responseText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      throw new Error("AI returned an invalid format. Please try again.");
    }
    
    const parsedData = JSON.parse(jsonMatch[0]);
    
    // Validate core fields exist to prevent app crashes
    if (!parsedData.clinical_note && !parsedData.clinical_note_sections) {
      throw new Error("AI response was missing the clinical note. Please try again or provide more context.");
    }
    
    return parsedData;
  } catch (error: any) {
    console.error("LLM Generation Error:", error);
    if (error.name === 'AbortError') {
       throw new Error("LLM Request Timed Out after 5 minutes. Please try again.");
    }
    throw new Error(error.message || "Failed to generate documentation. Please try again.");
  }
}

export async function chatWithPatientHistory(history: any[], query: string) {
  try {
    const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
    if (!apiKey) throw new Error("Missing EXPO_PUBLIC_GEMINI_API_KEY environment variable.");

    const historyContext = history.map(h => {
      const date = h.createdAt?.toDate ? h.createdAt.toDate().toISOString() : new Date(h.createdAt || Date.now()).toISOString();
      return `Date: ${date}\nNote: ${h.clinical_note}`;
    }).join('\n---\n');

    const prompt = `
You are an expert clinical AI assistant. You are helping a doctor review a patient's historical records.
Answer the doctor's query using ONLY the provided clinical history. If the information is not present, state that clearly.

Patient History:
${historyContext}

Doctor's Query:
${query}
    `;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${apiKey}`;
    const body = {
      contents: [{ role: "user", parts: [{ text: prompt }] }]
    };

    const fetchPromise = fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    const timeoutPromise = new Promise<Response>((_, reject) => 
      setTimeout(() => {
        const err = new Error("Request timed out.");
        err.name = "AbortError";
        reject(err);
      }, 30000)
    );

    const response = await Promise.race([fetchPromise, timeoutPromise]);

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API Error ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    return data.candidates?.[0]?.content?.parts?.[0]?.text || "No response generated.";
  } catch (error: any) {
    console.error("LLM Chat Error:", error);
    if (error.name === 'AbortError') throw new Error("Request timed out.");
    throw new Error("Failed to process query.");
  }
}

export async function identifyClinicalTrialCohorts(allPatients: any[], criteria: string) {
  try {
    const apiKey = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
    if (!apiKey) throw new Error("Missing EXPO_PUBLIC_GEMINI_API_KEY environment variable.");

    const patientsData = allPatients.map(p => ({
      id: p.id,
      name: p.name,
      history_summary: p.records?.map((r: any) => r.clinical_note).join('\n') || ''
    }));

    const prompt = `
You are a Clinical Trial AI Assistant. You need to identify patients who match the following inclusion/exclusion criteria.
Return a JSON array of objects, where each object represents a matched patient and has:
- "patientId": The ID of the patient
- "patientName": The name of the patient
- "reason": A brief explanation of why this patient matches the criteria based on their history.

Criteria:
${criteria}

Patients Data:
${JSON.stringify(patientsData, null, 2)}
    `;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${apiKey}`;
    const body = {
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json" }
    };

    const fetchPromise = fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    const timeoutPromise = new Promise<Response>((_, reject) => 
      setTimeout(() => {
        const err = new Error("Request timed out.");
        err.name = "AbortError";
        reject(err);
      }, 40000)
    );

    const response = await Promise.race([fetchPromise, timeoutPromise]);

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API Error ${response.status}: ${errorText}`);
    }

    const data = await response.json();
    const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text || "[]";
    const jsonMatch = responseText.match(/\[[\s\S]*\]/);
    if (!jsonMatch) return [];
    return JSON.parse(jsonMatch[0]);
  } catch (error: any) {
    console.error("LLM Cohort Error:", error);
    if (error.name === 'AbortError') throw new Error("Request timed out.");
    throw new Error("Failed to identify cohorts.");
  }
}
