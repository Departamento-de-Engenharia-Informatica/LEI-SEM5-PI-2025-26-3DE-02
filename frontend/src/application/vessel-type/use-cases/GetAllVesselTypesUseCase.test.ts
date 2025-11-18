import { describe, it, expect, vi } from "vitest";
import { GetAllVesselTypesUseCase } from "@/modules/vessel-type";
import type { IVesselTypeRepository, VesselType } from "@/modules/vessel-type";

describe("GetAllVesselTypesUseCase (SUT = class - functional black box)", () => {
  it("should return all vessel types from the repository", async () => {
    // Arrange
    const fakeList: VesselType[] = [
      {
        id: 1,
        name: "Container Ship",
        description: "Large cargo vessel",
        capacity: 3000,
        length: 300,
        beam: 45,
        draft: 12,
        maxNumberOfRows: 20,
        maxNumberOfBays: 15,
        maxNumberOfTiers: 10
      },
      {
        id: 2,
        name: "Bulk Carrier",
        description: "Bulk cargo vessel",
        capacity: 1500,
        length: 250,
        beam: 40,
        draft: 10,
        maxNumberOfRows: 18,
        maxNumberOfBays: 12,
        maxNumberOfTiers: 8
      }
    ];

    const repositoryMock: IVesselTypeRepository = {
      findAll: vi.fn().mockResolvedValue(fakeList),
      create: vi.fn(),
      update: vi.fn(),
      findById: vi.fn(),
      delete: vi.fn()
    };

    const useCase = new GetAllVesselTypesUseCase(repositoryMock);

    // Act
    const result = await useCase.execute();

    // Assert
    expect(repositoryMock.findAll).toHaveBeenCalledOnce();
    expect(result).toEqual(fakeList);
  });
});