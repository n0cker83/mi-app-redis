// services/googleDocsService.js - Integración con Google Docs API

const { google } = require('googleapis');
const config = require('../config/config');

class GoogleDocsService {
  constructor() {
    this.auth = null;
    this.docs = null;
    this.drive = null;
    this.initialized = false;
  }

  async initialize() {
    try {
      if (!config.googleDocs.projectId || !config.googleDocs.privateKey) {
        console.warn('⚠️  Google Docs no configurado. Usando almacenamiento local.');
        return false;
      }

      const auth = new google.auth.JWT({
        email: config.googleDocs.clientEmail,
        key: config.googleDocs.privateKey,
        scopes: [
          'https://www.googleapis.com/auth/documents',
          'https://www.googleapis.com/auth/drive'
        ]
      });

      this.auth = auth;
      this.docs = google.docs({ version: 'v1', auth });
      this.drive = google.drive({ version: 'v3', auth });
      this.initialized = true;
      console.log('✅ Google Docs API inicializado');
      return true;
    } catch (error) {
      console.error('❌ Error inicializando Google Docs:', error.message);
      return false;
    }
  }

  async createWorkerReportDocument(workerName, workerEmail) {
    try {
      if (!this.initialized) return null;

      const documentTitle = `Reporte ${workerName} - ${new Date().toLocaleDateString()}`;

      // Crear documento
      const document = await this.docs.documents.create({
        requestBody: {
          title: documentTitle
        }
      });

      const docId = document.data.documentId;

      // Agregar contenido inicial
      await this.docs.documents.batchUpdate({
        documentId: docId,
        requestBody: {
          requests: [
            {
              insertText: {
                text: `REPORTE DE ACTIVIDADES - ${workerName}\n\n`,
                location: { index: 1 }
              }
            },
            {
              insertText: {
                text: `Trabajador: ${workerName}\nEmail: ${workerEmail}\nFecha: ${new Date().toLocaleDateString()}\n\n`,
                location: { index: 50 }
              }
            }
          ]
        }
      });

      // Mover a carpeta si está configurada
      if (config.googleDocs.folderId) {
        await this.drive.files.update({
          fileId: docId,
          addParents: config.googleDocs.folderId,
          fields: 'id, parents'
        });
      }

      console.log(`📄 Documento creado: ${documentTitle}`);
      return {
        docId,
        title: documentTitle,
        createdAt: new Date()
      };
    } catch (error) {
      console.error('❌ Error creando documento:', error.message);
      return null;
    }
  }

  async appendToDocument(docId, workerName, message, timestamp = new Date()) {
    try {
      if (!this.initialized || !docId) return false;

      const content = `\n[${timestamp.toLocaleTimeString()}] ${workerName}:\n${message}\n`;

      await this.docs.documents.batchUpdate({
        documentId: docId,
        requestBody: {
          requests: [
            {
              insertText: {
                text: content,
                location: { index: 1 }
              }
            }
          ]
        }
      });

      return true;
    } catch (error) {
      console.error('❌ Error agregando contenido:', error.message);
      return false;
    }
  }

  async createInstallationDocument(projectName, devices, estimatedTime, floorPlanUrl) {
    try {
      if (!this.initialized) return null;

      const documentTitle = `Instalación: ${projectName} - ${new Date().toLocaleDateString()}`;

      const document = await this.docs.documents.create({
        requestBody: {
          title: documentTitle
        }
      });

      const docId = document.data.documentId;

      const content = `ORDEN DE INSTALACIÓN\n\nProyecto: ${projectName}\nFecha: ${new Date().toLocaleDateString()}\nTiempo Estimado: ${estimatedTime} minutos\n\nDISPOSITIVOS A INSTALAR:\n`;

      await this.docs.documents.batchUpdate({
        documentId: docId,
        requestBody: {
          requests: [
            {
              insertText: {
                text: content,
                location: { index: 1 }
              }
            }
          ]
        }
      });

      // Agregar dispositivos
      let deviceText = '';
      devices.forEach((device, index) => {
        deviceText += `\n${index + 1}. ${device.name} (Cantidad: ${device.quantity}, Tiempo: ${device.estimatedTime}min)`;
      });

      await this.docs.documents.batchUpdate({
        documentId: docId,
        requestBody: {
          requests: [
            {
              insertText: {
                text: deviceText,
                location: { index: 1 }
              }
            }
          ]
        }
      });

      if (floorPlanUrl) {
        await this.docs.documents.batchUpdate({
          documentId: docId,
          requestBody: {
            requests: [
              {
                insertText: {
                  text: `\n\nPLANO DE INSTALACIÓN:\n${floorPlanUrl}`,
                  location: { index: 1 }
                }
              }
            ]
          }
        });
      }

      // Mover a carpeta
      if (config.googleDocs.folderId) {
        await this.drive.files.update({
          fileId: docId,
          addParents: config.googleDocs.folderId,
          fields: 'id, parents'
        });
      }

      console.log(`📄 Orden de instalación creada: ${documentTitle}`);
      return {
        docId,
        title: documentTitle,
        createdAt: new Date()
      };
    } catch (error) {
      console.error('❌ Error creando orden:', error.message);
      return null;
    }
  }

  async listDocuments() {
    try {
      if (!this.initialized) return [];

      const result = await this.drive.files.list({
        q: `'${config.googleDocs.folderId}' in parents`,
        spaces: 'drive',
        fields: 'files(id, name, createdTime)',
        pageSize: 20
      });

      return result.data.files || [];
    } catch (error) {
      console.error('❌ Error listando documentos:', error.message);
      return [];
    }
  }
}

module.exports = new GoogleDocsService();
