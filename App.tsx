import React, { useState, useEffect, useContext } from 'react';
import { View, ActivityIndicator, useColorScheme, PanResponder } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Provider as PaperProvider, MD3LightTheme, MD3DarkTheme, Appbar, IconButton } from 'react-native-paper';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './src/services/firebaseService';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { ThemeContext } from './src/contexts/ThemeContext';

import LoginScreen from './src/screens/LoginScreen';
import DashboardScreen from './src/screens/DashboardScreen';
import HistoryScreen from './src/screens/HistoryScreen';
import PatientsScreen from './src/screens/PatientsScreen';
import PatientDetailScreen from './src/screens/PatientDetailScreen';
import AppointmentsScreen from './src/screens/AppointmentsScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import ResearchScreen from './src/screens/ResearchScreen';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const lightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#0A5C36',
    secondary: '#1ABC9C',
  },
};

const darkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#1ABC9C',
    secondary: '#0A5C36',
  },
};

function CustomNavigationBar({ navigation, back, route, options }: any) {
  const { isDark, toggleTheme } = useContext(ThemeContext);
  const theme = isDark ? darkTheme : lightTheme;

  return (
    <Appbar.Header style={{ backgroundColor: theme.colors.primary }}>
      {back ? <Appbar.BackAction onPress={navigation.goBack} color={theme.colors.onPrimary} /> : null}
      <Appbar.Content title={options.title || 'Medical Practice Assistant'} color={theme.colors.onPrimary} />
      <IconButton
        icon={isDark ? 'weather-sunny' : 'weather-night'}
        iconColor={theme.colors.onPrimary}
        onPress={toggleTheme}
      />
    </Appbar.Header>
  );
}

// ─── Dashboard + History Stack ────────────────────────────────
function AppointmentsStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        header: (props) => <CustomNavigationBar {...props} />,
      }}
    >
      <Stack.Screen name="AppointmentsMain" component={AppointmentsScreen} options={{ title: 'Appointments' }} />
    </Stack.Navigator>
  );
}

function DashboardStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        header: (props) => <CustomNavigationBar {...props} />,
      }}
    >
      <Stack.Screen name="DashboardMain" component={DashboardScreen} options={{ title: 'MPA Dashboard' }} />
      <Stack.Screen name="History" component={HistoryScreen} options={{ title: 'Clinical History' }} />
    </Stack.Navigator>
  );
}

// ─── Patients Stack (list → detail) ──────────────────────────
function PatientsStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        header: (props) => <CustomNavigationBar {...props} />,
      }}
    >
      <Stack.Screen name="PatientsList" component={PatientsScreen} options={{ title: 'Patients' }} />
      <Stack.Screen name="PatientDetail" component={PatientDetailScreen} options={{ title: 'Patient Chart' }} />
    </Stack.Navigator>
  );
}

// ─── Settings Stack ──────────────────────────────────────────
function SettingsStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        header: (props) => <CustomNavigationBar {...props} />,
      }}
    >
      <Stack.Screen name="SettingsMain" component={SettingsScreen} options={{ title: 'Settings' }} />
    </Stack.Navigator>
  );
}

// ─── Research Stack ──────────────────────────────────────────
function ResearchStack() {
  return (
    <Stack.Navigator
      screenOptions={{
        header: (props) => <CustomNavigationBar {...props} />,
      }}
    >
      <Stack.Screen name="ResearchMain" component={ResearchScreen} options={{ title: 'Research' }} />
    </Stack.Navigator>
  );
}

// ─── Main Tab Navigator ──────────────────────────────────────
function MainTabs() {
  const { isDark } = useContext(ThemeContext);
  const theme = isDark ? darkTheme : lightTheme;

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.onSurfaceVariant,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.surfaceVariant,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
      }}
    >
      <Tab.Screen
        name="Dashboard"
        component={DashboardStack}
        options={{
          tabBarLabel: 'Dashboard',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="stethoscope" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Appointments"
        component={AppointmentsStack}
        options={{
          tabBarLabel: 'Appointments',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="calendar" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Patients"
        component={PatientsStack}
        options={{
          tabBarLabel: 'Patients',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="account-group" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Settings"
        component={SettingsStack}
        options={{
          tabBarLabel: 'Settings',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="cog" color={color} size={size} />
          ),
        }}
      />
      <Tab.Screen
        name="Research"
        component={ResearchStack}
        options={{
          tabBarLabel: 'Research',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="flask" color={color} size={size} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

import { logoutUser } from './src/services/firebaseService';

// ... 

export default function App() {
  const colorScheme = useColorScheme();
  const [isDark, setIsDark] = useState(colorScheme === 'dark');
  const [initializing, setInitializing] = useState(true);
  const [user, setUser] = useState<any>(null);

  // --- Session Timeout Logic ---
  const TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
  const timerRef = React.useRef<NodeJS.Timeout | null>(null);

  const resetTimer = React.useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (user) {
      timerRef.current = setTimeout(() => {
        logoutUser().catch(err => console.log('Logout error', err));
      }, TIMEOUT_MS);
    }
  }, [user]);

  useEffect(() => {
    resetTimer();
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [resetTimer]);

  const panResponder = React.useRef(
    PanResponder.create({
      onStartShouldSetPanResponderCapture: () => {
        resetTimer();
        return false; // Do not block child touches
      },
      onPanResponderTerminationRequest: () => true,
      onShouldBlockNativeResponder: () => false,
    })
  ).current;

  useEffect(() => {
    // Safety timeout: if Firebase auth never responds (e.g. bad config),
    // stop the spinner and show the login screen after 5 seconds.
    const timeout = setTimeout(() => {
      setInitializing(false);
    }, 5000);

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      clearTimeout(timeout);
      setUser(currentUser);
      setInitializing(false);
    });

    return () => {
      clearTimeout(timeout);
      unsubscribe();
    };
  }, []);

  const toggleTheme = () => setIsDark(!isDark);
  const theme = isDark ? darkTheme : lightTheme;

  if (initializing) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: theme.colors.background }}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }} {...panResponder.panHandlers}>
      <ThemeContext.Provider value={{ isDark, toggleTheme }}>
        <PaperProvider theme={theme}>
          <NavigationContainer theme={theme as any}>
            {user ? (
              <MainTabs />
            ) : (
              <Stack.Navigator screenOptions={{ headerShown: false }}>
                <Stack.Screen name="Login" component={LoginScreen} />
              </Stack.Navigator>
            )}
          </NavigationContainer>
        </PaperProvider>
      </ThemeContext.Provider>
    </View>
  );
}
