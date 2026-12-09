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
