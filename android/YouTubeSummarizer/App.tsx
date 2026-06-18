import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { LandingPage } from './src/screens/LandingPage';

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <LandingPage />
    </SafeAreaProvider>
  );
}
