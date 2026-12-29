import type { IdColumn } from "@priemskiyyy/mint-drizzle/tools";
import type { Io } from "src/types/Io";
import type { LooseKind } from "src/types/LooseKind";
import { CommandError } from "src/utils/CommandError";
import { loadModule } from "src/utils/loadModule";

const loadTools = async () => {
  try {
    return await import("@priemskiyyy/mint-drizzle/tools");
  } catch (error) {
    throw new Error(
      "--schema reads tables with @priemskiyyy/mint-drizzle, and that is not installed. Name the columns yourself, with --column users.id.",
      { cause: error },
    );
  }
};

/** The columns of a kind out of the tables of Drizzle, and each before the one that it points to: a key is what others point to. */
export const listPlaces = async (
  file: string,
  { create }: LooseKind,
  io: Io,
): Promise<IdColumn[]> => {
  const { listColumns } = await loadTools();
  const columns = listColumns(await loadModule(file, io));

  if (columns.length === 0) {
    throw new CommandError(
      `${file} exports no table with a column of Mint. They are made with \`key(ids.user)\` and \`column(ids.user)\`.`,
    );
  }

  // It asks the column and not its name, because a column can hold one of several kinds.
  const id = create?.();

  return columns
    .filter(({ kind }) => kind.is(id))
    .toSorted((one, other) => Number(one.isKey) - Number(other.isKey));
};
