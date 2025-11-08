// server.js - API REST para recibir webhooks de N8n
// Desplegar en tu VPS con Hostinger/Easypanel

const express = require('express');
const cors = require('cors');
const app = express();

// Middleware
app.use(express.json());
app.use(cors()); // Permitir requests desde la app móvil/desktop

// Almacenamiento en memoria (para producción usa Redis o DB)
let latestAlarm = null;
let alarmHistory = [];
const MAX_HISTORY = 100;

/**
 * Endpoint para que N8n envíe las alarmas
 * POST /api/alarm
 */
app.post('/api/alarm', (req, res) => {
    try {
        const alarmData = {
            detectorId: req.body.detectorId,
            coordinateX: parseFloat(req.body.coordinateX),
            coordinateY: parseFloat(req.body.coordinateY),
            alarmType: req.body.alarmType,
            timestamp: Date.now(),
            floorPlanImage: req.body.floorPlanImage || null
        };

        // Validación básica
        if (!alarmData.detectorId || !alarmData.alarmType) {
            return res.status(400).json({ 
                status: 'error', 
                message: 'Missing required fields' 
            });
        }

        // Guardar como última alarma
        latestAlarm = alarmData;
        
        // Agregar al historial
        alarmHistory.unshift(alarmData);
        if (alarmHistory.length > MAX_HISTORY) {
            alarmHistory = alarmHistory.slice(0, MAX_HISTORY);
        }

        console.log('🔥 Nueva alarma recibida:', alarmData.detectorId);
        
        res.json({ 
            status: 'success',
            message: 'Alarm received',
            data: alarmData
        });
    } catch (error) {
        console.error('Error procesando alarma:', error);
        res.status(500).json({ 
            status: 'error', 
            message: error.message 
        });
    }
});

/**
 * Endpoint para que la app consulte la última alarma
 * GET /api/alarm/latest
 * Retorna la alarma y la elimina (consumo único)
 */
app.get('/api/alarm/latest', (req, res) => {
    if (latestAlarm) {
        const alarm = latestAlarm;
        latestAlarm = null; // Limpiar después de leer
        console.log('📱 Alarma enviada a la app:', alarm.detectorId);
        res.json(alarm);
    } else {
        res.status(404).json({ 
            status: 'no_alarm',
            message: 'No new alarms available' 
        });
    }
});

/**
 * Endpoint para obtener el historial de alarmas
 * GET /api/alarm/history?limit=10
 */
app.get('/api/alarm/history', (req, res) => {
    const limit = parseInt(req.query.limit) || 10;
    res.json({
        status: 'success',
        count: alarmHistory.length,
        data: alarmHistory.slice(0, limit)
    });
});

/**
 * Health check endpoint
 * GET /api/health
 */
app.get('/api/health', (req, res) => {
    res.json({ 
        status: 'ok',
        timestamp: Date.now(),
        uptime: process.uptime(),
        pendingAlarm: latestAlarm !== null
    });
});

/**
 * Endpoint para limpiar la alarma actual manualmente
 * DELETE /api/alarm/latest
 */
app.delete('/api/alarm/latest', (req, res) => {
    latestAlarm = null;
    res.json({ status: 'cleared' });
});

// Ruta raíz
app.get('/', (req, res) => {
    res.json({
        name: 'Pla6e Fire Alarm API',
        version: '1.0.0',
        endpoints: {
            'POST /api/alarm': 'Receive alarm from N8n',
            'GET /api/alarm/latest': 'Get latest alarm (consumes)',
            'GET /api/alarm/history': 'Get alarm history',
            'GET /api/health': 'Health check',
            'DELETE /api/alarm/latest': 'Clear current alarm'
        }
    });
});

// Puerto desde variable de entorno o 3000 por defecto
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`🚀 Pla6e API Server running on port ${PORT}`);
    console.log(`📡 Ready to receive alarms from N8n`);
});

// Manejo de errores no capturados
process.on('uncaughtException', (error) => {
    console.error('Uncaught Exception:', error);
});

process.on('unhandledRejection', (error) => {
    console.error('Unhandled Rejection:', error);
});
