import React, { useState, useContext } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { TextInput, Button, Text, Banner, Card, useTheme } from 'react-native-paper';
import { loginUser, registerUser } from '../services/firebaseService';
import { ThemeContext } from '../contexts/ThemeContext';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const theme = useTheme();
  const { isDark } = useContext(ThemeContext);

  const handleLogin = async () => {
    if (!email || !password) {
      setErrorMsg('Please enter email and password.');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      await loginUser(email, password);
    } catch (err: any) {
      setErrorMsg(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    if (!email || !password) {
      setErrorMsg('Please enter email and password.');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      await registerUser(email, password);
    } catch (err: any) {
      setErrorMsg(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={[styles.container, { backgroundColor: isDark ? theme.colors.background : theme.colors.primary }]} 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.inner}>
        <Banner
          visible={!!errorMsg}
          actions={[{ label: 'Dismiss', onPress: () => setErrorMsg(null) }]}
          icon="alert"
        >
          {errorMsg}
        </Banner>
        
        <Text variant="headlineLarge" style={[styles.headerText, { color: isDark ? theme.colors.primary : theme.colors.onPrimary }]}>
          MPA Portal
        </Text>
        <Text variant="bodyLarge" style={[styles.subHeaderText, { color: isDark ? theme.colors.onSurfaceVariant : theme.colors.onPrimary }]}>
          Sign in to access your clinical records.
        </Text>

        <Card style={styles.card}>
          <Card.Content>
            <TextInput
              label="Email Address"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.input}
              disabled={loading}
            />
            <TextInput
              label="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              style={styles.input}
              disabled={loading}
            />
            <Button 
              mode="contained" 
              onPress={handleLogin} 
              loading={loading} 
              disabled={loading}
              style={styles.button}
            >
              Sign In
            </Button>
            <Button 
              mode="outlined" 
              onPress={handleRegister} 
              disabled={loading}
              style={styles.button}
            >
              Create Account
            </Button>
          </Card.Content>
        </Card>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  inner: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  headerText: {
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 5,
  },
  subHeaderText: {
    textAlign: 'center',
    marginBottom: 30,
  },
  card: {
    paddingVertical: 10,
  },
  input: {
    marginBottom: 15,
  },
  button: {
    marginTop: 10,
  }
});
