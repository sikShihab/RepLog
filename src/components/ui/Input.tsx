import { InputHTMLAttributes, useState } from "react";

import { AppText } from "@/components/ui/AppText";

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "onChange"> {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
}

export const Input = ({
  label,
  value,
  onChangeText,
  onFocus,
  onBlur,
  style,
  ...rest
}: InputProps) => {
  const [focused, setFocused] = useState(false);

  return (
    <label className="sl-input-wrap">
      <AppText variant="caption" weight="medium" color="var(--text-muted)">
        {label}
      </AppText>
      <div className={`sl-input-shell ${focused ? "sl-input-shell--focused" : ""}`}>
        <input
          {...rest}
          value={value}
          onChange={(e) => onChangeText(e.target.value)}
          className="sl-input"
          style={style}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
        />
      </div>
    </label>
  );
};
