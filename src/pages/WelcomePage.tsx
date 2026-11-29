import { Calendar, CheckCheck, Dumbbell, TrendingUp } from "lucide-react";

import { BrandLockup } from "@/components/branding/BrandLockup";
import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Screen } from "@/components/ui/Screen";
import { storeSlides } from "@/constants/copy";

interface WelcomePageProps {
  onNavigateAuth: (initialMode?: "register" | "login") => void;
}

const slideIconMap = {
  "barbell-outline": Dumbbell,
  "calendar-outline": Calendar,
  "checkmark-done-outline": CheckCheck,
  "trending-up-outline": TrendingUp
} as const;

export const WelcomePage = ({ onNavigateAuth }: WelcomePageProps) => (
  <Screen hasTabs={false} style={{ paddingTop: 20, gap: 20 }}>
    <div
      style={{
        borderRadius: 24,
        padding: 20,
        display: "flex",
        flexDirection: "column",
        gap: 20,
        border: "1px solid var(--border)",
        background: "linear-gradient(135deg, rgba(53, 214, 255, 0.16) 0%, rgba(20, 146, 255, 0.03) 100%)"
      }}
    >
      <BrandLockup
        center
        subtitle="Track Every Rep"
        caption="Never lose your progress. A clean gym companion built to guide, track, and motivate."
      />

      <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 4,
            padding: 16,
            borderRadius: 20,
            backgroundColor: "rgba(255, 255, 255, 0.04)"
          }}
        >
          <AppText variant="caption" color="var(--text-muted)">
            DAILY FOCUS
          </AppText>
          <AppText variant="section" weight="bold">
            Smart workout of the day
          </AppText>
        </div>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 4,
            padding: 16,
            borderRadius: 20,
            backgroundColor: "rgba(255, 255, 255, 0.04)"
          }}
        >
          <AppText variant="caption" color="var(--text-muted)">
            EXPERIENCE
          </AppText>
          <AppText variant="section" weight="bold">
            Fast logging with real momentum
          </AppText>
        </div>
      </div>
    </div>

    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      {storeSlides.map((slide) => {
        const Icon = slideIconMap[slide.icon];
        return (
          <Card key={slide.title} style={{ gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <div
                style={{
                  width: 40,
                  height: 40,
                  borderRadius: 20,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: "var(--accent-soft)",
                  flexShrink: 0
                }}
              >
                <Icon size={18} color="var(--accent)" />
              </div>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
                <AppText variant="section" weight="bold">
                  {slide.title}
                </AppText>
                <AppText color="var(--text-muted)">{slide.subtitle}</AppText>
              </div>
            </div>
            <AppText color="var(--text-muted)">{slide.body}</AppText>
          </Card>
        );
      })}
    </div>

    <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
      <Button label="Get Started" onPress={() => onNavigateAuth("register")} />
      <Button
        label="I Already Have an Account"
        onPress={() => onNavigateAuth("login")}
        variant="secondary"
      />
    </div>
  </Screen>
);
