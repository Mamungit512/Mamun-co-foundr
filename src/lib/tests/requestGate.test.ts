import { describe, expect, it } from "vitest";
import { createRequestGate } from "../requestGate";

describe("createRequestGate", () => {
  it("lets the newest request through", () => {
    const gate = createRequestGate();
    const id = gate.begin();
    expect(gate.isCurrent(id)).toBe(true);
  });

  it("makes an older request stale when a new one starts", () => {
    const gate = createRequestGate();
    const first = gate.begin();
    const second = gate.begin();
    expect(gate.isCurrent(first)).toBe(false);
    expect(gate.isCurrent(second)).toBe(true);
  });

  it("makes a request stale when it is cancelled, such as on changing semester", () => {
    const gate = createRequestGate();
    const id = gate.begin();
    gate.cancel();
    expect(gate.isCurrent(id)).toBe(false);
  });

  it("keeps a cancelled gate usable for the next request", () => {
    const gate = createRequestGate();
    gate.begin();
    gate.cancel();
    expect(gate.isCurrent(gate.begin())).toBe(true);
  });
});
