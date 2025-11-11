# 🚀 Agente de Control de Trabajadores

Sistema automatizado para controlar y gestionar trabajadores, con notificaciones diarias y procesamiento de órdenes de instalación.

## ✨ Características Principales

### 1. **Sistema de Notificaciones Automáticas** 📨
- **Notificación Matutina (8:00 AM)**: Buenos días + verificación de estado
- **Notificación Vespertina (3:00 PM)**: Reporte del día + tareas realizadas
- Únicamente de **lunes a viernes**
- Múltiples canales: Email, WhatsApp, Telegram
- Recordatorios automáticos a trabajadores sin responder

### 2. **Integración con Google Docs** 📄
- Documentos automáticos por trabajador
- Histórico de respuestas guardado en la nube
- Documentos de órdenes de instalación
- Acceso compartido para toda el equipo

### 3. **Procesamiento de Órdenes de Instalación** 🔧
- Análisis automático de dispositivos a instalar
- Cálculo inteligente de tiempo estimado
- 10+ dispositivos predefinidos
- Soporte para dispositivos personalizados
- Factor de complejidad automático
- Generación de documento con plano de instalación

### 4. **Gestión de Trabajadores** 👥
- Registro y perfiles de trabajadores
- Equipos y roles personalizables
- Estado de respuestas en tiempo real
- Histórico completo de actividades
- Desactivación de trabajadores

---

## 🔧 Instalación y Configuración

### Requisitos
- Node.js v14 o superior
- npm o yarn
- Credenciales de Google Docs API (opcional)

### Instalación
```bash
npm install
```

### Configuración de Variables de Entorno

Crear archivo `.env`:
```env
# Servidor
PORT=3000
NODE_ENV=development

# Google Docs API
GOOGLE_PROJECT_ID=your-project-id
GOOGLE_PRIVATE_KEY=your-private-key
GOOGLE_CLIENT_EMAIL=your-client-email
GOOGLE_DOCS_FOLDER_ID=your-folder-id

# Notificaciones
NOTIFICATION_ENABLED=true
MORNING_NOTIFICATION_TIME=08:00
AFTERNOON_NOTIFICATION_TIME=15:00
TIMEZONE=America/Mexico_City
```

### Ejecutar

Desarrollo:
```bash
npm start
# o
npm run dev
```

---

## 📡 API Endpoints

### Trabajadores

#### Registrar Trabajador
```http
POST /api/workers/register
Content-Type: application/json

{
  "name": "Juan Pérez",
  "email": "juan@company.com",
  "phone": "+34612345678",
  "notificationMethod": "email",
  "role": "technician",
  "team": "instalaciones"
}
```

#### Listar Trabajadores
```http
GET /api/workers
GET /api/workers?active=true&team=instalaciones
```

#### Registrar Respuesta de Trabajador
```http
POST /api/workers/{workerId}/response
Content-Type: application/json

{
  "notificationType": "morning",
  "status": "ok",
  "message": "Todo está bien, listo para trabajar"
}
```

#### Resumen de Respuestas del Día
```http
GET /api/workers/summary/today
```

Respuesta:
```json
{
  "success": true,
  "date": "11/11/2024",
  "stats": {
    "totalWorkers": 10,
    "responded": 8,
    "pending": 2,
    "responseRate": "80.0%"
  },
  "data": { ... }
}
```

#### Trabajadores sin Responder
```http
GET /api/workers/non-responding?type=morning
```

#### Enviar Notificación Manual
```http
POST /api/workers/{workerId}/notify
Content-Type: application/json

{
  "message": "Mensaje personalizado al trabajador"
}
```

---

### Órdenes de Instalación

#### Procesar Nueva Orden
```http
POST /api/installations/process
Content-Type: application/json

{
  "projectName": "Centro Comercial Plaza Mayor",
  "clientName": "Administración Plaza Mayor",
  "location": "Avenida Principal 123",
  "devices": [
    {
      "deviceType": "cameras",
      "quantity": 8
    },
    {
      "deviceType": "nvr",
      "quantity": 1
    },
    {
      "deviceType": "cableado",
      "quantity": 1
    }
  ],
  "floorPlanUrl": "https://example.com/plano.pdf",
  "notes": "Instalación de CCTV completa"
}
```

Respuesta:
```json
{
  "success": true,
  "data": {
    "id": "ORD-1234567890",
    "projectName": "Centro Comercial Plaza Mayor",
    "estimatedTime": {
      "baseTime": 245,
      "withComplexity": 269,
      "contingency": 40,
      "total": 309
    },
    "complexity": {
      "score": 3,
      "level": "Alta"
    },
    "devices": [ ... ]
  },
  "summary": {
    "deviceCount": 3,
    "totalDevices": 10,
    "estimatedHours": "5.2",
    "estimatedMinutes": 309,
    "complexity": "Alta"
  }
}
```

#### Obtener Dispositivos Disponibles
```http
GET /api/installations/devices/available
```

#### Agregar Dispositivo Personalizado
```http
POST /api/installations/devices/custom
Content-Type: application/json

{
  "deviceType": "panel_solar",
  "name": "Panel Solar 500W",
  "estimatedTime": 120,
  "complexity": "high"
}
```

#### Listar Órdenes
```http
GET /api/installations
GET /api/installations?status=pendiente
GET /api/installations?clientName=Plaza Mayor
```

#### Actualizar Estado de Orden
```http
PATCH /api/installations/{orderId}/status
Content-Type: application/json

{
  "status": "enProgreso",
  "notes": "Iniciada instalación de cámaras"
}
```

Estados disponibles: `pendiente`, `enProgreso`, `completada`, `cancelada`

#### Estadísticas de Órdenes
```http
GET /api/installations/stats/overview
```

---

### Control del Agente

#### Estado del Agente
```http
GET /api/agent/status
```

#### Iniciar Agente
```http
POST /api/agent/start
```

#### Detener Agente
```http
POST /api/agent/stop
```

---

## 📊 Base de Datos

### Estructura de Trabajadores (`data/workers.json`)
```json
{
  "WRK-001": {
    "id": "WRK-001",
    "name": "Juan Pérez",
    "email": "juan@company.com",
    "phone": "+34612345678",
    "notificationMethod": "email",
    "role": "technician",
    "team": "instalaciones",
    "active": true,
    "totalResponses": 0,
    "lastNotification": null,
    "lastResponse": null
  }
}
```

### Estructura de Órdenes (`data/installations.json`)
```json
{
  "ORD-1234567890": {
    "id": "ORD-1234567890",
    "projectName": "Nombre del Proyecto",
    "clientName": "Cliente",
    "status": "pendiente",
    "devices": [ ... ],
    "estimatedTime": {
      "baseTime": 245,
      "withComplexity": 269,
      "contingency": 40,
      "total": 309
    },
    "complexity": {
      "score": 3,
      "level": "Alta"
    },
    "floorPlanUrl": "url-a-imagen-plano",
    "createdAt": "2024-01-11T10:30:00Z"
  }
}
```

---

## 🎯 Dispositivos Disponibles

| ID | Nombre | Tiempo Est. | Complejidad |
|---|---|---|---|
| routers | Router WiFi | 15 min | Baja |
| switches | Switch de Red | 20 min | Baja |
| cameras | Cámara IP | 25 min | Media |
| nvr | NVR (Grabador) | 45 min | Alta |
| cableado | Instalación de Cableado | 60 min | Alta |
| poe_injector | Inyector PoE | 15 min | Baja |
| panel_control | Panel de Control | 50 min | Alta |
| sensores | Sensores de Movimiento | 15 min | Baja |
| alarma | Sistema de Alarma | 40 min | Media |
| biometria | Sistema Biométrico | 35 min | Alta |

---

## 🔐 Seguridad

- ✅ Validación de entrada en todos los endpoints
- ✅ CORS habilitado
- ✅ Manejo de errores global
- ✅ Logs de actividad
- ⚠️ Se recomienda agregar autenticación (JWT) en producción
- ⚠️ Usar variables de entorno para credenciales sensibles

---

## 📝 Ejemplos de Uso

### Crear un flujo completo

1. **Registrar trabajadores**
```bash
curl -X POST http://localhost:3000/api/workers/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Juan Pérez",
    "email": "juan@company.com",
    "phone": "+34612345678",
    "notificationMethod": "email"
  }'
```

2. **Procesar orden de instalación**
```bash
curl -X POST http://localhost:3000/api/installations/process \
  -H "Content-Type: application/json" \
  -d '{
    "projectName": "Centro Comercial",
    "clientName": "Administración",
    "devices": [
      {"deviceType": "cameras", "quantity": 8},
      {"deviceType": "nvr", "quantity": 1}
    ]
  }'
```

3. **Ver resumen del día**
```bash
curl http://localhost:3000/api/workers/summary/today
```

---

## 🐛 Troubleshooting

### Las notificaciones no se envían
- Verificar que `NOTIFICATION_ENABLED=true` en `.env`
- Revisar logs para errores de configuración
- Confirmar que la zona horaria es correcta

### Google Docs no funciona
- Validar credenciales en `.env`
- Comprobar permisos de acceso a la carpeta
- Las respuestas se guardarán localmente si Google Docs no está configurado

### Problema con ciertos dispositivos
- Verificar la ortografía del `deviceType`
- Usar `GET /api/installations/devices/available` para ver dispositivos válidos
- Crear dispositivo personalizado si no existe

---

## 📚 Estructura del Proyecto

```
mi-app-redis/
├── config/
│   └── config.js              # Configuración centralizada
├── modules/
│   └── notificationAgent.js    # Agente de notificaciones
├── services/
│   ├── googleDocsService.js    # Integración Google Docs
│   ├── workerService.js        # Gestión de trabajadores
│   └── installationService.js  # Procesamiento de órdenes
├── routes/
│   ├── workerRoutes.js         # Endpoints de trabajadores
│   └── installationRoutes.js   # Endpoints de instalaciones
├── data/
│   ├── workers.json            # Base de datos de trabajadores
│   ├── installations.json      # Base de datos de órdenes
│   └── responses.json          # Histórico de respuestas
├── .env.example                # Plantilla de configuración
├── index.js                    # Punto de entrada
├── server.js                   # API de alarmas (original)
└── package.json
```

---

## 🚀 Próximas Mejoras

- [ ] Autenticación JWT
- [ ] Base de datos SQL/NoSQL
- [ ] Dashboard web
- [ ] Integración con Twilio (SMS)
- [ ] Reportes automáticos por email
- [ ] Webhooks para eventos
- [ ] Sistema de asignación automática de tareas
- [ ] Notificaciones por push

---

## 📞 Soporte

Para problemas o sugerencias, contactar al equipo de desarrollo.

---

**Versión:** 1.0.0
**Última actualización:** Noviembre 2024
