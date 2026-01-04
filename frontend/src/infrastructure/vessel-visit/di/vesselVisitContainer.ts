import { VesselVisitApiRepository } from '../api/VesselVisitApiRepository';
import { GetAllVesselVisitsUseCase } from '@/application/vessel-visit/use-cases/GetAllVesselVisits';
import { GetVesselVisitByIdUseCase } from '@/application/vessel-visit/use-cases/GetVesselVisitById';
import { CreateVesselVisitUseCase } from '@/application/vessel-visit/use-cases/CreateVesselVisit';
import { UpdateVesselVisitUseCase } from '@/application/vessel-visit/use-cases/UpdateVesselVisit';
import { SubmitVesselVisitUseCase } from '@/application/vessel-visit/use-cases/SubmitVesselVisit';
import { ApproveVesselVisitUseCase } from '@/application/vessel-visit/use-cases/ApproveVesselVisit';
import { RejectVesselVisitUseCase } from '@/application/vessel-visit/use-cases/RejectVesselVisit';
import { AddCrewMembersUseCase } from '@/application/vessel-visit/use-cases/AddCrewMembers';
import { AddCargoManifestUseCase } from '@/application/vessel-visit/use-cases/AddCargoManifest';
import { RemoveCargoManifestUseCase } from '@/application/vessel-visit/use-cases/RemoveCargoManifest';
import { GetDecisionLogUseCase } from '@/application/vessel-visit/use-cases/GetDecisionLog';

class VesselVisitContainer {
  private _repository = new VesselVisitApiRepository();

  // Expose repository for direct access when needed (e.g., US 4.1.5 Missing Plans)
  get repository() {
    return this._repository;
  }

  getAllVesselVisitsUseCase() {
    return new GetAllVesselVisitsUseCase(this._repository);
  }

  getVesselVisitByIdUseCase() {
    return new GetVesselVisitByIdUseCase(this._repository);
  }

  createVesselVisitUseCase() {
    return new CreateVesselVisitUseCase(this._repository);
  }

  updateVesselVisitUseCase() {
    return new UpdateVesselVisitUseCase(this._repository);
  }

  submitVesselVisitUseCase() {
    return new SubmitVesselVisitUseCase(this._repository);
  }

  approveVesselVisitUseCase() {
    return new ApproveVesselVisitUseCase(this._repository);
  }

  rejectVesselVisitUseCase() {
    return new RejectVesselVisitUseCase(this._repository);
  }

  addCrewMembersUseCase() {
    return new AddCrewMembersUseCase(this._repository);
  }

  addCargoManifestUseCase() {
    return new AddCargoManifestUseCase(this._repository);
  }

  removeCargoManifestUseCase() {
    return new RemoveCargoManifestUseCase(this._repository);
  }

  getDecisionLogUseCase() {
    return new GetDecisionLogUseCase(this._repository);
  }
}

export const vesselVisitContainer = new VesselVisitContainer();

