import { app, powerSaveBlocker, powerMonitor } from "electron";

const log = console;

class PowerManager {
  constructor() {
    this.blockerId = null;
    this.mode = "none";
    this.userEnabled = true;
    this.billingActive = false;
    this.syncActive = false;
    this.onModeChange = null;
  }
  init() {
    powerMonitor.on("on-battery", () => this.evaluate());
    powerMonitor.on("on-ac", () => this.evaluate());
    app.on("before-quit", () => this.cleanup());
    this.evaluate();
  }
  setBilling(v) {
    this.billingActive = v;
    this.evaluate();
  }
  setSync(v) {
    this.syncActive = v;
    this.evaluate();
  }
  toggle() {
    this.userEnabled = !this.userEnabled;
    this.evaluate();
  }
  desiredMode() {
    if (!this.userEnabled) return "none";
    const onBattery = powerMonitor.isOnBatteryPower();
    if (this.billingActive) return "prevent-display-sleep";
    if (this.syncActive) return onBattery ? "none" : "prevent-app-suspension";
    return "none";
  }
  evaluate() {
    const next = this.desiredMode();
    if (next === this.mode) return;
    this.stop();
    if (next !== "none") {
      this.blockerId = powerSaveBlocker.start(next);
      this.mode = next;
      log.log("Power mode:", next);
    } else {
      this.mode = "none";
      log.log("Power mode disabled");
    }
    if (this.onModeChange) this.onModeChange();
  }
  stop() {
    if (this.blockerId && powerSaveBlocker.isStarted(this.blockerId)) {
      powerSaveBlocker.stop(this.blockerId);
    }
    this.blockerId = null;
  }
  cleanup() {
    this.stop();
  }
}

export const powerManager = new PowerManager();
