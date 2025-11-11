// routes/workerRoutes.js - Rutas API para gestión de trabajadores

const express = require('express');
const router = express.Router();
const workerService = require('../services/workerService');
const notificationAgent = require('../modules/notificationAgent');

/**
 * Registrar nuevo trabajador
 * POST /api/workers/register
 */
router.post('/register', (req, res) => {
  try {
    const result = workerService.registerWorker(req.body);

    if (!result.success) {
      return res.status(400).json(result);
    }

    return res.status(201).json({
      success: true,
      message: 'Trabajador registrado exitosamente',
      data: result
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Obtener todos los trabajadores
 * GET /api/workers
 */
router.get('/', (req, res) => {
  try {
    const filters = {};

    if (req.query.active !== undefined) {
      filters.active = req.query.active === 'true';
    }
    if (req.query.team) filters.team = req.query.team;
    if (req.query.role) filters.role = req.query.role;

    const workers = workerService.listWorkers(filters);

    return res.json({
      success: true,
      count: workers.length,
      data: workers
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Obtener trabajador por ID
 * GET /api/workers/:workerId
 */
router.get('/:workerId', (req, res) => {
  try {
    const worker = workerService.getWorker(req.params.workerId);

    if (!worker) {
      return res.status(404).json({
        success: false,
        error: 'Trabajador no encontrado'
      });
    }

    return res.json({
      success: true,
      data: worker
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Actualizar información del trabajador
 * PUT /api/workers/:workerId
 */
router.put('/:workerId', (req, res) => {
  try {
    const result = workerService.updateWorker(req.params.workerId, req.body);

    if (!result.success) {
      return res.status(404).json(result);
    }

    return res.json({
      success: true,
      message: 'Trabajador actualizado',
      data: result.worker
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Registrar respuesta de trabajador
 * POST /api/workers/:workerId/response
 */
router.post('/:workerId/response', async (req, res) => {
  try {
    const result = await workerService.recordResponse(
      req.params.workerId,
      req.body
    );

    if (!result.success) {
      return res.status(400).json(result);
    }

    return res.json({
      success: true,
      message: 'Respuesta registrada',
      data: result
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Obtener respuestas de un trabajador
 * GET /api/workers/:workerId/responses?date=YYYY-MM-DD
 */
router.get('/:workerId/responses', (req, res) => {
  try {
    const responses = workerService.getWorkerResponses(
      req.params.workerId,
      req.query.date
    );

    return res.json({
      success: true,
      count: responses.length,
      data: responses
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Obtener resumen de respuestas del día
 * GET /api/workers/summary/today
 */
router.get('/summary/today', (req, res) => {
  try {
    const summary = workerService.getDailyResponsesSummary();

    const totalWorkers = Object.keys(summary).length;
    const responded = Object.values(summary).filter(s => s.responded).length;
    const pending = totalWorkers - responded;

    return res.json({
      success: true,
      date: new Date().toLocaleDateString(),
      stats: {
        totalWorkers,
        responded,
        pending,
        responseRate: ((responded / totalWorkers) * 100).toFixed(1) + '%'
      },
      data: summary
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Obtener trabajadores sin responder
 * GET /api/workers/non-responding?type=morning
 */
router.get('/non-responding', (req, res) => {
  try {
    const nonResponding = workerService.getNonRespondingWorkers(
      req.query.type || 'morning'
    );

    return res.json({
      success: true,
      count: nonResponding.length,
      type: req.query.type || 'morning',
      data: nonResponding
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Enviar notificación manual a trabajador
 * POST /api/workers/:workerId/notify
 */
router.post('/:workerId/notify', async (req, res) => {
  try {
    const result = await notificationAgent.sendManualNotification(
      req.params.workerId,
      req.body.message
    );

    return res.json(result);
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Desactivar trabajador
 * DELETE /api/workers/:workerId
 */
router.delete('/:workerId', (req, res) => {
  try {
    const result = workerService.deactivateWorker(
      req.params.workerId,
      req.body.reason
    );

    if (!result.success) {
      return res.status(404).json(result);
    }

    return res.json({
      success: true,
      message: 'Trabajador desactivado'
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
