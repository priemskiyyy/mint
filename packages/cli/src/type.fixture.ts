import { createFakeIo } from "src/createFakeIo.fixture";
import { runCli } from "src/utils/runCli";

/** Types a line behind `mint`, and gives back all that comes out of it. Words are divided by blanks, so none can have one. */
export const type = async (
  line: string,
  given: Parameters<typeof createFakeIo>[0] = {},
) => {
  const { io, out, err, files } = createFakeIo(given);
  const words = line.split(" ").filter((word) => word !== "");
  const code = await runCli(words, io);

  return { code, out: out.join("\n"), err: err.join("\n"), files };
};
