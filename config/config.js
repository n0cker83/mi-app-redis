// config/config.js - Configuración centralizada del sistema

require('dotenv').config();

const config = {
  // Servidor
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',

  // Google Docs API
  googleDocs: {
    projectId: process.env.GOOGLE_PROJECT_ID,
    privateKey: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    clientEmail: process.env.GOOGLE_CLIENT_EMAIL,
    folderId: process.env.GOOGLE_DOCS_FOLDER_ID
  },

  // Notificaciones automáticas
  notifications: {
    enabled: process.env.NOTIFICATION_ENABLED === 'true',
    morningTime: process.env.MORNING_NOTIFICATION_TIME || '08:00',
    afternoonTime: process.env.AFTERNOON_NOTIFICATION_TIME || '15:00',
    timezone: process.env.TIMEZONE || 'UTC'
  },

  // Configuración de trabajadores
  workers: {
    responseTimeout: 3600000, // 1 hora
    autoReminder: true,
    reminderInterval: 900000 // 15 minutos
  },

  // Instalaciones
  installations: {
    defaultTimePerDevice: 30, // minutos
    complexityMultiplier: 1.2, // para instalaciones complejas
    contingencyBuffer: 0.15 // 15% tiempo adicional
  }
};

module.exports = config;
