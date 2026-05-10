import React, { useEffect } from "react";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { useAuthStore } from "../store/authStore";
import { AuthStackParamList } from "./types";
import { LoginScreen } from "../screens/auth/LoginScreen";
import { LecturerNavigator } from "./lecturer/LecturerNavigator";
import { StudentNavigator } from "./student/StudentNavigator";
import { View, ActivityIndicator } from "react-native";
import { theme } from "../theme/theme";

const AuthStack = createNativeStackNavigator<AuthStackParamList>();

export function RootNavigator() {
  const { session, profile, isBootstrapping, bootstrap } = useAuthStore();

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  if (isBootstrapping || (session && !profile)) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: theme.colors.bg,
        }}
      >
        <ActivityIndicator color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {!session ? (
        <AuthStack.Navigator>
          <AuthStack.Screen
            name="Login"
            component={LoginScreen}
            options={{
              title: "Sign In",
              headerTitleStyle: {
                fontFamily: theme.typography.fontFamilyMedium,
                color: theme.colors.text,
              },
            }}
          />
        </AuthStack.Navigator>
      ) : profile?.role === "lecturer" ? (
        <LecturerNavigator />
      ) : (
        <StudentNavigator />
      )}
    </NavigationContainer>
  );
}
