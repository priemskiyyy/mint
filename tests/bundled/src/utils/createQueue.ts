import type { Job } from "src/types/Job";
import { ids } from "src/utils/ids";

/** What it returns is left to TypeScript, so that the declarations have to name what Mint returns. */
export const createQueue = () => {
  const jobs = new Map<string, Job>();

  return {
    add: (folder: string) => {
      const job = { id: ids.job.create(), folder };

      jobs.set(job.id, job);

      return job;
    },
    find: (id: unknown) => {
      const parsed = ids.job.parse(id);

      if (parsed.status === "invalid") {
        return undefined;
      }

      return jobs.get(parsed.id);
    },
    parse: ids.job.parse,
  };
};
