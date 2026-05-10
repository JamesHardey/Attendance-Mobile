import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { StudentStackParamList } from "../types";
import { StudentTabs } from "./StudentTabs";
import { DelegateScanScreen } from "../../screens/student/DelegateScanScreen";
import { ScannerScreen } from "../../screens/shared/ScannerScreen";
import { theme } from "../../theme/theme";

const Stack = createNativeStackNavigator<StudentStackParamList>();

export function StudentNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        headerTitleStyle: { fontFamily: theme.typography.fontFamilyBold, color: theme.colors.text },
      }}
    >
      <Stack.Screen name="StudentTabsRoot" component={StudentTabs as any} />
      <Stack.Screen name="DelegateScan" component={DelegateScanScreen} options={{ headerShown: true, title: "Delegate Scan" }} />
      <Stack.Screen name="Scanner" component={ScannerScreen} options={{ headerShown: true, title: "Scan Attendance", presentation: 'modal' }} />
    </Stack.Navigator>
  );
}
