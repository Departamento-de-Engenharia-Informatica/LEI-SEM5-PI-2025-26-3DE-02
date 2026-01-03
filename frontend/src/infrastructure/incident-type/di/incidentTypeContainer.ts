import { IIncidentTypeRepository } from '../../../domain/incident-type/repositories/IIncidentTypeRepository';
import { IncidentTypeApiRepository } from '../api/IncidentTypeApiRepository';

class IncidentTypeContainer {
    private _repository?: IIncidentTypeRepository;

    get repository(): IIncidentTypeRepository {
        if (!this._repository) {
            this._repository = new IncidentTypeApiRepository();
        }
        return this._repository;
    }

    setRepository(repository: IIncidentTypeRepository) {
        this._repository = repository;
    }
}

export const incidentTypeContainer = new IncidentTypeContainer();
