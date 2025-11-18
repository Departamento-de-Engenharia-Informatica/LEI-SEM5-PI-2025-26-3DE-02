import { describe, it, expect, vi } from "vitest";
import { UpdateVesselTypeUseCase } from "@/modules/vessel-type";
import type { IVesselTypeRepository, VesselType } from "@/modules/vessel-type";

describe("UpdateVesselTypeUseCase", () => {

  it("should update a vessel type when a valid object with an ID is provided", async () => {
    // Arrange
    const vesselToUpdate: VesselType = {
      id: 10,
      name: "Updated Vessel",
      description: "Updated description",
      capacity: 4500,
      length: 280,
      beam: 40,
      draft: 11,
      maxNumberOfRows: 18,
      maxNumberOfBays: 14,
      maxNumberOfTiers: 9
    };

    const updatedVessel: VesselType = {
      ...vesselToUpdate,
      name: "Updated Vessel (Final)"
    };

    const repositoryMock: IVesselTypeRepository = {
      update: vi.fn().mockResolvedValue(updatedVessel),
      create: vi.fn(),
      findAll: vi.fn(),
      findById: vi.fn(),
      delete: vi.fn()
    };

    const useCase = new UpdateVesselTypeUseCase(repositoryMock);

    // Act
    const result = await useCase.execute(vesselToUpdate);

    // Assert
    expect(repositoryMock.update).toHaveBeenCalledOnce();
    expect(repositoryMock.update).toHaveBeenCalledWith(vesselToUpdate);
    expect(result).toEqual(updatedVessel);
  });

  it("should throw an error when the vessel type has no ID", async () => {
    // Arrange
    const vesselWithoutId: VesselType = {
      // id missing here
      name: "Invalid Vessel",
      description: "No ID",
      capacity: 2000,
      length: 200,
      beam: 30,
      draft: 8,
      maxNumberOfRows: 12,
      maxNumberOfBays: 10,
      maxNumberOfTiers: 6
    };

    const repositoryMock: IVesselTypeRepository = {
      update: vi.fn(),
      create: vi.fn(),
      findAll: vi.fn(),
      findById: vi.fn(),
      delete: vi.fn()
    };

    const useCase = new UpdateVesselTypeUseCase(repositoryMock);

    // Act & Assert
    await expect(useCase.execute(vesselWithoutId))
      .rejects
      .toThrow("Vessel Type ID is required for update");
  });

});