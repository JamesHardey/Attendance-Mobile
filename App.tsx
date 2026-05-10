import React from "react";
import { StatusBar } from "expo-status-bar";
import { AppProviders } from "./src/app/providers/AppProviders";
import { RootNavigator } from "./src/navigation/RootNavigator";
import { SafeAreaProvider } from "react-native-safe-area-context";

export default function App() {
  return (
    // <SafeAreaProvider>
    <AppProviders>
      <StatusBar style="auto" />
      <RootNavigator />
    </AppProviders>
    // </SafeAreaProvider>
  );
}
