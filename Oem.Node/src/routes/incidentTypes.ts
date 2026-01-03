import express from 'express';
import * as controller from '../controllers/incidentTypeController.js';

const router = express.Router();

router.get('/', controller.getIncidentTypes);
router.get('/next-code', controller.getNextCode);
router.get('/hierarchy', controller.getHierarchy);
router.get('/code/:code', controller.getIncidentTypeByCode);
router.get('/:id', controller.getIncidentTypeById);
router.get('/:id/children', controller.getChildren);
router.post('/', controller.createIncidentType);
router.put('/:id', controller.updateIncidentType);
router.delete('/:id', controller.deleteIncidentType);

export default router;

