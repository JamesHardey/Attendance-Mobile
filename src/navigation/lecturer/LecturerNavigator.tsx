import React from "react";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { LecturerStackParamList } from "../types";
import { LecturerTabs } from "./LecturerTabs";
import { CourseSessionsScreen } from "../../screens/lecturer/CourseSessionsScreen";
import { ActiveSessionScreen } from "../../screens/lecturer/ActiveSessionScreen";
import { ScannerScreen } from "../../screens/shared/ScannerScreen";
import { theme } from "../../theme/theme";

const Stack = createNativeStackNavigator<LecturerStackParamList>();

export function LecturerNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        headerTitleStyle: { fontFamily: theme.typography.fontFamilyBold, color: theme.colors.text },
      }}
    >
      <Stack.Screen name="LecturerTabsRoot" component={LecturerTabs as any} />
      <Stack.Screen name="CourseSessions" component={CourseSessionsScreen} options={{ headerShown: true, title: "Sessions" }} />
      <Stack.Screen name="ActiveSession" component={ActiveSessionScreen} options={{ headerShown: true, title: "Session Details" }} />
      <Stack.Screen name="Scanner" component={ScannerScreen} options={{ headerShown: true, title: "Scan Student", presentation: 'modal' }} />
    </Stack.Navigator>
  );
}
