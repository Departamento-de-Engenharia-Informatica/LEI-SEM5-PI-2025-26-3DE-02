import { Request, Response } from 'express';
import * as service from '../services/incidentService.js';

export async function createIncident(req: Request, res: Response) {
    try {
        const incident = await service.createIncident(req.body);
        res.status(201).json(incident);
    } catch (error) {
        console.error('Create incident error:', error);
        res.status(500).json({ error: 'Failed to create incident' });
    }
}

export async function updateIncident(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const incident = await service.updateIncident(id, req.body);
        if (!incident) {
            return res.status(404).json({ error: 'Incident not found' });
        }
        res.json(incident);
    } catch (error) {
        console.error('Update incident error:', error);
        res.status(500).json({ error: 'Failed to update incident' });
    }
}

export async function getIncidents(req: Request, res: Response) {
    try {
        const query = {
            status: req.query.status as any,
            severity: req.query.severity as any,
            fromDate: req.query.fromDate as string,
            toDate: req.query.toDate as string
        };
        const incidents = await service.queryIncidents(query);
        res.json(incidents);
    } catch (error) {
        console.error('Get incidents error:', error);
        res.status(500).json({ error: 'Failed to fetch incidents' });
    }
}

export async function getIncidentById(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const incident = await service.getIncident(id);
        if (!incident) {
            return res.status(404).json({ error: 'Incident not found' });
        }
        res.json(incident);
    } catch (error) {
        console.error('Get incident error:', error);
        res.status(500).json({ error: 'Failed to fetch incident' });
    }
}

export async function deleteIncident(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const success = await service.deleteIncident(id);
        if (!success) {
            return res.status(404).json({ error: 'Incident not found' });
        }
        res.status(204).send();
    } catch (error) {
        console.error('Delete incident error:', error);
        res.status(500).json({ error: 'Failed to delete incident' });
    }
}
