import { IVesselVisitRepository, CreateCrewMemberData } from '@/domain/vessel-visit/repositories/IVesselVisitRepository';
import { VesselVisit } from '@/domain/vessel-visit/entities/VesselVisit';

export class AddCrewMembersUseCase {
  constructor(private repository: IVesselVisitRepository) {}

  async execute(vesselVisitId: number, crewMembers: CreateCrewMemberData[]): Promise<VesselVisit> {
    return await this.repository.addCrewMembers(vesselVisitId, crewMembers);
  }
}

