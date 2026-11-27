import {
  AdminPanel,
  onClientEvent,
  registerExport,
  stress,
} from "@aicore8/lib/server";
import { oneArg, readFinite } from "@aicore8/lib/shared";
import { EVENTS, readSettings } from "common/hud";
import { hudSchema } from "./schema";

/**
 * Stress rules: ai-core keeps the value with the other needs (metadata `stress`) while ai-hud is its stress HUD;
 * ai-hud adds what the client reports (speed, shots) through lib `stress` and tells ai-core how fast stress fades.
 */
const panel = new AdminPanel(hudSchema);
/** Panel settings, kept current by the panel. */
const settings = panel.view("settings", readSettings);

onClientEvent(
  EVENTS.stress,
  {
    args: oneArg((v) => {
      const amount = readFinite(v);
      return amount !== null && amount > 0 && amount <= 5 ? amount : null;
    }),
    rate: { count: 2, windowMs: 1000 },
  },
  (source, amount) => void stress.gain(source, amount),
);

/**
 * QB scripts' stress calls (qb-hud's net events: qb-weapons on shooting, consumables, drugs) while ai-hud keeps stress;
 * with another HUD running, that HUD answers them. The client names the amount, as with qb-hud, so it is capped and
 * rated.
 */
const qbAmount = oneArg((v) => {
  const amount = readFinite(v);
  return amount !== null && amount > 0 ? Math.min(amount, 100) : null;
});
const QB_RATE = { count: 5, windowMs: 1000 };
const keepsStress = () => stress.provider() === GetCurrentResourceName();
onClientEvent(
  "hud:server:GainStress",
  { args: qbAmount, rate: QB_RATE },
  (source, amount) => void (keepsStress() && stress.gain(source, amount)),
);
onClientEvent(
  "hud:server:RelieveStress",
  { args: qbAmount, rate: QB_RATE },
  (source, amount) => void (keepsStress() && stress.relieve(source, amount)),
);

// ai-core's needs pass asks once a second while ai-hud keeps stress.
registerExport("GetStressRelief", () => settings.value.stressRelief);
