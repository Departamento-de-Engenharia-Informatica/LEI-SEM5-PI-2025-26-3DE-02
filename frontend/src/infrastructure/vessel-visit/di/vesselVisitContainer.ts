import { VesselVisitApiRepository } from '../api/VesselVisitApiRepository';
import { GetAllVesselVisitsUseCase } from '@/application/vessel-visit/use-cases/GetAllVesselVisits';
import { GetVesselVisitByIdUseCase } from '@/application/vessel-visit/use-cases/GetVesselVisitById';
import { CreateVesselVisitUseCase } from '@/application/vessel-visit/use-cases/CreateVesselVisit';
import { UpdateVesselVisitUseCase } from '@/application/vessel-visit/use-cases/UpdateVesselVisit';
import { SubmitVesselVisitUseCase } from '@/application/vessel-visit/use-cases/SubmitVesselVisit';
import { ApproveVesselVisitUseCase } from '@/application/vessel-visit/use-cases/ApproveVesselVisit';
import { RejectVesselVisitUseCase } from '@/application/vessel-visit/use-cases/RejectVesselVisit';

class VesselVisitContainer {
  private repository = new VesselVisitApiRepository();

  getAllVesselVisitsUseCase() {
    return new GetAllVesselVisitsUseCase(this.repository);
  }

  getVesselVisitByIdUseCase() {
    return new GetVesselVisitByIdUseCase(this.repository);
  }

  createVesselVisitUseCase() {
    return new CreateVesselVisitUseCase(this.repository);
  }

  updateVesselVisitUseCase() {
    return new UpdateVesselVisitUseCase(this.repository);
  }

  submitVesselVisitUseCase() {
    return new SubmitVesselVisitUseCase(this.repository);
  }

  approveVesselVisitUseCase() {
    return new ApproveVesselVisitUseCase(this.repository);
  }

  rejectVesselVisitUseCase() {
    return new RejectVesselVisitUseCase(this.repository);
  }
}

export const vesselVisitContainer = new VesselVisitContainer();

