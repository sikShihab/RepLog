import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { StyleSheet, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";

import { AppText } from "@/components/ui/AppText";
import { colors, gradients, radii, spacing } from "@/theme";

interface BrandTabIconProps {
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  size: number;
  focused: boolean;
  label: string;
}

const BrandTabIcon = ({ icon, color, size, focused, label }: BrandTabIconProps) => {
  if (focused) {
    return (
      <LinearGradient colors={gradients.buttonSoft} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.activeWrap}>
        <Ionicons color={colors.accent} name={icon} size={size} />
        <AppText variant="caption" weight="bold" color={colors.accent}>
          {label}
        </AppText>
      </LinearGradient>
    );
  }

  return (
    <View style={styles.inactiveWrap}>
      <Ionicons color={color} name={icon} size={size} />
      <AppText variant="caption" weight="bold" color={colors.textFaint}>
        {label}
      </AppText>
    </View>
  );
};

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        lazy: true,
        tabBarShowLabel: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textFaint,
        tabBarStyle: {
          backgroundColor: "rgba(12, 13, 19, 0.96)",
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 92,
          paddingTop: 10,
          paddingBottom: 16,
          paddingHorizontal: spacing.sm,
          position: "absolute"
        },
        tabBarItemStyle: {
          justifyContent: "center"
        }
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size, focused }) => (
            <BrandTabIcon color={color} focused={focused} icon="home" label="Home" size={size} />
          )
        }}
      />
      <Tabs.Screen
        name="workout"
        options={{
          title: "Workout",
          tabBarIcon: ({ color, size, focused }) => (
            <BrandTabIcon color={color} focused={focused} icon="barbell" label="Workout" size={size} />
          )
        }}
      />
      <Tabs.Screen
        name="progress"
        options={{
          title: "Progress",
          tabBarIcon: ({ color, size, focused }) => (
            <BrandTabIcon color={color} focused={focused} icon="stats-chart" label="Progress" size={size} />
          )
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size, focused }) => (
            <BrandTabIcon color={color} focused={focused} icon="person" label="Profile" size={size} />
          )
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  activeWrap: {
    minWidth: 88,
    minHeight: 54,
    paddingHorizontal: 14,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    borderWidth: 1,
    borderColor: "rgba(56, 189, 248, 0.18)",
    overflow: "hidden"
  },
  inactiveWrap: {
    minWidth: 72,
    minHeight: 52,
    alignItems: "center",
    justifyContent: "center",
    gap: 2
  }
});
