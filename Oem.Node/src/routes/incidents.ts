import express from 'express';
import * as controller from '../controllers/incidentsController.js';

const router = express.Router();

router.get('/', controller.getIncidents);
router.post('/', controller.createIncident);
router.get('/:id', controller.getIncidentById);
router.put('/:id', controller.updateIncident);
router.delete('/:id', controller.deleteIncident);

export default router;
