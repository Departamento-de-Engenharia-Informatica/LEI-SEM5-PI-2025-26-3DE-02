import { IncidentApiRepository } from '../api/IncidentApiRepository';
import { IIncidentRepository } from '../../../domain/incident/repositories/IIncidentRepository';

export const incidentRepository: IIncidentRepository = new IncidentApiRepository();
