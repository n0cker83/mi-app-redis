// services/workerService.js - Servicio de gestión de trabajadores

const fs = require('fs');
const path = require('path');
const googleDocsService = require('./googleDocsService');

const WORKERS_FILE = path.join(__dirname, '../data/workers.json');
const RESPONSES_FILE = path.join(__dirname, '../data/responses.json');

class WorkerService {
  constructor() {
    this.workers = this.loadWorkers();
    this.responses = this.loadResponses();
  }

  loadWorkers() {
    try {
      if (fs.existsSync(WORKERS_FILE)) {
        const data = fs.readFileSync(WORKERS_FILE, 'utf8');
        return JSON.parse(data);
      }
    } catch (error) {
      console.error('Error cargando trabajadores:', error);
    }
    return {};
  }

  loadResponses() {
    try {
      if (fs.existsSync(RESPONSES_FILE)) {
        const data = fs.readFileSync(RESPONSES_FILE, 'utf8');
        return JSON.parse(data);
      }
    } catch (error) {
      console.error('Error cargando respuestas:', error);
    }
    return {};
  }

  saveWorkers() {
    try {
      fs.writeFileSync(WORKERS_FILE, JSON.stringify(this.workers, null, 2));
    } catch (error) {
      console.error('Error guardando trabajadores:', error);
    }
  }

  saveResponses() {
    try {
      fs.writeFileSync(RESPONSES_FILE, JSON.stringify(this.responses, null, 2));
    } catch (error) {
      console.error('Error guardando respuestas:', error);
    }
  }

  /**
   * Registrar nuevo trabajador
   */
  registerWorker(workerData) {
    const {
      name,
      email,
      phone,
      notificationMethod = 'email', // 'email', 'whatsapp', 'telegram'
      role = 'technician',
      team = 'general'
    } = workerData;

    if (!name || !email) {
      return { success: false, error: 'Nombre y email requeridos' };
    }

    const workerId = `WRK-${Date.now()}`;

    this.workers[workerId] = {
      id: workerId,
      name,
      email,
      phone,
      notificationMethod,
      role,
      team,
      active: true,
      createdAt: new Date(),
      googleDocId: null,
      totalResponses: 0,
      lastNotification: null,
      lastResponse: null
    };

    this.saveWorkers();
    console.log(`✅ Trabajador registrado: ${name}`);

    return {
      success: true,
      workerId,
      worker: this.workers[workerId]
    };
  }

  /**
   * Obtener trabajador por ID
   */
  getWorker(workerId) {
    return this.workers[workerId] || null;
  }

  /**
   * Listar todos los trabajadores
   */
  listWorkers(filter = {}) {
    let workers = Object.values(this.workers);

    if (filter.active !== undefined) {
      workers = workers.filter(w => w.active === filter.active);
    }

    if (filter.team) {
      workers = workers.filter(w => w.team === filter.team);
    }

    if (filter.role) {
      workers = workers.filter(w => w.role === filter.role);
    }

    return workers;
  }

  /**
   * Actualizar información del trabajador
   */
  updateWorker(workerId, updates) {
    if (!this.workers[workerId]) {
      return { success: false, error: 'Trabajador no encontrado' };
    }

    this.workers[workerId] = {
      ...this.workers[workerId],
      ...updates,
      id: workerId // No permitir cambiar ID
    };

    this.saveWorkers();
    return { success: true, worker: this.workers[workerId] };
  }

  /**
   * Registrar respuesta de trabajador a notificación
   */
  async recordResponse(workerId, responseData) {
    const {
      notificationType, // 'morning' o 'afternoon'
      status = 'ok', // 'ok', 'problem', 'waiting_instruction'
      message,
      timestamp = new Date()
    } = responseData;

    if (!this.workers[workerId]) {
      return { success: false, error: 'Trabajador no encontrado' };
    }

    const responseId = `RSP-${Date.now()}`;
    const worker = this.workers[workerId];

    // Crear o actualizar documento de reporte
    let googleDocId = worker.googleDocId;
    if (!googleDocId) {
      const docInfo = await googleDocsService.createWorkerReportDocument(worker.name, worker.email);
      if (docInfo) {
        googleDocId = docInfo.docId;
        worker.googleDocId = googleDocId;
      }
    }

    // Registrar respuesta en Google Docs
    if (googleDocId) {
      const docContent = `[${notificationType.toUpperCase()}] Estado: ${status}\nMensaje: ${message}`;
      await googleDocsService.appendToDocument(googleDocId, worker.name, docContent, timestamp);
    }

    // Guardar respuesta
    if (!this.responses[workerId]) {
      this.responses[workerId] = [];
    }

    this.responses[workerId].push({
      responseId,
      notificationType,
      status,
      message,
      timestamp,
      date: new Date(timestamp).toLocaleDateString()
    });

    // Actualizar estadísticas del trabajador
    worker.totalResponses = (worker.totalResponses || 0) + 1;
    worker.lastResponse = timestamp;

    this.saveWorkers();
    this.saveResponses();

    console.log(`✅ Respuesta registrada de ${worker.name}`);

    return {
      success: true,
      responseId,
      stored: {
        local: true,
        googleDocs: !!googleDocId
      }
    };
  }

  /**
   * Obtener respuestas de un trabajador
   */
  getWorkerResponses(workerId, date = null) {
    const responses = this.responses[workerId] || [];

    if (date) {
      const dateStr = new Date(date).toLocaleDateString();
      return responses.filter(r => r.date === dateStr);
    }

    return responses;
  }

  /**
   * Obtener resumen de respuestas del día
   */
  getDailyResponsesSummary() {
    const today = new Date().toLocaleDateString();
    const summary = {};

    Object.keys(this.workers).forEach(workerId => {
      const worker = this.workers[workerId];
      const responses = this.responses[workerId] || [];
      const todayResponses = responses.filter(r => r.date === today);

      summary[workerId] = {
        worker: {
          id: workerId,
          name: worker.name,
          team: worker.team
        },
        morningResponse: todayResponses.find(r => r.notificationType === 'morning') || null,
        afternoonResponse: todayResponses.find(r => r.notificationType === 'afternoon') || null,
        responded: todayResponses.length > 0,
        totalResponsesToday: todayResponses.length
      };
    });

    return summary;
  }

  /**
   * Obtener trabajadores que no han respondido
   */
  getNonRespondingWorkers(notificationType = 'morning') {
    const today = new Date().toLocaleDateString();
    const nonResponding = [];

    Object.keys(this.workers).forEach(workerId => {
      const worker = this.workers[workerId];
      if (!worker.active) return;

      const responses = this.responses[workerId] || [];
      const todayResponses = responses.filter(r => r.date === today);
      const hasResponse = todayResponses.find(r => r.notificationType === notificationType);

      if (!hasResponse) {
        nonResponding.push({
          workerId,
          name: worker.name,
          email: worker.email,
          phone: worker.phone,
          notificationMethod: worker.notificationMethod,
          team: worker.team
        });
      }
    });

    return nonResponding;
  }

  /**
   * Desactivar trabajador
   */
  deactivateWorker(workerId, reason = '') {
    if (!this.workers[workerId]) {
      return { success: false, error: 'Trabajador no encontrado' };
    }

    this.workers[workerId].active = false;
    this.workers[workerId].deactivatedAt = new Date();
    if (reason) this.workers[workerId].deactivationReason = reason;

    this.saveWorkers();
    return { success: true };
  }
}

module.exports = new WorkerService();
