import { Redirect } from "expo-router";

import { Screen } from "@/components/ui/Screen";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import { useApp } from "@/hooks/useApp";

export default function IndexScreen() {
  const { initializing, user, profile } = useApp();

  if (initializing) {
    return (
      <Screen>
        <SkeletonBlock height={140} />
        <SkeletonBlock height={220} />
        <SkeletonBlock height={96} />
      </Screen>
    );
  }

  if (!user) {
    return <Redirect href="/(public)/welcome" />;
  }

  if (!profile?.onboardingCompleted) {
    return <Redirect href="/(public)/onboarding" />;
  }

  return <Redirect href="/(app)/(tabs)/home" />;
}