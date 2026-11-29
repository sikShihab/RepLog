import { useEffect, useState } from "react";

import { AppTab, TabShell } from "@/components/layout/TabShell";
import { Screen } from "@/components/ui/Screen";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import { AppProvider } from "@/context/AppProvider";
import { useApp } from "@/hooks/useApp";
import { AuthPage } from "@/pages/AuthPage";
import { HomePage } from "@/pages/HomePage";
import { OnboardingPage } from "@/pages/OnboardingPage";
import { ProfilePage } from "@/pages/ProfilePage";
import { ProgressPage } from "@/pages/ProgressPage";
import { WelcomePage } from "@/pages/WelcomePage";
import { WorkoutPage } from "@/pages/WorkoutPage";

type PublicRoute = "welcome" | "auth";

const AppContent = () => {
  const { initializing, user, profile } = useApp();
  const [publicRoute, setPublicRoute] = useState<PublicRoute>("welcome");
  const [authMode, setAuthMode] = useState<"register" | "login">("register");
  const [activeTab, setActiveTab] = useState<AppTab>("home");

  useEffect(() => {
    if (!user) {
      setActiveTab("home");
    }
  }, [user]);

  if (initializing) {
    return (
      <Screen hasTabs={false}>
        <SkeletonBlock height={140} />
        <SkeletonBlock height={220} />
        <SkeletonBlock height={96} />
      </Screen>
    );
  }

  if (!user) {
    if (publicRoute === "auth") {
      return (
        <AuthPage
          initialMode={authMode}
          onSignedIn={() => setActiveTab("home")}
          onSignedUp={() => setPublicRoute("welcome")}
        />
      );
    }

    return (
      <WelcomePage
        onNavigateAuth={(mode = "register") => {
          setAuthMode(mode);
          setPublicRoute("auth");
        }}
      />
    );
  }

  if (!profile?.onboardingCompleted) {
    return <OnboardingPage onComplete={() => setActiveTab("home")} />;
  }

  return (
    <TabShell activeTab={activeTab} onSelectTab={setActiveTab}>
      {activeTab === "home" ? <HomePage onGoToWorkout={() => setActiveTab("workout")} /> : null}
      {activeTab === "workout" ? (
        <WorkoutPage onGoToProgress={() => setActiveTab("progress")} />
      ) : null}
      {activeTab === "progress" ? (
        <ProgressPage onGoToWorkout={() => setActiveTab("workout")} />
      ) : null}
      {activeTab === "profile" ? (
        <ProfilePage onLoggedOut={() => setPublicRoute("welcome")} />
      ) : null}
    </TabShell>
  );
};

export default function App() {
  return (
    <AppProvider>
      <div className="app-viewport">
        <main className="app-frame">
          <AppContent />
        </main>
      </div>
    </AppProvider>
  );
}
