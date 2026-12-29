import type { ExpoConfig } from "expo/config";

const config: ExpoConfig = {
  name: "Mint",
  slug: "mint-example",
  version: "0.1.0",
  platforms: ["ios", "android"],
  userInterfaceStyle: "light",
  ios: { bundleIdentifier: "dev.mint.example" },
  android: { package: "dev.mint.example" },
};

export default config;
