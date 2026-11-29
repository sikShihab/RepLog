import { AppText } from "@/components/ui/AppText";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel?: () => void;
}

export const ConfirmDialog = ({
  visible,
  title,
  message,
  confirmLabel = "OK",
  cancelLabel,
  destructive = false,
  onConfirm,
  onCancel
}: ConfirmDialogProps) => {
  if (!visible) {
    return null;
  }

  return (
    <div className="sl-modal-overlay" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
      <div className="sl-modal-inner">
        <Card tone="raised" glow style={{ gap: 20 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <AppText id="dialog-title" as="h2" variant="title" weight="bold">
              {title}
            </AppText>
            <AppText color="var(--text-muted)">{message}</AppText>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <Button
              label={confirmLabel}
              onPress={onConfirm}
              variant={destructive ? "secondary" : "primary"}
              style={destructive ? { borderColor: "var(--danger)", color: "var(--danger)" } : undefined}
            />
            {cancelLabel && onCancel ? (
              <Button label={cancelLabel} onPress={onCancel} variant="ghost" />
            ) : null}
          </div>
        </Card>
      </div>
    </div>
  );
};
