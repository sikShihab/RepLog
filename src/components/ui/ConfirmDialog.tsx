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
        <Card tone="raised" glow={!destructive} style={{ gap: 20 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <AppText id="dialog-title" as="h2" variant="title" weight="bold">
              {title}
            </AppText>
            <AppText color="var(--text-muted)">{message}</AppText>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {destructive ? (
              <button
                type="button"
                onClick={onConfirm}
                className="sl-btn"
                style={{
                  backgroundColor: "var(--danger-soft)",
                  border: "1px solid rgba(248, 113, 113, 0.45)",
                  color: "var(--danger)"
                }}
              >
                <AppText variant="label" weight="bold" color="var(--danger)">
                  {confirmLabel}
                </AppText>
              </button>
            ) : (
              <Button label={confirmLabel} onPress={onConfirm} variant="primary" />
            )}
            {cancelLabel && onCancel ? (
              <Button label={cancelLabel} onPress={onCancel} variant="ghost" />
            ) : null}
          </div>
        </Card>
      </div>
    </div>
  );
};
