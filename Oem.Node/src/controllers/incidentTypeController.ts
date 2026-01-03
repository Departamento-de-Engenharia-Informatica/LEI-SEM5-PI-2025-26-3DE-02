import { Request, Response } from 'express';
import * as service from '../services/incidentTypeService.js';

export async function createIncidentType(req: Request, res: Response) {
    try {
        const incidentType = await service.createIncidentType(req.body);
        res.status(201).json(incidentType);
    } catch (error: any) {
        console.error('Create incident type error:', error);
        if (error.message.includes('already exists') || 
            error.message.includes('required') || 
            error.message.includes('must') ||
            error.message.includes('not found')) {
            return res.status(400).json({ error: error.message });
        }
        res.status(500).json({ error: 'Failed to create incident type' });
    }
}

export async function updateIncidentType(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const incidentType = await service.updateIncidentType(id, req.body);
        if (!incidentType) {
            return res.status(404).json({ error: 'Incident type not found' });
        }
        res.json(incidentType);
    } catch (error: any) {
        console.error('Update incident type error:', error);
        if (error.message.includes('already exists') || 
            error.message.includes('required') || 
            error.message.includes('must') ||
            error.message.includes('not found') ||
            error.message.includes('Circular reference')) {
            return res.status(400).json({ error: error.message });
        }
        res.status(500).json({ error: 'Failed to update incident type' });
    }
}

export async function getIncidentTypes(req: Request, res: Response) {
    try {
        const query = {
            parentId: req.query.parentId === 'null' ? null : req.query.parentId as string,
            isActive: req.query.isActive === 'true' ? true : req.query.isActive === 'false' ? false : undefined,
            search: req.query.search as string,
            severity: req.query.severity as any
        };
        const incidentTypes = await service.queryIncidentTypes(query);
        res.json(incidentTypes);
    } catch (error) {
        console.error('Get incident types error:', error);
        res.status(500).json({ error: 'Failed to fetch incident types' });
    }
}

export async function getIncidentTypeById(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const incidentType = await service.getIncidentType(id);
        if (!incidentType) {
            return res.status(404).json({ error: 'Incident type not found' });
        }
        res.json(incidentType);
    } catch (error) {
        console.error('Get incident type error:', error);
        res.status(500).json({ error: 'Failed to fetch incident type' });
    }
}

export async function getIncidentTypeByCode(req: Request, res: Response) {
    try {
        const { code } = req.params;
        const incidentType = await service.getIncidentTypeByCode(code);
        if (!incidentType) {
            return res.status(404).json({ error: 'Incident type not found' });
        }
        res.json(incidentType);
    } catch (error) {
        console.error('Get incident type by code error:', error);
        res.status(500).json({ error: 'Failed to fetch incident type' });
    }
}

export async function deleteIncidentType(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const success = await service.deleteIncidentType(id);
        if (!success) {
            return res.status(404).json({ error: 'Incident type not found' });
        }
        res.status(204).send();
    } catch (error: any) {
        console.error('Delete incident type error:', error);
        if (error.message.includes('Cannot delete')) {
            return res.status(400).json({ error: error.message });
        }
        res.status(500).json({ error: 'Failed to delete incident type' });
    }
}

export async function getNextCode(req: Request, res: Response) {
    try {
        const code = await service.getNextCode();
        res.json({ code });
    } catch (error) {
        console.error('Get next code error:', error);
        res.status(500).json({ error: 'Failed to generate next code' });
    }
}

export async function getChildren(req: Request, res: Response) {
    try {
        const { id } = req.params;
        const children = await service.getChildren(id);
        res.json(children);
    } catch (error) {
        console.error('Get children error:', error);
        res.status(500).json({ error: 'Failed to fetch children' });
    }
}

export async function getHierarchy(req: Request, res: Response) {
    try {
        const hierarchy = await service.getHierarchy();
        res.json(hierarchy);
    } catch (error) {
        console.error('Get hierarchy error:', error);
        res.status(500).json({ error: 'Failed to fetch hierarchy' });
    }
}

