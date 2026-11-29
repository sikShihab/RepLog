import { useEffect, useState } from "react";

import { AppTab, TabShell } from "@/components/layout/TabShell";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { Screen } from "@/components/ui/Screen";
import { SkeletonBlock } from "@/components/ui/SkeletonBlock";
import { AppProvider } from "@/context/AppProvider";
import { useApp } from "@/hooks/useApp";
import { HomePage } from "@/pages/HomePage";
import { MealsPage } from "@/pages/MealsPage";
import { OnboardingPage } from "@/pages/OnboardingPage";
import { ProfilePage } from "@/pages/ProfilePage";
import { ProgressPage } from "@/pages/ProgressPage";
import { WelcomePage } from "@/pages/WelcomePage";
import { WorkoutPage } from "@/pages/WorkoutPage";

const parseHashTab = (): AppTab | null => {
  const hash = window.location.hash.replace(/^#\/?/, "");
  if (
    hash === "home" ||
    hash === "workout" ||
    hash === "meals" ||
    hash === "progress" ||
    hash === "profile"
  ) {
    return hash;
  }
  return null;
};

const AppContent = () => {
  const { initializing, user, profile } = useApp();
  const [activeTab, setActiveTab] = useState<AppTab>(() => parseHashTab() ?? "home");
  const [reconfiguringPlan, setReconfiguringPlan] = useState(false);

  useEffect(() => {
    const onHashChange = () => {
      const nextTab = parseHashTab();
      if (nextTab) setActiveTab(nextTab);
    };

    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    if (initializing) return;
    if (!user) {
      window.location.hash = "#/welcome";
      return;
    }
    if (!profile?.onboardingCompleted || reconfiguringPlan) {
      window.location.hash = "#/onboarding";
      return;
    }
    window.location.hash = `#/${activeTab}`;
  }, [initializing, user, profile?.onboardingCompleted, reconfiguringPlan, activeTab]);

  if (initializing) {
    return (
      <div className="app-shell">
        <main className="app-main">
          <Screen>
            <SkeletonBlock height={120} />
            <SkeletonBlock height={220} />
            <SkeletonBlock height={120} />
          </Screen>
        </main>
      </div>
    );
  }

  if (!user) {
    return <WelcomePage />;
  }

  if (!profile?.onboardingCompleted) {
    return <OnboardingPage mode="onboarding" onComplete={() => setActiveTab("home")} />;
  }

  if (reconfiguringPlan) {
    return (
      <OnboardingPage
        mode="reconfigure"
        onCancel={() => setReconfiguringPlan(false)}
        onComplete={() => {
          setReconfiguringPlan(false);
          setActiveTab("home");
        }}
      />
    );
  }

  return (
    <TabShell activeTab={activeTab} onSelectTab={setActiveTab}>
      {activeTab === "home" ? (
        <HomePage
          onGoToWorkout={() => setActiveTab("workout")}
          onGoToMeals={() => setActiveTab("meals")}
          onOpenPlanSetup={() => setReconfiguringPlan(true)}
        />
      ) : null}
      {activeTab === "workout" ? (
        <WorkoutPage onGoToProgress={() => setActiveTab("progress")} />
      ) : null}
      {activeTab === "meals" ? <MealsPage /> : null}
      {activeTab === "progress" ? (
        <ProgressPage onGoToWorkout={() => setActiveTab("workout")} />
      ) : null}
      {activeTab === "profile" ? (
        <ProfilePage onOpenPlanSetup={() => setReconfiguringPlan(true)} />
      ) : null}
    </TabShell>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <AppContent />
      </AppProvider>
    </ErrorBoundary>
  );
}
