import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { setToken } from './src/api';
import LoginScreen from './src/screens/LoginScreen';
import HomeScreen from './src/screens/HomeScreen';
import HistoryScreen from './src/screens/HistoryScreen';

export default function App() {
  const [user, setUser] = useState(null);
  const [tab, setTab] = useState('home');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    (async () => {
      const token = await AsyncStorage.getItem('token');
      const saved = await AsyncStorage.getItem('user');
      if (token && saved) {
        setToken(token);
        setUser(JSON.parse(saved));
      }
      setReady(true);
    })();
  }, []);

  const handleLogin = async (loggedIn) => {
    setToken(loggedIn.token);
    await AsyncStorage.setItem('token', loggedIn.token);
    await AsyncStorage.setItem('user', JSON.stringify(loggedIn));
    setUser(loggedIn);
    setTab('home');
  };

  const handleLogout = async () => {
    setToken(null);
    await AsyncStorage.multiRemove(['token', 'user']);
    setUser(null);
  };

  if (!ready) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#4f46e5" />
      </View>
    );
  }

  if (!user) {
    return (
      <>
        <StatusBar style="light" />
        <LoginScreen onLogin={handleLogin} />
      </>
    );
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <StatusBar style="dark" />
        <View style={styles.header}>
          <Text style={styles.headerTitle}>E-Cashier</Text>
          <Pressable onPress={handleLogout} hitSlop={8}>
            <Text style={styles.logout}>Logout</Text>
          </Pressable>
        </View>

        <View style={styles.body}>
          {tab === 'home' ? <HomeScreen user={user} /> : <HistoryScreen />}
        </View>

        <View style={styles.tabs}>
          <Tab label="Home" active={tab === 'home'} onPress={() => setTab('home')} />
          <Tab label="History" active={tab === 'history'} onPress={() => setTab('history')} />
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function Tab({ label, active, onPress }) {
  return (
    <Pressable style={styles.tab} onPress={onPress}>
      <Text style={[styles.tabText, active && styles.tabTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#f1f5f9' },
  safe: { flex: 1, backgroundColor: '#f1f5f9' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  headerTitle: { fontSize: 18, fontWeight: '800', color: '#4f46e5' },
  logout: { color: '#ef4444', fontWeight: '600' },
  body: { flex: 1 },
  tabs: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: '#e2e8f0',
  },
  tab: { flex: 1, alignItems: 'center', paddingVertical: 14 },
  tabText: { color: '#64748b', fontWeight: '600' },
  tabTextActive: { color: '#4f46e5', fontWeight: '800' },
});
