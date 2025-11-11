// index.js - Punto de entrada de la aplicación (agente de control de trabajadores)

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const config = require('./config/config');

// Importar servicios y módulos
const notificationAgent = require('./modules/notificationAgent');
const googleDocsService = require('./services/googleDocsService');

// Importar rutas
const workerRoutes = require('./routes/workerRoutes');
const installationRoutes = require('./routes/installationRoutes');

const app = express();

// Middleware
app.use(express.json());
app.use(cors());

// Logging middleware
app.use((req, res, next) => {
  console.log(`${new Date().toLocaleTimeString()} - ${req.method} ${req.path}`);
  next();
});

/**
 * RUTAS API - TRABAJADORES
 */
app.use('/api/workers', workerRoutes);

/**
 * RUTAS API - INSTALACIONES
 */
app.use('/api/installations', installationRoutes);

/**
 * Ruta raíz - Información de la API
 */
app.get('/', (req, res) => {
  res.json({
    name: 'Agente de Control de Trabajadores',
    version: '1.0.0',
    status: 'active',
    endpoints: {
      workers: {
        'POST /api/workers/register': 'Registrar nuevo trabajador',
        'GET /api/workers': 'Listar todos los trabajadores',
        'GET /api/workers/:workerId': 'Obtener trabajador por ID',
        'PUT /api/workers/:workerId': 'Actualizar información del trabajador',
        'POST /api/workers/:workerId/response': 'Registrar respuesta de trabajador',
        'GET /api/workers/:workerId/responses': 'Obtener respuestas de trabajador',
        'GET /api/workers/summary/today': 'Resumen de respuestas del día',
        'GET /api/workers/non-responding': 'Trabajadores sin responder',
        'POST /api/workers/:workerId/notify': 'Enviar notificación manual',
        'DELETE /api/workers/:workerId': 'Desactivar trabajador'
      },
      installations: {
        'POST /api/installations/process': 'Procesar orden de instalación',
        'GET /api/installations': 'Listar órdenes',
        'GET /api/installations/:orderId': 'Obtener orden por ID',
        'PATCH /api/installations/:orderId/status': 'Actualizar estado de orden',
        'GET /api/installations/devices/available': 'Obtener dispositivos disponibles',
        'POST /api/installations/devices/custom': 'Agregar dispositivo personalizado',
        'GET /api/installations/stats/overview': 'Estadísticas de órdenes'
      },
      agent: {
        'GET /api/agent/status': 'Estado del agente de notificaciones',
        'POST /api/agent/start': 'Iniciar agente',
        'POST /api/agent/stop': 'Detener agente'
      }
    }
  });
});

/**
 * RUTAS DE CONTROL DEL AGENTE
 */

app.get('/api/agent/status', (req, res) => {
  const status = notificationAgent.getStatus();
  res.json({
    success: true,
    agent: status,
    config: {
      notificationsEnabled: config.notifications.enabled,
      morningTime: config.notifications.morningTime,
      afternoonTime: config.notifications.afternoonTime,
      timezone: config.notifications.timezone
    }
  });
});

app.post('/api/agent/start', async (req, res) => {
  try {
    await notificationAgent.start();
    res.json({
      success: true,
      message: 'Agente iniciado correctamente'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

app.post('/api/agent/stop', (req, res) => {
  try {
    notificationAgent.stop();
    res.json({
      success: true,
      message: 'Agente detenido'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

/**
 * Manejo de errores global
 */
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    error: err.message || 'Error interno del servidor'
  });
});

/**
 * Ruta 404
 */
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Ruta no encontrada',
    path: req.path
  });
});

/**
 * Inicialización del servidor
 */
async function startServer() {
  try {
    // Inicializar Google Docs
    await googleDocsService.initialize();

    // Iniciar agente de notificaciones
    await notificationAgent.start();

    // Iniciar servidor Express
    const PORT = config.port;
    app.listen(PORT, () => {
      console.log(`\n${'='.repeat(60)}`);
      console.log('🚀 AGENTE DE CONTROL DE TRABAJADORES');
      console.log(`${'='.repeat(60)}`);
      console.log(`📡 Servidor ejecutándose en puerto ${PORT}`);
      console.log(`📅 Zona horaria: ${config.notifications.timezone}`);
      console.log(`\n📧 Notificaciones programadas:`);
      console.log(`   • Matutina: ${config.notifications.morningTime} (L-V)`);
      console.log(`   • Vespertina: ${config.notifications.afternoonTime} (L-V)`);
      console.log(`\n📍 API disponible en: http://localhost:${PORT}`);
      console.log(`${'='.repeat(60)}\n`);
    });

    // Manejo de señales para apagar gracefully
    process.on('SIGINT', () => {
      console.log('\n⏹️  Deteniendo servidor...');
      notificationAgent.stop();
      process.exit(0);
    });

  } catch (error) {
    console.error('❌ Error iniciando servidor:', error);
    process.exit(1);
  }
}

// Iniciar si se ejecuta directamente
if (require.main === module) {
  startServer();
}

module.exports = app;
