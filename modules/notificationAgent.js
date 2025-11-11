// modules/notificationAgent.js - Agente de notificaciones automáticas

const cron = require('node-cron');
const config = require('../config/config');
const workerService = require('../services/workerService');

class NotificationAgent {
  constructor() {
    this.tasks = [];
    this.notificationQueue = [];
    this.isRunning = false;
  }

  /**
   * Iniciar el agente de notificaciones
   */
  async start() {
    if (!config.notifications.enabled) {
      console.warn('⚠️  Notificaciones deshabilitadas en configuración');
      return;
    }

    console.log('🚀 Iniciando Agente de Notificaciones...');

    // Programar notificación matutina (8:00 AM - de lunes a viernes)
    this.scheduleMorningNotification();

    // Programar notificación de tarde (3:00 PM - de lunes a viernes)
    this.scheduleAfternoonNotification();

    // Programar recordatorio para trabajadores que no respondieron
    this.scheduleReminderTask();

    this.isRunning = true;
    console.log('✅ Agente de Notificaciones activado');
  }

  /**
   * Programar notificación matutina (8 AM, lunes a viernes)
   */
  scheduleMorningNotification() {
    const [hour, minute] = config.notifications.morningTime.split(':');

    // Cron: minuto hora * * 1-5 (lunes a viernes)
    const cronExpression = `${minute} ${hour} * * 1-5`;

    const task = cron.schedule(cronExpression, async () => {
      console.log('\n📨 [NOTIFICACIÓN MATUTINA] Enviando mensajes a las 08:00...\n');
      await this.sendMorningNotifications();
    });

    this.tasks.push({ name: 'morning', task });
    console.log(`📅 Notificación matutina programada: ${config.notifications.morningTime} (L-V)`);
  }

  /**
   * Programar notificación de tarde (3 PM, lunes a viernes)
   */
  scheduleAfternoonNotification() {
    const [hour, minute] = config.notifications.afternoonTime.split(':');

    const cronExpression = `${minute} ${hour} * * 1-5`;

    const task = cron.schedule(cronExpression, async () => {
      console.log('\n📨 [NOTIFICACIÓN VESPERTINA] Enviando mensajes a las 15:00...\n');
      await this.sendAfternoonNotifications();
    });

    this.tasks.push({ name: 'afternoon', task });
    console.log(`📅 Notificación vespertina programada: ${config.notifications.afternoonTime} (L-V)`);
  }

  /**
   * Programar recordatorios (cada 15 minutos después de notificación)
   */
  scheduleReminderTask() {
    const task = cron.schedule('*/15 * * * *', async () => {
      await this.sendReminders();
    });

    this.tasks.push({ name: 'reminder', task });
    console.log('📅 Recordatorios programados cada 15 minutos');
  }

  /**
   * Enviar notificaciones matutinas
   */
  async sendMorningNotifications() {
    try {
      const workers = workerService.listWorkers({ active: true });

      if (workers.length === 0) {
        console.log('ℹ️  No hay trabajadores activos');
        return;
      }

      for (const worker of workers) {
        const notification = {
          workerId: worker.id,
          type: 'morning',
          message: `Buenos días ${worker.name}! 👋\n\n¿Cómo estás? ¿Todo está correcto? Por favor confirma tu estatus respondiendo a este mensaje.\n\nOpciones:\n✅ OK - Todo bien\n⚠️  PROBLEMA - Necesito ayuda\n❓ ESPERANDO - Esperando instrucciones`,
          timestamp: new Date(),
          expiresIn: config.workers.responseTimeout
        };

        await this.sendNotification(worker, notification);
      }

      console.log(`✅ ${workers.length} notificaciones matutinas enviadas\n`);
    } catch (error) {
      console.error('❌ Error enviando notificaciones matutinas:', error);
    }
  }

  /**
   * Enviar notificaciones vespertinas
   */
  async sendAfternoonNotifications() {
    try {
      const workers = workerService.listWorkers({ active: true });

      if (workers.length === 0) {
        console.log('ℹ️  No hay trabajadores activos');
        return;
      }

      for (const worker of workers) {
        const notification = {
          workerId: worker.id,
          type: 'afternoon',
          message: `Hola ${worker.name}! 👋\n\n¿Cómo ha ido tu día? Por favor, cuéntanos:\n- ¿Qué tareas realizaste?\n- ¿Hubo algún problema?\n- ¿Cuál es tu situación actual?\n\nAquí puedes escribir tu reporte del día.`,
          timestamp: new Date(),
          expiresIn: config.workers.responseTimeout
        };

        await this.sendNotification(worker, notification);
      }

      console.log(`✅ ${workers.length} notificaciones vespertinas enviadas\n`);
    } catch (error) {
      console.error('❌ Error enviando notificaciones vespertinas:', error);
    }
  }

  /**
   * Enviar notificación a un trabajador específico
   */
  async sendNotification(worker, notification) {
    try {
      console.log(`📤 Enviando a ${worker.name} (${worker.notificationMethod}): ${notification.type}`);

      // Aquí integrar con diferentes canales
      switch (worker.notificationMethod) {
        case 'email':
          await this.sendEmailNotification(worker, notification);
          break;
        case 'whatsapp':
          await this.sendWhatsAppNotification(worker, notification);
          break;
        case 'telegram':
          await this.sendTelegramNotification(worker, notification);
          break;
        default:
          await this.sendEmailNotification(worker, notification);
      }

      // Registrar que se envió notificación
      if (!worker.notificationsSent) worker.notificationsSent = [];
      worker.notificationsSent.push({
        type: notification.type,
        sentAt: notification.timestamp,
        expiresAt: new Date(Date.now() + notification.expiresIn)
      });
      worker.lastNotification = notification.timestamp;

      return true;
    } catch (error) {
      console.error(`❌ Error enviando notificación a ${worker.name}:`, error.message);
      return false;
    }
  }

  /**
   * Enviar por Email (simulado)
   */
  async sendEmailNotification(worker, notification) {
    console.log(`   📧 Email → ${worker.email}`);
    console.log(`   Mensaje: ${notification.message.substring(0, 50)}...`);
    // Aquí se integraría con Nodemailer o servicio de email
    return true;
  }

  /**
   * Enviar por WhatsApp (requiere API configurada)
   */
  async sendWhatsAppNotification(worker, notification) {
    console.log(`   💬 WhatsApp → ${worker.phone}`);
    console.log(`   Mensaje: ${notification.message.substring(0, 50)}...`);
    // Aquí se integraría con Twilio o similar
    return true;
  }

  /**
   * Enviar por Telegram (requiere API configurada)
   */
  async sendTelegramNotification(worker, notification) {
    console.log(`   🤖 Telegram → ${worker.phone}`);
    console.log(`   Mensaje: ${notification.message.substring(0, 50)}...`);
    // Aquí se integraría con Telegram Bot API
    return true;
  }

  /**
   * Enviar recordatorios a trabajadores que no respondieron
   */
  async sendReminders() {
    try {
      const nonRespondingMorning = workerService.getNonRespondingWorkers('morning');
      const nonRespondingAfternoon = workerService.getNonRespondingWorkers('afternoon');

      if (nonRespondingMorning.length > 0) {
        console.log(`⏰ Recordando a ${nonRespondingMorning.length} trabajadores por respuesta matutina`);
        // Aquí iría lógica para enviar recordatorios
      }

      if (nonRespondingAfternoon.length > 0) {
        console.log(`⏰ Recordando a ${nonRespondingAfternoon.length} trabajadores por respuesta vespertina`);
        // Aquí iría lógica para enviar recordatorios
      }
    } catch (error) {
      console.error('Error enviando recordatorios:', error);
    }
  }

  /**
   * Enviar notificación manual
   */
  async sendManualNotification(workerId, message) {
    try {
      const worker = workerService.getWorker(workerId);

      if (!worker) {
        return { success: false, error: 'Trabajador no encontrado' };
      }

      const notification = {
        workerId,
        type: 'manual',
        message,
        timestamp: new Date()
      };

      await this.sendNotification(worker, notification);

      return {
        success: true,
        message: `Notificación enviada a ${worker.name}`
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Detener el agente
   */
  stop() {
    this.tasks.forEach(task => task.task.stop());
    this.isRunning = false;
    console.log('🛑 Agente de Notificaciones detenido');
  }

  /**
   * Obtener estado del agente
   */
  getStatus() {
    return {
      running: this.isRunning,
      tasksScheduled: this.tasks.length,
      tasks: this.tasks.map(t => ({ name: t.name, active: true }))
    };
  }
}

module.exports = new NotificationAgent();
