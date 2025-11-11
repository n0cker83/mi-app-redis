// routes/installationRoutes.js - Rutas API para órdenes de instalación

const express = require('express');
const router = express.Router();
const installationService = require('../services/installationService');

/**
 * Procesar nueva orden de instalación
 * POST /api/installations/process
 */
router.post('/process', async (req, res) => {
  try {
    const result = await installationService.processInstallationOrder(req.body);

    if (!result.success) {
      return res.status(400).json(result);
    }

    return res.status(201).json({
      success: true,
      message: 'Orden procesada exitosamente',
      data: result.data,
      summary: result.summary
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Obtener orden por ID
 * GET /api/installations/:orderId
 */
router.get('/:orderId', (req, res) => {
  try {
    const order = installationService.getOrder(req.params.orderId);

    if (!order) {
      return res.status(404).json({
        success: false,
        error: 'Orden no encontrada'
      });
    }

    return res.json({
      success: true,
      data: order
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Listar todas las órdenes
 * GET /api/installations?status=pendiente&clientName=ejemplo
 */
router.get('/', (req, res) => {
  try {
    const filters = {};

    if (req.query.status) filters.status = req.query.status;
    if (req.query.clientName) filters.clientName = req.query.clientName;

    const orders = installationService.listOrders(filters);

    return res.json({
      success: true,
      count: orders.length,
      data: orders
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Actualizar estado de orden
 * PATCH /api/installations/:orderId/status
 */
router.patch('/:orderId/status', (req, res) => {
  try {
    const { status, notes } = req.body;

    if (!status) {
      return res.status(400).json({
        success: false,
        error: 'Status requerido'
      });
    }

    const result = installationService.updateOrderStatus(
      req.params.orderId,
      status,
      notes
    );

    if (!result) {
      return res.status(404).json({
        success: false,
        error: 'Orden no encontrada'
      });
    }

    return res.json({
      success: true,
      message: 'Estado actualizado',
      data: installationService.getOrder(req.params.orderId)
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Obtener dispositivos disponibles
 * GET /api/installations/devices/available
 */
router.get('/devices/available', (req, res) => {
  try {
    const devices = installationService.getAvailableDevices();

    return res.json({
      success: true,
      count: devices.length,
      data: devices
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Agregar dispositivo personalizado
 * POST /api/installations/devices/custom
 */
router.post('/devices/custom', (req, res) => {
  try {
    const { deviceType, name, estimatedTime, complexity } = req.body;

    if (!deviceType || !name || !estimatedTime || !complexity) {
      return res.status(400).json({
        success: false,
        error: 'Faltan parámetros requeridos'
      });
    }

    installationService.addCustomDevice(deviceType, name, estimatedTime, complexity);

    return res.status(201).json({
      success: true,
      message: 'Dispositivo personalizado agregado',
      data: {
        deviceType,
        name,
        estimatedTime,
        complexity
      }
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Obtener estadísticas de órdenes
 * GET /api/installations/stats/overview
 */
router.get('/stats/overview', (req, res) => {
  try {
    const orders = installationService.listOrders();

    const stats = {
      total: orders.length,
      byStatus: {
        pendiente: orders.filter(o => o.status === 'pendiente').length,
        enProgreso: orders.filter(o => o.status === 'enProgreso').length,
        completada: orders.filter(o => o.status === 'completada').length,
        cancelada: orders.filter(o => o.status === 'cancelada').length
      },
      avgEstimatedTime: orders.length > 0
        ? Math.round(orders.reduce((sum, o) => sum + o.estimatedTime.total, 0) / orders.length)
        : 0,
      complexityDistribution: {
        baja: orders.filter(o => o.complexity.level === 'Baja').length,
        media: orders.filter(o => o.complexity.level === 'Media').length,
        alta: orders.filter(o => o.complexity.level === 'Alta').length,
        muyAlta: orders.filter(o => o.complexity.level === 'Muy Alta').length
      }
    };

    return res.json({
      success: true,
      data: stats
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

module.exports = router;
