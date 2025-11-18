import { describe, it, expect, vi } from "vitest";
import { GetVesselTypeByIdUseCase } from "./GetVesselTypeById";
import type { IVesselTypeRepository, VesselType } from "@/modules/vessel-type";

describe("GetVesselTypeByIdUseCase (SUT = class - functional black box)", () => {

  it("should return a vessel type when a valid ID is provided", async () => {
    // Arrange
    const vessel: VesselType = {
      id: 1,
      name: "Container Ship",
      description: "Large cargo vessel",
      capacity: 5000,
      length: 300,
      beam: 45,
      draft: 12,
      maxNumberOfRows: 20,
      maxNumberOfBays: 15,
      maxNumberOfTiers: 10
    };

    const repositoryMock: IVesselTypeRepository = {
      findById: vi.fn().mockResolvedValue(vessel),
      findAll: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn()
    };

    const useCase = new GetVesselTypeByIdUseCase(repositoryMock);

    // Act
    const result = await useCase.execute(1);

    // Assert
    expect(repositoryMock.findById).toHaveBeenCalledOnce();
    expect(repositoryMock.findById).toHaveBeenCalledWith(1);
    expect(result).toEqual(vessel);
  });

  it("should throw an error when ID is missing", async () => {
    // Arrange
    const repositoryMock: IVesselTypeRepository = {
      findById: vi.fn(),
      findAll: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn()
    };

    const useCase = new GetVesselTypeByIdUseCase(repositoryMock);

    // Act & Assert
    await expect(useCase.execute(undefined as unknown as number))
      .rejects
      .toThrow("Valid Vessel Type ID is required");
  });

  it("should throw an error when ID is zero or negative", async () => {
    // Arrange
    const repositoryMock: IVesselTypeRepository = {
      findById: vi.fn(),
      findAll: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn()
    };

    const useCase = new GetVesselTypeByIdUseCase(repositoryMock);

    // Act & Assert
    await expect(useCase.execute(0))
      .rejects
      .toThrow("Valid Vessel Type ID is required");

    await expect(useCase.execute(-5))
      .rejects
      .toThrow("Valid Vessel Type ID is required");
  });

});