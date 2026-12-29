import { MintError } from "src/errors/MintError";
import { expect, test } from "vitest";

test("it says who speaks, and has a code for the program", () => {
  const error = new MintError("no random", "there is none.");

  expect(error).toBeInstanceOf(Error);
  expect(error.name).toBe("MintError");
  expect(error.message).toBe("Mint: there is none.");
  expect(error.code).toBe("no random");
});
