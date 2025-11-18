import { describe, it, expect, vi } from "vitest";
import { CreateVesselTypeUseCase } from "@/modules/vessel-type";
import type { IVesselTypeRepository, VesselType } from "@/modules/vessel-type";

describe("CreateVesselTypeUseCase (SUT = class - functional black box)", () => {
  it("You must create a vessel type using the repository.", async () => {
    // Arrange
    const fakeVessel: VesselType = {
      id: undefined,
      name: "Container Ship",
      description: "Large cargo vessel",
      capacity: 3000,
      length: 300,
      beam: 45,
      draft: 12,
      maxNumberOfRows: 20,
      maxNumberOfBays: 15,
      maxNumberOfTiers: 10
    };

    const savedVessel: VesselType = { ...fakeVessel, id: 1 };

    const repositoryMock: IVesselTypeRepository = {
      create: vi.fn().mockResolvedValue(savedVessel),
      update: vi.fn(),
      findAll: vi.fn(),
      findById: vi.fn(),
      delete: vi.fn()
    };

    const useCase = new CreateVesselTypeUseCase(repositoryMock);

    // Act
    const result = await useCase.execute(fakeVessel);

    // Assert
    expect(repositoryMock.create).toHaveBeenCalledOnce();
    expect(repositoryMock.create).toHaveBeenCalledWith(fakeVessel);
    expect(result).toEqual(savedVessel);
  });
});