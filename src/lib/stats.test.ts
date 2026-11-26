import { describe, expect, it } from "vitest";
import { abTest } from "./stats";

describe("abTest", () => {
  it("ships a variant that wins significantly", () => {
    const r = abTest(10000, 1000, 10000, 1150);
    expect(r.lift).toBeCloseTo(15, 5);
    expect(r.pValue).toBeLessThan(0.05);
    expect(r.verdict).toBe("Ship Variant");
  });
  it("keeps control when the variant loses significantly", () => {
    expect(abTest(10000, 1150, 10000, 1000).verdict).toBe("Keep Control");
  });
  it("asks for more sample when not significant", () => {
    expect(abTest(500, 50, 500, 55).verdict).toBe("Needs More Sample Size");
  });
});
