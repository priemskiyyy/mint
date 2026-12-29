import { check } from "src/check";

// A Worker has no clock while it computes, and no random numbers before the first request.
export default {
  fetch: async () => new Response((await check()).join("\n")),
};
