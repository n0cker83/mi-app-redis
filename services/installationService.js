// services/installationService.js - Servicio de órdenes de instalación

const fs = require('fs');
const path = require('path');
const config = require('../config/config');
const googleDocsService = require('./googleDocsService');

const INSTALLATIONS_FILE = path.join(__dirname, '../data/installations.json');

class InstallationService {
  constructor() {
    this.installations = this.loadInstallations();
    this.deviceDatabase = this.initializeDeviceDatabase();
  }

  initializeDeviceDatabase() {
    return {
      routers: { name: 'Router WiFi', estimatedTime: 15, complexity: 'low' },
      switches: { name: 'Switch de Red', estimatedTime: 20, complexity: 'low' },
      cameras: { name: 'Cámara IP', estimatedTime: 25, complexity: 'medium' },
      nvr: { name: 'NVR (Grabador)', estimatedTime: 45, complexity: 'high' },
      cableado: { name: 'Instalación de Cableado', estimatedTime: 60, complexity: 'high' },
      poe_injector: { name: 'Inyector PoE', estimatedTime: 15, complexity: 'low' },
      panel_control: { name: 'Panel de Control', estimatedTime: 50, complexity: 'high' },
      sensores: { name: 'Sensores de Movimiento', estimatedTime: 15, complexity: 'low' },
      alarma: { name: 'Sistema de Alarma', estimatedTime: 40, complexity: 'medium' },
      biometria: { name: 'Sistema Biométrico', estimatedTime: 35, complexity: 'high' }
    };
  }

  loadInstallations() {
    try {
      if (fs.existsSync(INSTALLATIONS_FILE)) {
        const data = fs.readFileSync(INSTALLATIONS_FILE, 'utf8');
        return JSON.parse(data);
      }
    } catch (error) {
      console.error('Error cargando instalaciones:', error);
    }
    return {};
  }

  saveInstallations() {
    try {
      fs.writeFileSync(INSTALLATIONS_FILE, JSON.stringify(this.installations, null, 2));
    } catch (error) {
      console.error('Error guardando instalaciones:', error);
    }
  }

  /**
   * Procesar orden de instalación
   * @param {Object} orderData - Datos de la orden
   * @returns {Object} - Análisis de la orden con tiempo estimado y dispositivos
   */
  async processInstallationOrder(orderData) {
    try {
      const {
        projectName,
        clientName,
        devices, // Array de: { deviceType, quantity }
        location,
        floorPlanUrl,
        notes
      } = orderData;

      // Validar entrada
      if (!projectName || !devices || devices.length === 0) {
        return {
          success: false,
          error: 'Faltan datos requeridos: projectName y devices'
        };
      }

      // Procesar dispositivos
      const processedDevices = [];
      let totalBaseTime = 0;
      let complexityScore = 0;

      for (const device of devices) {
        const deviceInfo = this.deviceDatabase[device.deviceType.toLowerCase()];

        if (!deviceInfo) {
          return {
            success: false,
            error: `Dispositivo desconocido: ${device.deviceType}`
          };
        }

        const quantity = parseInt(device.quantity) || 1;
        const deviceTime = deviceInfo.estimatedTime * quantity;

        processedDevices.push({
          name: deviceInfo.name,
          type: device.deviceType,
          quantity: quantity,
          unitTime: deviceInfo.estimatedTime,
          estimatedTime: deviceTime,
          complexity: deviceInfo.complexity
        });

        totalBaseTime += deviceTime;

        // Aumentar complejidad según tipo
        if (deviceInfo.complexity === 'high') complexityScore += 2;
        if (deviceInfo.complexity === 'medium') complexityScore += 1;
      }

      // Aplicar multiplicador de complejidad
      const complexityMultiplier = complexityScore > 0
        ? (1 + (complexityScore * 0.1))
        : 1;

      // Calcular tiempo total
      const timeWithComplexity = Math.round(totalBaseTime * complexityMultiplier);
      const contingencyTime = Math.round(timeWithComplexity * config.installations.contingencyBuffer);
      const totalEstimatedTime = timeWithComplexity + contingencyTime;

      const orderId = `ORD-${Date.now()}`;

      // Crear documento en Google Docs
      const googleDocInfo = await googleDocsService.createInstallationDocument(
        projectName,
        processedDevices,
        totalEstimatedTime,
        floorPlanUrl
      );

      // Guardar orden
      const order = {
        id: orderId,
        projectName,
        clientName,
        location,
        status: 'pendiente',
        devices: processedDevices,
        estimatedTime: {
          baseTime: totalBaseTime,
          withComplexity: timeWithComplexity,
          contingency: contingencyTime,
          total: totalEstimatedTime
        },
        complexity: {
          score: complexityScore,
          multiplier: complexityMultiplier.toFixed(2),
          level: this.getComplexityLevel(complexityScore)
        },
        floorPlanUrl,
        notes,
        googleDocId: googleDocInfo?.docId,
        createdAt: new Date(),
        createdBy: 'system'
      };

      this.installations[orderId] = order;
      this.saveInstallations();

      return {
        success: true,
        data: order,
        summary: {
          deviceCount: processedDevices.length,
          totalDevices: processedDevices.reduce((sum, d) => sum + d.quantity, 0),
          estimatedHours: (totalEstimatedTime / 60).toFixed(1),
          estimatedMinutes: totalEstimatedTime,
          complexity: order.complexity.level,
          documentUrl: googleDocInfo?.docId ? `https://docs.google.com/document/d/${googleDocInfo.docId}` : null
        }
      };
    } catch (error) {
      console.error('Error procesando orden:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  getComplexityLevel(score) {
    if (score === 0) return 'Baja';
    if (score <= 2) return 'Media';
    if (score <= 4) return 'Alta';
    return 'Muy Alta';
  }

  /**
   * Obtener orden por ID
   */
  getOrder(orderId) {
    return this.installations[orderId] || null;
  }

  /**
   * Actualizar estado de orden
   */
  updateOrderStatus(orderId, status, notes = '') {
    if (this.installations[orderId]) {
      this.installations[orderId].status = status;
      this.installations[orderId].lastUpdated = new Date();
      if (notes) this.installations[orderId].statusNotes = notes;
      this.saveInstallations();
      return true;
    }
    return false;
  }

  /**
   * Listar todas las órdenes
   */
  listOrders(filter = {}) {
    const orders = Object.values(this.installations);

    if (filter.status) {
      return orders.filter(o => o.status === filter.status);
    }

    if (filter.clientName) {
      return orders.filter(o => o.clientName.toLowerCase().includes(filter.clientName.toLowerCase()));
    }

    return orders;
  }

  /**
   * Obtener lista de dispositivos disponibles
   */
  getAvailableDevices() {
    return Object.keys(this.deviceDatabase).map(key => ({
      id: key,
      ...this.deviceDatabase[key]
    }));
  }

  /**
   * Agregar dispositivo personalizado
   */
  addCustomDevice(deviceType, name, estimatedTime, complexity) {
    this.deviceDatabase[deviceType.toLowerCase()] = {
      name,
      estimatedTime: parseInt(estimatedTime),
      complexity
    };
    return true;
  }
}

module.exports = new InstallationService();
