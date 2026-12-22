import cloud, { LiveUpdates } from "./cloud.mjs";
import chimeBytes from "./qa-apukaveri-chime.mp3";

export { LiveUpdates };

export default {
  fetch(request, env, ctx) {
    return cloud.fetch(request, { ...env, CALLS_CHIME_BYTES: chimeBytes }, ctx);
  },
  scheduled(event, env, ctx) {
    return cloud.scheduled(event, env, ctx);
  }
};
