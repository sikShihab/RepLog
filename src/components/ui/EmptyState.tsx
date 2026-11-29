import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";

interface EmptyStateProps {
  title: string;
  body: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState = ({ title, body, actionLabel, onAction }: EmptyStateProps) => (
  <div
    style={{
      padding: "32px 0",
      gap: 20,
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      textAlign: "center"
    }}
  >
    <AppText variant="title" weight="bold" style={{ maxWidth: 320 }}>
      {title}
    </AppText>
    <AppText color="var(--text-muted)" style={{ maxWidth: 320 }}>
      {body}
    </AppText>
    {actionLabel && onAction ? (
      <div style={{ width: "100%", maxWidth: 260 }}>
        <Button label={actionLabel} onPress={onAction} />
      </div>
    ) : null}
  </div>
);
