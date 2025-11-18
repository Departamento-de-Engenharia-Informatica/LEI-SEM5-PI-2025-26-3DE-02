import { describe, it, expect } from "vitest";
import { vesselTypeValidationSchema } from "./vesselTypeValidation";

describe("vesselTypeValidation (SUT = class - functional black box)", () => {
  const valid = {
    name: "Cargo",
    description: "Large vessel",
    capacity: 100,
    length: 50,
    beam: 20,
    draft: 5,
    maxNumberOfRows: 5,
    maxNumberOfBays: 5,
    maxNumberOfTiers: 5,
  };

  it("must validate a correct objetc", () => {
    const result = vesselTypeValidationSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it("must fail when a name is empty", () => {
    const result = vesselTypeValidationSchema.safeParse({
      ...valid,
      name: "",
    });
    expect(result.success).toBe(false);
  });

  it("it should fail if beam > length.", () => {
    const result = vesselTypeValidationSchema.safeParse({
      ...valid,
      beam: 60,
      length: 50,
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe("Beam cannot be greater than length.");
  });

  it("it should fail if draft >= beam/2", () => {
    const result = vesselTypeValidationSchema.safeParse({
      ...valid,
      beam: 20,
      draft: 20, // beam/2 = 10
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe("Draft is unrealistically large compared to beam.");
  });

  it("it should fail if capacity > rows*bays*tiers", () => {
    const result = vesselTypeValidationSchema.safeParse({
      ...valid,
      capacity: 99999,
    });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0].message).toBe(
      "Capacity exceeds the maximum allowed by the vessel dimensions."
    );
  });
});