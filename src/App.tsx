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
  const [workoutInitialMode, setWorkoutInitialMode] = useState<"strength" | "run">("strength");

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
    <TabShell
      activeTab={activeTab}
      onSelectTab={(tab) => {
        if (tab === "workout") setWorkoutInitialMode("strength");
        setActiveTab(tab);
      }}
    >
      {activeTab === "home" ? (
        <HomePage
          onGoToWorkout={() => {
            setWorkoutInitialMode("strength");
            setActiveTab("workout");
          }}
          onGoToRunSession={() => {
            setWorkoutInitialMode("run");
            setActiveTab("workout");
          }}
          onGoToMeals={() => setActiveTab("meals")}
          onGoToProfile={() => setActiveTab("profile")}
          onOpenPlanSetup={() => setReconfiguringPlan(true)}
        />
      ) : null}
      {activeTab === "workout" ? (
        <WorkoutPage
          initialMode={workoutInitialMode}
          onGoToProgress={() => setActiveTab("progress")}
        />
      ) : null}
      {activeTab === "meals" ? <MealsPage /> : null}
      {activeTab === "progress" ? (
        <ProgressPage
          onGoToWorkout={() => {
            setWorkoutInitialMode("strength");
            setActiveTab("workout");
          }}
        />
      ) : null}
      {activeTab === "profile" ? (
        <ProfilePage onOpenPlanSetup={() => setReconfiguringPlan(true)} />
      ) : null}
    </TabShell>
  );
};

export default function App() {
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  useEffect(() => {
    const handler = () => setQuotaExceeded(true);
    window.addEventListener("gmp-quota-exceeded", handler);
    return () => window.removeEventListener("gmp-quota-exceeded", handler);
  }, []);

  return (
    <ErrorBoundary>
      {quotaExceeded ? (
        <div
          role="alert"
          style={{
            position: "sticky",
            top: 0,
            zIndex: 1000,
            padding: "8px 16px",
            backgroundColor: "#FEF3C7",
            borderBottom: "1px solid #F59E0B",
            color: "#78350F",
            fontSize: 13,
            textAlign: "center"
          }}
        >
          Google Maps Platform quota reached for this preview. Please try again later or{" "}
          <a
            href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: "#92400E", textDecoration: "underline", fontWeight: 700 }}
          >
            configure your own Google Cloud API key
          </a>
          .
        </div>
      ) : null}
      <AppProvider>
        <AppContent />
      </AppProvider>
    </ErrorBoundary>
  );
}

