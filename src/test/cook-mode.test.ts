import { describe, expect, it } from "vitest";
import { stepTimer } from "@/components/CookMode";

describe("cook mode timers", () => {
  it("reads minutes, ranges and hours from a step", () => {
    expect(stepTimer("Cover and cook for 10 minutes.")).toBe(600);
    expect(stepTimer("Fry for 3 to 5 mins till golden")).toBe(300);
    expect(stepTimer("Leave to rise for 1 hour")).toBe(3600);
  });
  it("ignores steps without a time", () => {
    expect(stepTimer("Add salt to taste.")).toBeNull();
    expect(stepTimer("Use 2 cups of rice")).toBeNull();
  });
});

import { parseCommand } from "@/lib/voice";
describe("voice commands", () => {
  it("understands kitchen phrases", () => {
    expect(parseCommand("next step please")).toBe("next");
    expect(parseCommand("go back")).toBe("back");
    expect(parseCommand("say that again")).toBe("repeat");
    expect(parseCommand("start the timer")).toBe("start-timer");
    expect(parseCommand("stop timer")).toBe("stop-timer");
    expect(parseCommand("the soup smells good")).toBeNull();
  });
});
