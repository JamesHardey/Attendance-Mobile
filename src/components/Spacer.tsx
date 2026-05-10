import { View } from "react-native";

type SpacerProps = {
  size?: number;
  direction?: "vertical" | "horizontal";
};

export const Spacer = ({ size = 10, direction = "vertical" }: SpacerProps) => {
  return (
    <View
      style={direction === "vertical" ? { height: size } : { width: size }}
    />
  );
};
