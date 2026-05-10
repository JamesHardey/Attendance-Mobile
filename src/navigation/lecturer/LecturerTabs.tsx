import React from "react";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "../../theme/theme";
import { LecturerHomeScreen } from "../../screens/lecturer/LecturerHomeScreen";
import { DelegateScreen } from "../../screens/lecturer/DelegateScreen";
import { LecturerStackParamList } from "../types";

const Tab = createBottomTabNavigator<LecturerStackParamList>();

export function LecturerTabs() {
  const insets = useSafeAreaInsets();
  
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: true,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.textMuted,
        tabBarStyle: {
          backgroundColor: theme.colors.surface,
          borderTopColor: theme.colors.border,
          height: 60 + Math.max(insets.bottom, 0),
          paddingBottom: Math.max(insets.bottom, 8),
          paddingTop: 8,
        },
        tabBarLabelStyle: {
          fontFamily: theme.typography.fontFamilyMedium,
        },
        headerStyle: {
          backgroundColor: theme.colors.surface,
        },
        headerTitleStyle: {
          fontFamily: theme.typography.fontFamilyBold,
          color: theme.colors.text,
        },
      }}
    >
      <Tab.Screen
        name="LecturerHome"
        component={LecturerHomeScreen}
        options={{
          title: "Courses",
          tabBarIcon: ({ color, size }) => <Ionicons name="library-outline" size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Delegate"
        component={DelegateScreen}
        options={{
          title: "Delegation",
          tabBarIcon: ({ color, size }) => <Ionicons name="people-outline" size={size} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
}
