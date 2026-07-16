import AsyncStorage from '@react-native-async-storage/async-storage';

const SETTINGS_KEY = '@practice_settings';

export interface PracticeSettings {
  doctorName: string;
  practiceName: string;
  practiceAddress: string;
  contactNumber: string;
  email: string;
  registrationNumber: string;
}

const DEFAULT_SETTINGS: PracticeSettings = {
  doctorName: '',
  practiceName: 'Medical Practice Assistant',
  practiceAddress: '',
  contactNumber: '',
  email: '',
  registrationNumber: '',
};

export async function saveSettings(settings: PracticeSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    console.error('Failed to save settings:', error);
    throw error;
  }
}

export async function loadSettings(): Promise<PracticeSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_KEY);
    if (raw) {
      return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
    }
    return DEFAULT_SETTINGS;
  } catch (error) {
    console.error('Failed to load settings:', error);
    return DEFAULT_SETTINGS;
  }
}
