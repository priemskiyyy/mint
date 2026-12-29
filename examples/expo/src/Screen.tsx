import * as Crypto from "expo-crypto";
import { check } from "mint-everywhere-tests";
import { useEffect, useState } from "react";
import {
  Button,
  Platform,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { ids } from "src/ids";

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: "white" },
  content: { padding: 16, paddingTop: 72, gap: 6 },
  line: { fontSize: 13, color: "black" },
  wrong: { fontSize: 13, color: "#b00020", fontWeight: "bold" },
});

const run = async () => {
  const start = Date.now();

  const lines = await check({ random: Crypto.getRandomValues, runs: 20_000 });
  const seconds = ((Date.now() - start) / 1000).toFixed(1);
  const engine = "HermesInternal" in globalThis ? "Hermes" : "no Hermes";

  return [
    `    ${Platform.OS} ${Platform.Version}, ${engine}, asked in ${seconds} s`,
    `    an ID of this phone: ${ids.folder.create()}`,
    ...lines,
  ];
};

const ask = async () => {
  try {
    return await run();
  } catch (error) {
    return [`NO nothing could be asked: ${String(error)}`];
  }
};

const show = async (setLines: (lines: string[]) => void) => {
  const lines = await ask();

  setLines(lines);
  // For who reads the log of the phone from a computer.
  console.info(lines.join("\n"));
};

const getStyle = (line: string) => {
  if (line.startsWith("NO")) {
    return styles.wrong;
  }

  return styles.line;
};

/** What `tests/everywhere` says about this phone. The button sends it to whoever has to know. */
export const Screen: React.FunctionComponent = () => {
  const [lines, setLines] = useState(["Asking. A slow phone needs a while."]);

  useEffect(() => {
    // After the first picture, because the phone answers nobody while it works.
    const timer = setTimeout(() => {
      show(setLines).catch(console.error);
    }, 100);

    return () => clearTimeout(timer);
  }, []);

  return (
    <View style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content}>
        {lines.map((line) => (
          <Text key={line} selectable style={getStyle(line)}>
            {line}
          </Text>
        ))}
        <Button
          title="Share the lines"
          onPress={() => {
            Share.share({ message: lines.join("\n") }).catch(
              (error: unknown) => {
                setLines([...lines, `    Nobody got them: ${String(error)}`]);
              },
            );
          }}
        />
      </ScrollView>
    </View>
  );
};
