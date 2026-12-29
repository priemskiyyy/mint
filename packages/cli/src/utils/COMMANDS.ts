import { attackYours } from "src/commands/attackYours";
import { checkLooks } from "src/commands/checkLooks";
import { createMany } from "src/commands/createMany";
import { explainId } from "src/commands/explainId";
import { renamePrefix } from "src/commands/renamePrefix";
import { scanText } from "src/commands/scanText";
import { stressProcesses } from "src/commands/stressProcesses";
import type { Command } from "src/types/Command";

/** Every command under its name. The help is made of these. */
export const COMMANDS = new Map<string, Command>([
  ["explain", explainId],
  ["scan", scanText],
  ["create", createMany],
  ["check", checkLooks],
  ["rename", renamePrefix],
  ["attack", attackYours],
  ["stress", stressProcesses],
]);
