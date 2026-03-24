import { Text, TextProps, TextStyle } from "react-native";

import { colors } from "@/theme";

type Variant = "display" | "title" | "body" | "caption" | "label" | "section";
type Weight = "light" | "medium" | "bold";

interface AppTextProps extends TextProps {
  variant?: Variant;
  weight?: Weight;
  color?: string;
}

const variantStyles: Record<Variant, TextStyle> = {
  display: {
    fontSize: 34,
    lineHeight: 40,
    letterSpacing: -0.8
  },
  title: {
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.4
  },
  section: {
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.2
  },
  body: {
    fontSize: 16,
    lineHeight: 24
  },
  label: {
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: 0.1
  },
  caption: {
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0.4,
    textTransform: "none"
  }
};

const weightFamilies: Record<Weight, TextStyle> = {
  light: { fontFamily: "Manrope_300Light" },
  medium: { fontFamily: "Manrope_500Medium" },
  bold: { fontFamily: "Manrope_700Bold" }
};

export const AppText = ({
  children,
  style,
  variant = "body",
  weight = "medium",
  color = colors.text,
  ...rest
}: AppTextProps) => (
  <Text {...rest} style={[variantStyles[variant], weightFamilies[weight], { color }, style]}>
    {children}
  </Text>
);
