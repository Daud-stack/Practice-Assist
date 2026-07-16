import React, { useState, useEffect, useContext, useRef, useMemo } from 'react';
import { StyleSheet, View, ScrollView, Animated, Easing, Pressable } from 'react-native';
import { Text, TextInput, Button, Card, ActivityIndicator, Banner, IconButton, useTheme, Divider, Chip } from 'react-native-paper';
import { generateMedicalDocs } from '../services/llmService';
import { saveClinicalDocument, getOrCreatePatient, getPatientByName, getClinicalHistory, getPatientLastVisit } from '../services/firebaseService';
import { useAudioRecorder, requestRecordingPermissionsAsync, setAudioModeAsync } from 'expo-audio';
import * as FileSystem from 'expo-file-system/legacy';
import { ThemeContext } from '../contexts/ThemeContext';
import { EncounterVitals } from '../types/clinical';

// Components
import PatientContextBar from '../components/dashboard/PatientContextBar';
import VitalsGrid from '../components/dashboard/VitalsGrid';
import QuickPhrases from '../components/dashboard/QuickPhrases';
import { SoapSectionCard } from '../components/dashboard/SoapSectionCard';
import ReviewCards from '../components/dashboard/ReviewCards';
import CollapsibleSection from '../components/dashboard/CollapsibleSection';
import { PulsingDot, useRecordingTimer } from '../components/dashboard/RecordingVisualizer';

// ─── Types ──────────────────────────────────────────────────────
type EncounterType = 'Follow-up' | 'New Patient' | 'Procedure' | 'Post-op' | 'Telehealth' | 'Pediatrics' | 'Orthopedics' | 'Dentistry' | 'Ob/Gyn' | 'Physician' | 'Gen Surg' | 'Urology' | 'Neurology';

const EMPTY_VITALS: EncounterVitals = {
  bp_systolic: '', bp_diastolic: '', heart_rate: '', temperature: '',
  spo2: '', respiratory_rate: '', weight: '', height: '',
};

// ─── Constants ──────────────────────────────────────────────────
const ENCOUNTER_TYPES: { value: EncounterType; icon: string }[] = [
  { value: 'Follow-up', icon: 'calendar-check' },
  { value: 'New Patient', icon: 'account-plus' },
  { value: 'Procedure', icon: 'medical-bag' },
  { value: 'Post-op', icon: 'hospital-box' },
  { value: 'Telehealth', icon: 'video' },
  { value: 'Pediatrics', icon: 'human-child' },
  { value: 'Orthopedics', icon: 'bone' },
  { value: 'Dentistry', icon: 'tooth-outline' },
  { value: 'Ob/Gyn', icon: 'human-pregnant' },
  { value: 'Physician', icon: 'stethoscope' },
  { value: 'Gen Surg', icon: 'bandage' },
  { value: 'Urology', icon: 'water-outline' },
  { value: 'Neurology', icon: 'brain' },
];

const withTimeout = <T,>(promise: Promise<T>, ms: number, errorMessage: string): Promise<T> => {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error(errorMessage)), ms))
  ]);
};

const CHIEF_COMPLAINTS = [
  'Chest Pain', 'Cough', 'Headache', 'Follow-up', 'Wound Check',
  'Back Pain', 'Fatigue', 'Skin Rash', 'Abdominal Pain', 'Fever',
  'Shortness of Breath', 'Dizziness', 'Joint Pain', 'Sore Throat',
  'Nausea/Vomiting', 'Anxiety', 'Ear Pain', 'Eye Problem',
];

const QUICK_PHRASES: Record<string, string[]> = {
  'Follow-up': [
    'No acute distress', 'Head, eyes, ears, nose, and throat normal', 'Chest is clear bilaterally', 'Heart sounds normal, regular rate',
    'Abdomen is soft and non-tender', 'Neurologically intact', 'All systems negative except as noted',
    'Patient appears well', 'Condition has improved',
    'Continue current management', 'Follow up in 2 weeks',
  ],
  'New Patient': [
    'No acute distress', 'Well-nourished and well-developed', 'Head, eyes, ears, nose, and throat normal',
    'Chest is clear bilaterally', 'Heart sounds normal, regular rate', 'Abdomen is soft and non-tender',
    'Neurologically intact', 'Full range of motion in all extremities', 'No swollen lymph nodes',
    'Skin is clear', 'Alert and oriented', 'Psychiatric: normal affect',
  ],
  'Procedure': [
    'Informed consent obtained', 'Procedure site marked and confirmed',
    'Safety timeout performed', 'Sterile technique used throughout',
    'Local anesthesia administered', 'No complications during procedure',
    'Bleeding was controlled (hemostasis achieved)', 'Wound closed with sutures',
    'Sterile dressing applied', 'Patient tolerated the procedure well',
  ],
  'Post-op': [
    'Post-op day #', 'Wound is clean, dry, and intact', 'No signs of infection',
    'Pain is well controlled', 'Tolerating normal diet', 'Ambulating without difficulty',
    'Drains remain in place', 'Fluid output is satisfactory', 'Vitals are stable',
    'Continue current medications', 'Cleared for discharge',
  ],
  'Telehealth': [
    'No acute distress', 'Patient appears well on video', 'Alert and oriented',
    'No visible signs of discomfort', 'Assessment completed via telehealth',
    'Patient counseled on next steps', 'Will arrange in-person visit if needed',
    'Follow up in 2 weeks', 'Electronic prescription sent',
  ],
  'Pediatrics': [
    'Child is active and playful', 'Growth parameters normal for age', 'Immunizations up to date',
    'Reassured parents', 'Normal developmental milestones achieved', 'No signs of respiratory distress',
    'Ears clear, no bulging or redness', 'Tolerating oral intake well'
  ],
  'Orthopedics': [
    'Full range of motion', 'No joint effusion', 'Neurovascularly intact distal to injury',
    'Strength 5/5 in affected extremity', 'Pain with active motion', 'X-ray shows no acute fracture',
    'Rest, Ice, Compression, Elevation (RICE)', 'Referral to physical therapy'
  ],
  'Dentistry': [
    'Oral mucosa is pink and healthy', 'No signs of decay or caries', 'Gums are healthy with no bleeding',
    'Calculus and plaque buildup noted', 'Fluoride treatment applied', 'Advised on proper oral hygiene',
    'X-rays negative for pathology', 'Recommend scheduling for deep cleaning'
  ],
  'Ob/Gyn': [
    'Fetal heart rate normal', 'Fundal height appropriate for dates', 'No vaginal bleeding',
    'Pelvic exam normal', 'Cervix closed', 'Patient counseled on prenatal vitamins',
    'Normal fetal movement', 'Routine screening labs ordered'
  ],
  'Physician': [
    'Multiple chronic conditions stable', 'No acute cardiopulmonary distress', 'Medication reconciliation completed',
    'Lab results reviewed with patient', 'Preventative screening discussed', 'Referral to specialist placed',
    'Blood pressure optimization recommended', 'Patient educated on lifestyle modifications'
  ],
  'Gen Surg': [
    'Surgical site clean and dry', 'Abdomen soft, non-distended', 'Bowel sounds present',
    'Tolerating regular diet post-op', 'Incisional pain well controlled', 'No surgical complications noted',
    'Sutures/Staples removed intact', 'Cleared for regular activity'
  ],
  'Urology': [
    'No dysuria or hematuria', 'Prostate exam normal for age', 'Bladder emptying completely',
    'Kidney function labs stable', 'Flank pain resolved', 'No signs of UTI',
    'Counseling on adequate fluid intake', 'Catheter draining clear urine'
  ],
  'Neurology': [
    'Cranial nerves II-XII intact', 'Normal gait and coordination', 'Deep tendon reflexes 2+ symmetrical',
    'No focal neurological deficits', 'Sensation intact to pinprick and light touch', 'Muscle tone and strength normal',
    'No seizure activity reported', 'Romberg sign negative'
  ]
};

// Extracted components to src/components/dashboard

// ═══════════════════════════════════════════════════════════════
// ─── MAIN DASHBOARD SCREEN ───────────────────────────────────
// ═══════════════════════════════════════════════════════════════
export default function DashboardScreen({ navigation }: any) {
  const [patientName, setPatientName] = useState('');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  
  const [encounterType, setEncounterType] = useState<EncounterType>('Follow-up');
  const [chiefComplaint, setChiefComplaint] = useState('');
  const [vitals, setVitals] = useState<EncounterVitals>(EMPTY_VITALS);
  const [allergies, setAllergies] = useState('');
  
  // Section visibility
  const [showVitals, setShowVitals] = useState(false);
  const [showContext, setShowContext] = useState(false);
  
  // Patient context
  const [lastVisit, setLastVisit] = useState<any>(null);
  const [loadingContext, setLoadingContext] = useState(false);

  // Editable draft state — now section-based
  const [draftSections, setDraftSections] = useState<Record<string, string>>({});
  const [editingSections, setEditingSections] = useState<Record<string, boolean>>({});
  const [isDraft, setIsDraft] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [currentPatientId, setCurrentPatientId] = useState<string | null>(null);
  const [loadingStep, setLoadingStep] = useState<string>('');

  const theme = useTheme();
  const { isDark } = useContext(ThemeContext);
  const timerDisplay = useRecordingTimer(isRecording);
  
  // We use a custom low-bitrate mpeg4 preset because Gemini strictly requires audio/mp4 (or mp3/wav).
  // The default LOW_QUALITY preset uses .3gp on Android, which Gemini rejects.
  // The default HIGH_QUALITY is .m4a but the file size is too large.
  const CUSTOM_M4A_PRESET: any = {
    isMeteringEnabled: true,
    extension: '.m4a',
    sampleRate: 16000,
    numberOfChannels: 1,
    bitRate: 32000,
    android: {
      outputFormat: 'mpeg4',
      audioEncoder: 'aac',
    },
    ios: {
      outputFormat: 'aac ',
      audioQuality: 0,
      linearPCMBitDepth: 16,
      linearPCMIsBigEndian: false,
      linearPCMIsFloat: false,
    },
    web: {
      mimeType: 'audio/webm',
      bitsPerSecond: 32000,
    },
  };

  const recorder = useAudioRecorder(CUSTOM_M4A_PRESET as any);

  useEffect(() => {
    (async () => {
      await requestRecordingPermissionsAsync();
    })();
  }, []);

  // ─── Fetch patient context when name changes ──────────────────
  useEffect(() => {
    const fetchContext = async () => {
      const name = patientName.trim();
      if (!name) {
        setLastVisit(null);
        return;
      }
      setLoadingContext(true);
      try {
        const patient = await getPatientByName(name);
        if (patient) {
          setCurrentPatientId(patient.id);
          const visit = await getPatientLastVisit(patient.id);
          setLastVisit(visit);
          if (visit) setShowContext(true);
        } else {
          setLastVisit(null);
          setCurrentPatientId(null);
        }
      } catch {
        // Silently fail — context is a bonus, not critical
        setLastVisit(null);
        setCurrentPatientId(null);
      } finally {
        setLoadingContext(false);
      }
    };

    const debounce = setTimeout(fetchContext, 800);
    return () => clearTimeout(debounce);
  }, [patientName]);

  // ─── Current quick phrases based on encounter type ────────────
  const currentPhrases = useMemo(() => QUICK_PHRASES[encounterType] || QUICK_PHRASES['Follow-up'], [encounterType]);

  // ─── Dynamic placeholder based on encounter type ──────────────
  const notesPlaceholder = useMemo(() => {
    switch (encounterType) {
      case 'Procedure': return 'Describe the procedure performed, technique, findings...';
      case 'Post-op': return 'Post-operative status, wound inspection, recovery progress...';
      case 'New Patient': return 'Full history, presenting complaints, examination findings...';
      case 'Telehealth': return 'Teleconsultation notes, visual assessment, patient-reported symptoms...';
      default: return 'Patient encounter notes (or use microphone)...';
    }
  }, [encounterType]);

  const updateVital = (key: keyof EncounterVitals, value: string) => {
    setVitals(prev => ({ ...prev, [key]: value }));
  };

  const hasAnyVitals = Object.values(vitals).some(v => v && v.trim() !== '');

  // ─── Append quick phrase to input ─────────────────────────────
  const appendPhrase = (phrase: string) => {
    setInput(prev => {
      const separator = prev.trim() ? '. ' : '';
      return prev + separator + phrase;
    });
  };

  // ─── Recording ────────────────────────────────────────────────
  const startRecording = async () => {
    try {
      const permission = await requestRecordingPermissionsAsync();
      if (permission.status !== 'granted') {
        setErrorMsg('Microphone permission is required to record audio.');
        return;
      }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      await recorder.record();
      setIsRecording(true);
      setErrorMsg(null);
    } catch (err) {
      console.error('Failed to start recording', err);
      setErrorMsg('Microphone permission denied or recording failed.');
    }
  };

  const stopRecordingAndGenerate = async () => {
    setLoading(true);
    setLoadingStep('Reading audio file...');
    
    // Safety timeout to ensure UI never hangs forever.
    // Note: we use a generic message because React state (loadingStep) would be
    // stale inside this closure — it captures the value at creation time, not when it fires.
    const fallbackTimeout = setTimeout(() => {
      setLoading(false);
      setErrorMsg('The process timed out. Please try again with a shorter recording or check your network connection.');
    }, 300000);

    try {
      await recorder.stop();
      setIsRecording(false);
      const uri = recorder.uri;
      if (!uri) throw new Error("Audio recording failed.");
      await handleGenerateProcess({ audioUri: uri });
    } catch (error: any) {
      setLoading(false);
      setIsRecording(false);
      setErrorMsg(error.message || 'Audio processing failed.');
    } finally {
      clearTimeout(fallbackTimeout);
    }
  };

  const handleGenerateText = async () => {
    if (!input.trim() && !chiefComplaint.trim()) {
      setErrorMsg('Please enter clinical text, select a chief complaint, or record audio before generating.');
      return;
    }
    setLoading(true);
    setLoadingStep('Preparing clinical data...');
    await handleGenerateProcess({ inputText: input });
  };

  const handleGenerateProcess = async ({ inputText, audioUri }: { inputText?: string, audioUri?: string }) => {
    setErrorMsg(null);
    try {
      setLoadingStep('Fetching patient history...');
      const finalPatientName = patientName.trim() || "Anonymous Patient";
      
      let historyRecords: any[] = [];
      let patientIdToSave: string | null = null;
      
      try {
        const fetchHistory = async () => {
          const patient = await getOrCreatePatient(finalPatientName);
          patientIdToSave = patient.id;
          const history = await getClinicalHistory(20, undefined, patient.id);
          return history.records || [];
        };
        // 5-second timeout for Firebase to prevent infinite hang on bad cache/network
        historyRecords = await withTimeout(fetchHistory(), 5000, "Firebase connection timed out.");
        setCurrentPatientId(patientIdToSave);
      } catch (err: any) {
        console.warn("Could not fetch patient history, skipping:", err.message);
        // If Firebase hangs due to old dummy cache, we skip history so transcription still works!
      }
      
      setLoadingStep('Analyzing with AI (this may take 20s)...');
      const data = await generateMedicalDocs({
        inputText,
        audioUri,
        pastHistory: historyRecords,
        encounterType,
        chiefComplaint: chiefComplaint || undefined,
        vitals: hasAnyVitals ? {
          bp: (vitals.bp_systolic || vitals.bp_diastolic) ? `${vitals.bp_systolic || '?'}/${vitals.bp_diastolic || '?'}` : undefined,
          hr: vitals.heart_rate || undefined,
          temp: vitals.temperature || undefined,
          spo2: vitals.spo2 || undefined,
          rr: vitals.respiratory_rate || undefined,
          weight: vitals.weight || undefined,
          height: vitals.height || undefined,
        } : undefined,
        allergies: allergies.trim() || undefined,
      });
      
      setLoadingStep('Finalizing note...');
      setResult(data);

      // Populate section-based drafts
      if (data.clinical_note_sections && typeof data.clinical_note_sections === 'object') {
        setDraftSections(data.clinical_note_sections);
        const edits: Record<string, boolean> = {};
        Object.keys(data.clinical_note_sections).forEach(k => edits[k] = false);
        setEditingSections(edits);
      } else {
        // Fallback: put entire note in subjective for editing
        setDraftSections({
          subjective: data.clinical_note || '',
        });
        setEditingSections({ subjective: false });
      }
      setIsDraft(true); // Don't auto-save — let the doctor review first
    } catch (error: any) {
      setErrorMsg(error.message || 'An unexpected error occurred.');
    } finally {
      setLoading(false);
    }
  };

  // ─── Reconstruct clinical_note from sections ──────────────────
  const reconstructNote = (): string => {
    const parts: string[] = [];
    for (const [key, val] of Object.entries(draftSections)) {
      if (val) {
        const formattedKey = key.replace(/_/g, ' ').toUpperCase();
        parts.push(`${formattedKey}:\n${val}`);
      }
    }
    return parts.join('\n\n');
  };

  const handleSaveDraft = async () => {
    if (!result) return;
    if (!currentPatientId) {
      setErrorMsg("Cannot save document: Patient ID is missing. This usually happens if the Firestore Database is not properly initialized or if the patient lookup failed.");
      return;
    }
    setSavingDraft(true);
    try {
      const finalNote = reconstructNote();
      const finalData = {
        ...result,
        clinical_note: finalNote,
        clinical_note_sections: draftSections,
        encounterType,
        chiefComplaint: chiefComplaint || undefined,
        vitals: hasAnyVitals ? vitals : undefined,
      };
      await saveClinicalDocument(finalData, input || "[Audio Dictation]", currentPatientId);
      setIsDraft(false);
      setErrorMsg(null);
    } catch (error: any) {
      setErrorMsg(error.message || 'Failed to save document.');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleClear = () => {
    setInput('');
    setPatientName('');
    setResult(null);
    setDraftSections({});
    setEditingSections({});
    setIsDraft(false);
    setCurrentPatientId(null);
    setErrorMsg(null);
    setChiefComplaint('');
    setVitals(EMPTY_VITALS);
    setAllergies('');
    setLastVisit(null);
    setShowContext(false);
    setEncounterType('Follow-up');
  };

  const toggleSectionEdit = (section: string) => {
    setEditingSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]} contentContainerStyle={styles.content}>
      <Banner
        visible={!!errorMsg}
        actions={[{ label: 'Dismiss', onPress: () => setErrorMsg(null) }]}
        icon="alert"
      >
        {errorMsg}
      </Banner>

      {/* ─── Encounter Type Selector ──────────────────── */}
      <View style={styles.encounterTypeRow}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.encounterTypeScroll}>
          {ENCOUNTER_TYPES.map(et => (
            <Chip
              key={et.value}
              selected={encounterType === et.value}
              onPress={() => setEncounterType(et.value)}
              icon={et.icon}
              mode={encounterType === et.value ? 'flat' : 'outlined'}
              style={[
                styles.encounterChip,
                encounterType === et.value && { backgroundColor: theme.colors.primaryContainer },
              ]}
              textStyle={encounterType === et.value ? { color: theme.colors.onPrimaryContainer, fontWeight: '700' } : undefined}
              showSelectedOverlay
            >
              {et.value}
            </Chip>
          ))}
        </ScrollView>
      </View>

      {/* ─── Input Card ──────────────────────────────── */}
      <Card style={[styles.card, { backgroundColor: theme.colors.elevation.level1 }]}>
        <Card.Title title="Clinical Input" subtitle={`${encounterType} encounter`} />
        <Card.Content>
          <PatientContextBar 
            patientName={patientName}
            setPatientName={setPatientName}
            loadingContext={loadingContext}
            showContext={showContext}
            lastVisit={lastVisit}
            disabled={loading}
          />

          {/* ─── Chief Complaint & Quick Phrases ──────────── */}
          <QuickPhrases 
            chiefComplaint={chiefComplaint}
            setChiefComplaint={setChiefComplaint}
            appendPhrase={appendPhrase}
            disabled={loading}
          />

          {/* ─── Vitals Section ──────────────────────────── */}
          <CollapsibleSection
            title="Vitals & Allergies"
            icon="heart-pulse"
            expanded={showVitals}
            onToggle={() => setShowVitals(!showVitals)}
            badge={hasAnyVitals ? 'Entered' : undefined}
          >
            <VitalsGrid vitals={vitals} updateVital={updateVital} disabled={loading} />
            <TextInput
              mode="outlined"
              label="Known Allergies"
              value={allergies}
              onChangeText={setAllergies}
              placeholder="e.g., Penicillin, NSAIDs, Latex"
              left={<TextInput.Icon icon="alert-octagon" />}
              style={{ marginTop: 8 }}
              dense
            />
          </CollapsibleSection>

          <Divider style={{ marginVertical: 10 }} />

          {/* ─── Notes Area ──────────────────────────────── */}
          <TextInput
            mode="outlined"
            label="Encounter Notes"
            placeholder={notesPlaceholder}
            multiline
            numberOfLines={8}
            value={input}
            onChangeText={setInput}
            disabled={loading || isRecording}
            style={styles.inputArea}
          />
          {input.length > 0 && (
            <Text variant="labelSmall" style={{ color: theme.colors.onSurfaceVariant, textAlign: 'right', marginTop: 2 }}>
              {input.length} characters
            </Text>
          )}
        </Card.Content>

        {/* ─── Recording Visualizer ───────────────────── */}
        {isRecording && (
          <View style={styles.recordingBar}>
            <PulsingDot />
            <Text style={[styles.recordingText, { color: theme.colors.error }]}>
              Recording... {timerDisplay}
            </Text>
          </View>
        )}

        <Card.Actions style={styles.actions}>
          <Button onPress={handleClear} disabled={loading || isRecording} textColor="#888">Clear</Button>
          
          {isRecording && (
            <Button mode="contained" buttonColor={theme.colors.error} icon="stop" onPress={stopRecordingAndGenerate}>
              Stop & Process
            </Button>
          )}
          
          {!isRecording && (
            <IconButton 
              icon="microphone" 
              mode="contained"
              iconColor={theme.colors.onError}
              containerColor={theme.colors.error}
              size={24} 
              onPress={startRecording} 
              disabled={loading} 
            />
          )}

          {!isRecording && (
            <Button mode="contained" onPress={handleGenerateText} loading={loading} disabled={loading || (!input.trim() && !chiefComplaint.trim())}>
              Generate
            </Button>
          )}
        </Card.Actions>
        <Text variant="bodySmall" style={[styles.consentNotice, { color: theme.colors.onSurfaceVariant }]}>
          By generating, you confirm patient consent for AI processing of clinical data.
        </Text>
      </Card>

      {/* ─── Loading ─────────────────────────────────── */}
      {loading && (
        <View style={[styles.loadingContainer, { backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)' }]}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={{ marginTop: 15, color: theme.colors.onSurfaceVariant, fontSize: 16 }}>
            {loadingStep || 'Analyzing clinical data with AI...'}
          </Text>
        </View>
      )}

      {/* ─── Results ─────────────────────────────────── */}
      {result && !loading && (
        <View style={styles.resultsContainer}>
          {isDraft && (
            <Banner visible icon="pencil" actions={[]}>
              Review and edit each section below, then press "Save to Patient Record" to finalize.
            </Banner>
          )}

          {/* ─── Section-by-Section SOAP Cards ───────────── */}
          {Object.keys(draftSections).map((sectionKey) => {
            const formattedTitle = sectionKey.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
            return (
              <SoapSectionCard
                key={sectionKey}
                title={formattedTitle}
                emoji="📝"
                value={draftSections[sectionKey]}
                onChangeText={t => setDraftSections(p => ({ ...p, [sectionKey]: t }))}
                isEditing={!!editingSections[sectionKey]}
                onToggleEdit={() => toggleSectionEdit(sectionKey)}
              />
            );
          })}

          <ReviewCards result={result} />

          {/* ─── Save / Discard Actions ─────────────────── */}
          {isDraft && (
            <View style={styles.draftActions}>
              <Button 
                mode="outlined" 
                onPress={handleClear} 
                style={{ flex: 1, marginRight: 8 }}
                icon="close"
              >
                Discard
              </Button>
              <Button 
                mode="contained" 
                onPress={handleSaveDraft} 
                loading={savingDraft} 
                disabled={savingDraft}
                style={{ flex: 2 }}
                icon="content-save"
              >
                Save to Patient Record
              </Button>
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}

// ═══════════════════════════════════════════════════════════════
// ─── STYLES ──────────────────────────────────────────────────
// ═══════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },

  // Encounter type
  encounterTypeRow: {
    marginBottom: 14,
  },
  encounterTypeScroll: {
    gap: 8,
    paddingRight: 8,
  },
  encounterChip: {
    borderRadius: 20,
  },

  // Card
  card: {
    marginBottom: 20,
  },

  // Context
  contextChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 6,
    gap: 4,
  },
  contextDxChip: {
    height: 24,
  },

  // Chief complaint
  ccChipContainer: {
    marginBottom: 4,
  },
  ccChipScroll: {
    gap: 6,
    paddingVertical: 4,
  },
  ccChip: {
    borderRadius: 16,
  },

  // Vitals
  vitalsGrid: {
    gap: 8,
  },
  vitalsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  vitalField: {
    flex: 1,
  },
  vitalFieldBP: {
    flex: 1,
  },
  vitalLabel: {
    marginBottom: 4,
    fontWeight: '600',
  },
  vitalInput: {
    fontSize: 14,
  },
  bpRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  bpInput: {
    flex: 1,
    fontSize: 14,
  },
  bpSlash: {
    fontSize: 18,
    fontWeight: 'bold',
    marginHorizontal: 4,
  },
  bmiDisplay: {
    height: 42,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ccc',
  },

  // Quick phrases
  quickPhrasesLabel: {
    marginBottom: 6,
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  quickPhrasesScroll: {
    gap: 6,
    paddingBottom: 10,
  },
  quickPhraseChip: {
    borderRadius: 16,
  },

  // Notes input
  inputArea: {
    minHeight: 150,
  },

  // Actions
  actions: {
    justifyContent: 'flex-end',
    marginTop: 10,
  },
  consentNotice: {
    textAlign: 'center',
    marginTop: 10,
    fontStyle: 'italic',
  },

  // Recording
  recordingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },

  recordingText: {
    fontSize: 18,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },

  // Loading
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 40,
    padding: 20,
    borderRadius: 12,
  },

  // Results
  resultsContainer: {
    marginTop: 10,
  },
  resultCard: {
    marginBottom: 16,
  },
  draftActions: {
    flexDirection: 'row',
    marginTop: 10,
    marginBottom: 30,
  },
});
