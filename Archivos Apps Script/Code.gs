// ==========================================================================
// HUELLITAS ETERNAS - Code.gs
// Sistema de Gestión de Solicitudes para Crematorio de Mascotas
// ==========================================================================

const SHEET_NAME = 'Citas';
const TIME_SLOTS = [];
const FIELD_LIMITS = { 
  paciente: 100, 
  telefono: 20, 
  sucursal: 150, 
  servicio: 150, 
  notas: 1000,
  direccion: 300
};
const RATE_LIMIT_MINUTES = 5;

// ==========================================================================
// MÓDULO DE ADMINISTRACIÓN
// ==========================================================================

const USERS_SHEET_NAME = 'Usuarios';
const SESSION_DURATION_SECONDS = 21600; // 6 horas
const ESTADOS_VALIDOS = ['Pendiente', 'En proceso', 'Completado', 'Cancelado'];

const SUCURSALES = [
  'Huellitas Eternas - Oaxaca'
];

const SERVICIOS = [
  'Cremación Individual',
  'Urnas Personalizadas',
  'Certificado Conmemorativo',
  'Acta de Huella Eterna',
  'Servicio de Despedida Asistida',
  'Recolección a Domicilio',
  'Servicio de Eutanasia',
  'Acompañamiento Empático y Humano'
];

const BRAND_NAME = 'Huellitas Eternas';
const BRAND_PHONE = '951 504 4267';

// Respaldo semanal
const BACKUP_FOLDER_NAME = 'Respaldos CRM - Huellitas Eternas';
const MAX_BACKUPS_TO_KEEP = 12;

// ==========================================================================
// FUNCIONES DE UTILERÍA
// ==========================================================================

function sanitizeForSheet(value, maxLength) {
  if (value === null || value === undefined) return '';
  let str = String(value).trim();
  if (/^[=+\-@]/.test(str)) {
    str = "'" + str;
  }
  if (maxLength && str.length > maxLength) {
    str = str.substring(0, maxLength);
  }
  return str;
}

function isValidPhone(telefono) {
  const digits = String(telefono || '').replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

function hasRecentDuplicateRequest(telefono) {
  const sheet = getSheet();
  const values = sheet.getDataRange().getValues();
  const digits = String(telefono || '').replace(/\D/g, '');
  const cutoff = new Date(Date.now() - RATE_LIMIT_MINUTES * 60 * 1000);

  for (let i = values.length - 1; i >= 1; i--) {
    const rowPhoneDigits = String(values[i][1] || '').replace(/\D/g, '');
    const rowTimestamp = values[i][10];
    if (rowPhoneDigits && rowPhoneDigits === digits && rowTimestamp) {
      const ts = new Date(rowTimestamp);
      if (!isNaN(ts.getTime()) && ts > cutoff) {
        return true;
      }
    }
  }
  return false;
}

function normalizeDate(val) {
  if (!val) return '';
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  const str = String(val).trim();
  if (str.includes('T')) {
    return str.split('T')[0];
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return str;
  }
  const d = new Date(str);
  if (!isNaN(d.getTime())) {
    return Utilities.formatDate(d, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  }
  return str;
}

function normalizeTime(val) {
  if (!val) return '';
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), 'HH:mm');
  }
  let str = String(val).trim();
  const parts = str.split(':');
  if (parts.length >= 2) {
    let h = parts[0].padStart(2, '0');
    let m = parts[1].padStart(2, '0');
    return `${h}:${m}`;
  }
  return str;
}

// ==========================================================================
// DOGET Y DOPOST
// ==========================================================================

function doGet(e) {
  try {
    const adminDeploymentUrl = PropertiesService.getScriptProperties().getProperty('ADMIN_DEPLOYMENT_URL');
    const currentUrl = ScriptApp.getService().getUrl();

    if (adminDeploymentUrl && currentUrl === adminDeploymentUrl) {
      return HtmlService.createHtmlOutputFromFile('Admin')
        .setTitle('Panel Administrativo - Huellitas Eternas')
        .addMetaTag('viewport', 'width=device-width, initial-scale=1')
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
    }

    if (!e || !e.parameter) {
      return buildResponse({
        error: 'Solicitud inválida. Se requieren parámetros.',
        help: 'Usa ?action=getCitas&fecha=YYYY-MM-DD&sucursal=Nombre'
      }, false);
    }

    const action = e.parameter.action;

    if (!action) {
      return buildResponse({
        message: 'API de Solicitudes funcionando correctamente',
        actions: ['getCitas', 'getHorariosDisponibles', 'testConnection']
      }, true);
    }

    switch (action) {
      case 'getCitas':
        return handleGetCitas(e);
      case 'getHorariosDisponibles':
        return handleGetHorariosDisponibles(e);
      case 'testConnection':
        return buildResponse({ message: 'Conexión exitosa' }, true);
      default:
        return buildResponse({
          error: 'Acción no válida',
          actions: ['getCitas', 'getHorariosDisponibles', 'testConnection']
        }, false);
    }
  } catch (error) {
    console.error('Error en doGet:', error);
    return buildResponse({
      error: error.toString(),
      stack: error.stack
    }, false);
  }
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return buildResponse({
        error: 'Solicitud POST inválida. Se requiere JSON en el cuerpo.'
      }, false);
    }

    const request = JSON.parse(e.postData.contents);
    const action = request.action;
    const data = request.data;

    if (!action) {
      return buildResponse({
        error: 'Se requiere el campo "action" en la solicitud'
      }, false);
    }

    switch (action) {
      case 'crearCita':
        return handleCrearCita(data);
      case 'registrarVisita':
        return handleRegistrarVisita(data);
      default:
        return buildResponse({
          error: 'Acción POST no válida',
          actions: ['crearCita', 'registrarVisita']
        }, false);
    }
  } catch (error) {
    console.error('Error en doPost:', error);
    return buildResponse({
      error: error.toString(),
      stack: error.stack
    }, false);
  }
}

// ==========================================================================
// MANEJADORES DE SOLICITUDES
// ==========================================================================

function handleRegistrarVisita(data) {
  if (!data || !data.pagina) {
    return buildResponse({
      error: 'Se requiere el parámetro "pagina" dentro de "data".'
    }, false);
  }

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName("Visitas");

  if (!sheet) {
    sheet = ss.insertSheet("Visitas");
    sheet.appendRow(["Fecha y Hora", "Página", "Navegador / Dispositivo", "Origen (Referrer)"]);
  }

  sheet.appendRow([
    new Date(),
    data.pagina,
    data.userAgent || "No detectado",
    data.referrer || "Acceso directo"
  ]);

  return buildResponse({
    success: true,
    message: 'Visita registrada correctamente'
  }, true);
}

function handleGetCitas(e) {
  const fecha = e.parameter.fecha;
  const sucursal = e.parameter.sucursal;

  if (!fecha) {
    return buildResponse({ error: 'Se requiere el parámetro "fecha"' }, false);
  }
  if (!sucursal) {
    return buildResponse({ error: 'Se requiere el parámetro "sucursal"' }, false);
  }

  const citas = getCitasFromSheet(fecha, sucursal);
  return buildResponse(citas, true);
}

function handleGetHorariosDisponibles(e) {
  const fecha = e.parameter.fecha;
  const sucursal = e.parameter.sucursal;

  if (!fecha) {
    return buildResponse({ error: 'Se requiere el parámetro "fecha"' }, false);
  }
  if (!sucursal) {
    return buildResponse({ error: 'Se requiere el parámetro "sucursal"' }, false);
  }

  const citasOcupadas = getCitasFromSheet(fecha, sucursal);
  const horariosOcupados = citasOcupadas.map(c => normalizeTime(c.hora));

  const horariosDisponibles = TIME_SLOTS.filter(
    hora => !horariosOcupados.includes(normalizeTime(hora))
  );

  return buildResponse({
    fecha: normalizeDate(fecha),
    sucursal: sucursal,
    disponibles: horariosDisponibles,
    ocupados: horariosOcupados
  }, true);
}

function handleCrearCita(data) {
  const required = ['paciente', 'telefono', 'sucursal', 'servicio', 'fecha', 'hora'];
  const missing = required.filter(field => !data[field]);

  if (missing.length > 0) {
    return buildResponse({
      error: 'Faltan campos requeridos',
      missing: missing,
      required: required
    }, false);
  }

  const paciente = sanitizeForSheet(data.paciente, FIELD_LIMITS.paciente);
  const telefono = sanitizeForSheet(data.telefono, FIELD_LIMITS.telefono);
  const sucursal = sanitizeForSheet(data.sucursal, FIELD_LIMITS.sucursal);
  const servicio = sanitizeForSheet(data.servicio, FIELD_LIMITS.servicio);
  const notas = sanitizeForSheet(data.notas, FIELD_LIMITS.notas);
  const estado = sanitizeForSheet(data.estado) || 'Pendiente';
  const fecha = data.fecha;
  const hora = data.hora;
  
  // Campos de ubicación (recolección)
  const calle = sanitizeForSheet(data.calle || '', FIELD_LIMITS.direccion);
  const numero = sanitizeForSheet(data.numero || '', FIELD_LIMITS.direccion);
  const colonia = sanitizeForSheet(data.colonia || '', FIELD_LIMITS.direccion);
  const ciudad = sanitizeForSheet(data.ciudad || '', FIELD_LIMITS.direccion);
  const tipo = sanitizeForSheet(data.tipo || 'recoleccion', 20); // 'recoleccion' o 'cita'

  // Construir dirección completa para notas
  let direccionCompleta = '';
  if (tipo === 'recoleccion' && calle) {
    direccionCompleta = `${calle} ${numero || ''}, ${colonia || ''}, ${ciudad || ''}`.trim();
  }

  if (!isValidPhone(telefono)) {
    return buildResponse({ error: 'El teléfono debe tener entre 10 y 15 dígitos' }, false);
  }

  const fechaNorm = normalizeDate(fecha);
  const horaNorm = normalizeTime(hora);

  if (hasRecentDuplicateRequest(telefono)) {
    return buildResponse({
      error: 'Ya recibimos una solicitud reciente con este teléfono. Espera unos minutos antes de intentar de nuevo.'
    }, false);
  }

  // Validar duplicado de horario
  const citasExistentes = getCitasFromSheet(fechaNorm, sucursal);
  if (citasExistentes.some(c => normalizeTime(c.hora) === horaNorm)) {
    return buildResponse({
      error: 'Este horario ya está ocupado para la sucursal seleccionada',
      fecha: fechaNorm,
      sucursal: sucursal,
      hora: horaNorm
    }, false);
  }

  // Guardar en la hoja
  const sheet = getSheet();
  const nextRow = sheet.getLastRow() + 1;

  // Columnas: Paciente, Teléfono, Sucursal, Servicio, Fecha, Hora, Notas, Estado, Tipo, Calle, Número, Colonia, Ciudad, Dirección Completa, Timestamp, UUID
  const rowData = [
    paciente,
    "'" + telefono,
    sucursal,
    servicio,
    fechaNorm,
    horaNorm,
    notas,
    estado,
    tipo, // Columna 9: Tipo (recoleccion/cita)
    calle, // Columna 10: Calle
    numero, // Columna 11: Número
    colonia, // Columna 12: Colonia
    ciudad, // Columna 13: Ciudad
    direccionCompleta, // Columna 14: Dirección completa
    new Date().toISOString(), // Columna 15: Timestamp
    Utilities.getUuid() // Columna 16: UUID
  ];

  sheet.getRange(nextRow, 1, 1, rowData.length).setValues([rowData]);

  // =========================================================================
  // 📧 ENVÍO DE NOTIFICACIÓN POR CORREO
  // =========================================================================
  try {
    const emailDestino = 'juanposicionsatelital@gmail.com, crematoriumitla@gmail.com';
    const asunto = `🐾 Nueva Solicitud: ${paciente} - ${fechaNorm}`;

    let tipoTexto = tipo === 'recoleccion' ? 'Recolección a domicilio' : 'Cita en sucursal';
    let direccionTexto = direccionCompleta || 'No aplica (cita en sucursal)';

    const htmlBody = `
      <div style="font-family: 'Inter', Arial, sans-serif; max-width: 600px; border: 1px solid #E8E0D8; padding: 20px; border-radius: 8px; background: #FDF8F5;">
        <h2 style="font-family: 'Playfair Display', serif; color: #3D2B1F; border-bottom: 2px solid #8B6B4D; padding-bottom: 8px;">
          🐾 Nueva Solicitud - Huellitas Eternas
        </h2>
        <p style="color: #7A6B5D;">Se ha recibido una nueva solicitud desde el sitio web con los siguientes detalles:</p>
        <table style="width: 100%; border-collapse: collapse; margin-top: 15px;">
          <tr><td style="padding: 8px; font-weight: bold; background-color: #F5EDE6;">Solicitante:</td><td style="padding: 8px;">${paciente}</td></tr>
          <tr><td style="padding: 8px; font-weight: bold; background-color: #F5EDE6;">Teléfono:</td><td style="padding: 8px;">${telefono}</td></tr>
          <tr><td style="padding: 8px; font-weight: bold; background-color: #F5EDE6;">Servicio:</td><td style="padding: 8px;">${servicio}</td></tr>
          <tr><td style="padding: 8px; font-weight: bold; background-color: #F5EDE6;">Fecha:</td><td style="padding: 8px;">${fechaNorm}</td></tr>
          <tr><td style="padding: 8px; font-weight: bold; background-color: #F5EDE6;">Hora:</td><td style="padding: 8px;">${horaNorm} hrs</td></tr>
          <tr><td style="padding: 8px; font-weight: bold; background-color: #F5EDE6;">Tipo:</td><td style="padding: 8px;">${tipoTexto}</td></tr>
          <tr><td style="padding: 8px; font-weight: bold; background-color: #F5EDE6;">Dirección:</td><td style="padding: 8px;">${direccionTexto}</td></tr>
          <tr><td style="padding: 8px; font-weight: bold; background-color: #F5EDE6;">Estatus:</td><td style="padding: 8px;"><span style="background-color: #E8D5B5; padding: 3px 8px; border-radius: 4px; font-weight: bold;">${estado}</span></td></tr>
          <tr><td style="padding: 8px; font-weight: bold; background-color: #F5EDE6;">Notas:</td><td style="padding: 8px;">${notas || '—'}</td></tr>
        </table>
        <p style="margin-top: 20px; font-size: 0.9rem; color: #7A6B5D; text-align: center; border-top: 1px solid #E8E0D8; padding-top: 15px;">
          Honramos su vida, celebramos su amor.
        </p>
      </div>
    `;

    MailApp.sendEmail({
      to: emailDestino,
      subject: asunto,
      htmlBody: htmlBody
    });
  } catch (e) {
    console.error('Error al enviar la notificación por correo:', e);
  }
  // =========================================================================

  return buildResponse({
    success: true,
    message: 'Solicitud registrada correctamente',
    data: {
      paciente,
      telefono,
      sucursal,
      servicio,
      fecha: fechaNorm,
      hora: horaNorm,
      notas,
      estado,
      tipo,
      calle,
      numero,
      colonia,
      ciudad,
      direccion: direccionCompleta
    }
  }, true);
}

// ==========================================================================
// FUNCIONES DE HOJA DE CÁLCULO
// ==========================================================================

function getCitasFromSheet(fecha, sucursal) {
  const sheet = getSheet();
  const values = sheet.getDataRange().getValues();
  const displayValues = sheet.getDataRange().getDisplayValues();

  if (values.length < 2) return [];

  const targetFecha = normalizeDate(fecha);
  const targetSucursal = String(sucursal).trim().toLowerCase();

  const citas = [];

  for (let i = 1; i < values.length; i++) {
    const rowVal = values[i];
    const rowDisp = displayValues[i];

    if (!rowVal[0] && !rowDisp[0]) continue;

    const cellFecha = normalizeDate(rowVal[4] || rowDisp[4]);
    const cellSucursal = String(rowVal[2] || rowDisp[2]).trim().toLowerCase();

    if (cellFecha === targetFecha && cellSucursal === targetSucursal) {
      citas.push({
        paciente: String(rowDisp[0] || ''),
        telefono: String(rowDisp[1] || ''),
        sucursal: String(rowDisp[2] || ''),
        servicio: String(rowDisp[3] || ''),
        fecha: cellFecha,
        hora: normalizeTime(rowVal[5] || rowDisp[5]),
        notas: String(rowDisp[6] || ''),
        estado: String(rowDisp[7] || 'Pendiente'),
        tipo: String(rowDisp[8] || 'recoleccion'),
        calle: String(rowDisp[9] || ''),
        numero: String(rowDisp[10] || ''),
        colonia: String(rowDisp[11] || ''),
        ciudad: String(rowDisp[12] || ''),
        direccion: String(rowDisp[13] || '')
      });
    }
  }

  return citas;
}

function getSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    const headers = [
      'Paciente',
      'Teléfono',
      'Sucursal',
      'Servicio',
      'Fecha',
      'Hora',
      'Notas',
      'Estado',
      'Tipo', // 'recoleccion' o 'cita'
      'Calle',
      'Número',
      'Colonia',
      'Ciudad',
      'Dirección Completa',
      'Timestamp',
      'UUID'
    ];
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
  }

  return sheet;
}

function buildResponse(data, success = true) {
  return ContentService
    .createTextOutput(JSON.stringify({
      status: success ? 'success' : 'error',
      data: data
    }))
    .setMimeType(ContentService.MimeType.JSON);
}

function testConnection() {
  try {
    const sheet = getSheet();
    const lastRow = sheet.getLastRow();

    Logger.log('✅ Conexión exitosa a la hoja de cálculo');
    Logger.log(`📊 Solicitudes registradas: ${lastRow - 1}`);

    return buildResponse({
      message: 'Conexión exitosa',
      solicitudesRegistradas: lastRow - 1,
      sheetName: SHEET_NAME
    }, true);
  } catch (error) {
    Logger.log('❌ Error:', error);
    return buildResponse({
      error: error.toString()
    }, false);
  }
}

// ==========================================================================
// CONFIGURACIÓN DE URL DEL PANEL
// ==========================================================================

function configurarUrlAdmin() {
  // 🔧 EDITA ESTE VALOR ANTES DE EJECUTAR: pega aquí la URL de tu implementación del panel
  const urlDelPanelAdmin = 'https://script.google.com/macros/s/AKfycbzqQKIpr3NDUnzEkHERxrdaGLvusjmAqr5tBF4STHS_XxpoCqYV-GPUwIg7e5ulqwGb/exec';

  PropertiesService.getScriptProperties().setProperty('ADMIN_DEPLOYMENT_URL', urlDelPanelAdmin.trim());
  Logger.log('✅ URL del panel administrativo configurada: ' + urlDelPanelAdmin.trim());
}

function getTestUrl() {
  const url = ScriptApp.getService().getUrl();
  return url + '?action=testConnection';
}

// ==========================================================================
// AUTENTICACIÓN Y SESIONES DEL PANEL ADMINISTRATIVO
// ==========================================================================

function getUsersSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(USERS_SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(USERS_SHEET_NAME);
    const headers = ['Nombre', 'Email', 'PasswordHash', 'Salt', 'Rol', 'Activo', 'FechaCreacion'];
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
    sheet.hideSheet();
  }

  return sheet;
}

function generarSalt_() {
  return Utilities.getUuid();
}

function hashPassword_(password, salt) {
  const raw = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(password) + String(salt), Utilities.Charset.UTF_8);
  return Utilities.base64Encode(raw);
}

function findUserByEmail_(email) {
  const sheet = getUsersSheet_();
  const values = sheet.getDataRange().getValues();
  const target = String(email || '').trim().toLowerCase();

  for (let i = 1; i < values.length; i++) {
    const rowEmail = String(values[i][1] || '').trim().toLowerCase();
    if (rowEmail && rowEmail === target) {
      return {
        rowIndex: i + 1,
        nombre: values[i][0],
        email: values[i][1],
        passwordHash: values[i][2],
        salt: values[i][3],
        rol: values[i][4],
        activo: values[i][5] === true || values[i][5] === 'TRUE'
      };
    }
  }
  return null;
}

function crearOActualizarUsuario_(nombre, email, passwordPlano, rol, activo) {
  const sheet = getUsersSheet_();
  const salt = generarSalt_();
  const hash = hashPassword_(passwordPlano, salt);
  const existente = findUserByEmail_(email);

  if (existente) {
    sheet.getRange(existente.rowIndex, 1, 1, 6).setValues([[nombre, email, hash, salt, rol, activo]]);
  } else {
    sheet.appendRow([nombre, email, hash, salt, rol, activo, new Date().toISOString()]);
  }
}

function crearPrimerAdmin() {
  const props = PropertiesService.getScriptProperties();
  if (props.getProperty('SETUP_COMPLETE') === 'true') {
    throw new Error('La configuración inicial ya se completó. Usa el panel para crear más usuarios.');
  }

  // 🔧 EDITA ESTOS TRES VALORES ANTES DE EJECUTAR:
  const nombre = 'Administrador Huellitas Eternas';
  const email = 'admin@huellitaseternas.com';
  const passwordPlano = 'huellitas2024';

  crearOActualizarUsuario_(nombre, email, passwordPlano, 'admin', true);
  props.setProperty('SETUP_COMPLETE', 'true');
  Logger.log('✅ Usuario administrador creado: ' + email + ' — ¡cambia la contraseña por defecto desde el panel!');
}

function crearUsuarioAdmin(token, nombre, email, passwordPlano, rol) {
  const session = validateToken_(token);
  if (session.rol !== 'admin') {
    throw new Error('No tienes permisos para crear usuarios');
  }
  if (!nombre || !email || !passwordPlano) {
    throw new Error('Nombre, correo y contraseña son obligatorios');
  }
  const rolFinal = rol === 'admin' ? 'admin' : 'staff';
  crearOActualizarUsuario_(nombre.trim(), email.trim(), passwordPlano, rolFinal, true);
  return { success: true };
}

function createSessionToken_(email, nombre, rol) {
  const token = Utilities.getUuid();
  const cache = CacheService.getScriptCache();
  cache.put('session_' + token, JSON.stringify({ email, nombre, rol }), SESSION_DURATION_SECONDS);
  return token;
}

function validateToken_(token) {
  if (!token) {
    throw new Error('Sesión no válida. Inicia sesión nuevamente.');
  }
  const cache = CacheService.getScriptCache();
  const payload = cache.get('session_' + token);
  if (!payload) {
    throw new Error('Tu sesión expiró. Inicia sesión nuevamente.');
  }
  return JSON.parse(payload);
}

function loginWithPassword(email, password) {
  const user = findUserByEmail_(email);
  if (!user || !user.activo) {
    throw new Error('Correo o contraseña incorrectos');
  }
  const hash = hashPassword_(password, user.salt);
  if (hash !== user.passwordHash) {
    throw new Error('Correo o contraseña incorrectos');
  }
  const token = createSessionToken_(user.email, user.nombre, user.rol);
  return { token: token, nombre: user.nombre, email: user.email, rol: user.rol };
}

function checkGoogleSession() {
  try {
    const email = Session.getActiveUser().getEmail();
    if (!email) return { authenticated: false };

    const user = findUserByEmail_(email);
    if (user && user.activo) {
      const token = createSessionToken_(user.email, user.nombre, user.rol);
      return { authenticated: true, token: token, nombre: user.nombre, email: user.email };
    }
    return { authenticated: false };
  } catch (err) {
    return { authenticated: false };
  }
}

function logout(token) {
  if (token) {
    CacheService.getScriptCache().remove('session_' + token);
  }
  return true;
}

function getConfigListas(token) {
  validateToken_(token);
  return {
    sucursales: SUCURSALES,
    servicios: SERVICIOS,
    estados: ESTADOS_VALIDOS,
    horarios: TIME_SLOTS
  };
}

// ==========================================================================
// CRUD DE SOLICITUDES PARA EL PANEL
// ==========================================================================

function getCitaRowByUuid_(uuid) {
  const sheet = getSheet();
  const values = sheet.getDataRange().getValues();
  for (let i = 1; i < values.length; i++) {
    if (values[i][15] && String(values[i][15]) === String(uuid)) {
      return { rowIndex: i + 1, row: values[i] };
    }
  }
  return null;
}

function adminGetCitas(token, filtros) {
  validateToken_(token);
  filtros = filtros || {};

  const sheet = getSheet();
  const values = sheet.getDataRange().getValues();
  const displayValues = sheet.getDataRange().getDisplayValues();
  const citas = [];

  for (let i = 1; i < values.length; i++) {
    const rowVal = values[i];
    const rowDisp = displayValues[i];
    if (!rowVal[15]) continue;

    const cita = {
      uuid: String(rowVal[15]),
      paciente: String(rowDisp[0] || ''),
      telefono: String(rowDisp[1] || ''),
      sucursal: String(rowDisp[2] || ''),
      servicio: String(rowDisp[3] || ''),
      fecha: normalizeDate(rowVal[4] || rowDisp[4]),
      hora: normalizeTime(rowVal[5] || rowDisp[5]),
      notas: String(rowDisp[6] || ''),
      estado: String(rowDisp[7] || 'Pendiente'),
      tipo: String(rowDisp[8] || 'recoleccion'),
      calle: String(rowDisp[9] || ''),
      numero: String(rowDisp[10] || ''),
      colonia: String(rowDisp[11] || ''),
      ciudad: String(rowDisp[12] || ''),
      direccion: String(rowDisp[13] || '')
    };

    if (filtros.fecha && cita.fecha !== normalizeDate(filtros.fecha)) continue;
    if (filtros.sucursal && cita.servicio.toLowerCase() !== String(filtros.sucursal).toLowerCase()) continue;
    if (filtros.estado && cita.estado.toLowerCase() !== String(filtros.estado).toLowerCase()) continue;
    if (filtros.busqueda) {
      const q = String(filtros.busqueda).toLowerCase();
      if (!cita.paciente.toLowerCase().includes(q) && !cita.telefono.includes(q)) continue;
    }

    citas.push(cita);
  }

  citas.sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
  return citas;
}

function adminUpdateEstado(token, uuid, nuevoEstado) {
  validateToken_(token);
  if (ESTADOS_VALIDOS.indexOf(nuevoEstado) === -1) {
    throw new Error('Estado no válido');
  }
  const found = getCitaRowByUuid_(uuid);
  if (!found) throw new Error('No se encontró la solicitud');

  getSheet().getRange(found.rowIndex, 8).setValue(nuevoEstado);
  return { success: true, uuid: uuid, estado: nuevoEstado };
}

function adminCrearCita(token, citaData) {
  validateToken_(token);

  const required = ['paciente', 'telefono', 'sucursal', 'servicio', 'fecha', 'hora'];
  const missing = required.filter(f => !citaData[f]);
  if (missing.length > 0) {
    throw new Error('Faltan campos: ' + missing.join(', '));
  }

  const paciente = sanitizeForSheet(citaData.paciente, FIELD_LIMITS.paciente);
  const telefono = sanitizeForSheet(citaData.telefono, FIELD_LIMITS.telefono);
  const sucursal = sanitizeForSheet(citaData.sucursal, FIELD_LIMITS.sucursal);
  const servicio = sanitizeForSheet(citaData.servicio, FIELD_LIMITS.servicio);
  const notas = sanitizeForSheet(citaData.notas, FIELD_LIMITS.notas);
  const estado = ESTADOS_VALIDOS.indexOf(citaData.estado) !== -1 ? citaData.estado : 'Pendiente';
  const tipo = citaData.tipo || 'recoleccion';
  const calle = sanitizeForSheet(citaData.calle || '', FIELD_LIMITS.direccion);
  const numero = sanitizeForSheet(citaData.numero || '', FIELD_LIMITS.direccion);
  const colonia = sanitizeForSheet(citaData.colonia || '', FIELD_LIMITS.direccion);
  const ciudad = sanitizeForSheet(citaData.ciudad || '', FIELD_LIMITS.direccion);
  
  let direccionCompleta = '';
  if (tipo === 'recoleccion' && calle) {
    direccionCompleta = `${calle} ${numero || ''}, ${colonia || ''}, ${ciudad || ''}`.trim();
  }

  if (!isValidPhone(telefono)) {
    throw new Error('Teléfono inválido (debe tener entre 10 y 15 dígitos)');
  }

  const fechaNorm = normalizeDate(citaData.fecha);
  const horaNorm = normalizeTime(citaData.hora);

  if (!citaData.forzar) {
    const existentes = getCitasFromSheet(fechaNorm, sucursal);
    if (existentes.some(c => normalizeTime(c.hora) === horaNorm)) {
      throw new Error('Ese horario ya está ocupado en esta sucursal');
    }
  }

  const sheet = getSheet();
  const nextRow = sheet.getLastRow() + 1;
  
  const rowData = [
    paciente,
    "'" + telefono,
    sucursal,
    servicio,
    fechaNorm,
    horaNorm,
    notas,
    estado,
    tipo,
    calle,
    numero,
    colonia,
    ciudad,
    direccionCompleta,
    new Date().toISOString(),
    Utilities.getUuid()
  ];
  sheet.getRange(nextRow, 1, 1, rowData.length).setValues([rowData]);

  return { success: true, uuid: rowData[15] };
}

function adminEliminarCita(token, uuid) {
  validateToken_(token);
  const found = getCitaRowByUuid_(uuid);
  if (!found) throw new Error('No se encontró la solicitud');
  getSheet().deleteRow(found.rowIndex);
  return { success: true };
}

// ==========================================================================
// HISTORIAL DE PACIENTES
// ==========================================================================

function adminGetPacientes(token) {
  validateToken_(token);

  const sheet = getSheet();
  const values = sheet.getDataRange().getValues();
  const displayValues = sheet.getDataRange().getDisplayValues();
  const mapa = {};

  for (let i = 1; i < values.length; i++) {
    const rowVal = values[i];
    const rowDisp = displayValues[i];
    if (!rowVal[15]) continue;

    const telefono = String(rowDisp[1] || '').trim();
    if (!telefono) continue;

    const fecha = normalizeDate(rowVal[4] || rowDisp[4]);
    const nombre = String(rowDisp[0] || '');
    const nota = String(rowDisp[6] || '').trim();

    if (!mapa[telefono]) {
      mapa[telefono] = { 
        telefono: telefono, 
        paciente: nombre, 
        totalCitas: 0, 
        ultimaFecha: fecha, 
        notas: [] 
      };
    }

    const p = mapa[telefono];
    p.totalCitas += 1;
    if (nombre) p.paciente = nombre;
    if (fecha > p.ultimaFecha) p.ultimaFecha = fecha;
    if (nota) p.notas.push({ fecha: fecha, nota: nota });
  }

  return Object.keys(mapa).map((tel) => {
    const p = mapa[tel];
    return {
      telefono: p.telefono,
      paciente: p.paciente,
      totalCitas: p.totalCitas,
      ultimaFecha: p.ultimaFecha,
      notas: p.notas.sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 5)
    };
  }).sort((a, b) => b.ultimaFecha.localeCompare(a.ultimaFecha));
}

// ==========================================================================
// DASHBOARD DE MÉTRICAS
// ==========================================================================

function adminGetDashboard(token) {
  validateToken_(token);

  const sheet = getSheet();
  const values = sheet.getDataRange().getValues();
  const displayValues = sheet.getDataRange().getDisplayValues();
  const tz = Session.getScriptTimeZone();
  const todayStr = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');

  const hoy = new Date(todayStr + 'T00:00:00');
  const inicioSemana = new Date(hoy);
  inicioSemana.setDate(hoy.getDate() - hoy.getDay());
  const inicioSemanaStr = Utilities.formatDate(inicioSemana, tz, 'yyyy-MM-dd');

  const porEstado = {};
  const porSucursal = {};
  let total = 0;
  let citasHoy = 0;
  let citasSemana = 0;

  for (let i = 1; i < values.length; i++) {
    const rowVal = values[i];
    const rowDisp = displayValues[i];
    if (!rowVal[15]) continue;

    total += 1;

    const estado = String(rowDisp[7] || 'Pendiente');
    porEstado[estado] = (porEstado[estado] || 0) + 1;

    const sucursal = String(rowDisp[3] || '');
    porSucursal[sucursal] = (porSucursal[sucursal] || 0) + 1;

    const fecha = normalizeDate(rowVal[4] || rowDisp[4]);
    if (fecha === todayStr) citasHoy += 1;
    if (fecha >= inicioSemanaStr) citasSemana += 1;
  }

  return { total, citasHoy, citasSemana, porEstado, porSucursal };
}

// ==========================================================================
// EXPORTAR COMPROBANTE A PDF
// ==========================================================================

function adminExportCitaPDF(token, uuid) {
  validateToken_(token);

  const found = getCitaRowByUuid_(uuid);
  if (!found) throw new Error('No se encontró la solicitud');

  const displayRow = getSheet().getRange(found.rowIndex, 1, 1, 16).getDisplayValues()[0];
  const cita = {
    paciente: displayRow[0] || 'Sin nombre',
    telefono: displayRow[1] || '',
    sucursal: displayRow[2] || '',
    servicio: displayRow[3] || '',
    fecha: normalizeDate(displayRow[4]),
    hora: normalizeTime(displayRow[5]),
    notas: displayRow[6] || '—',
    estado: displayRow[7] || 'Pendiente',
    tipo: displayRow[8] || 'recoleccion',
    direccion: displayRow[13] || ''
  };

  const doc = DocumentApp.create('Solicitud - ' + cita.paciente + ' - ' + cita.fecha);
  const body = doc.getBody();
  body.setMarginTop(50).setMarginBottom(50).setMarginLeft(50).setMarginRight(50);

  body.appendParagraph('🐾 Huellitas Eternas').setHeading(DocumentApp.ParagraphHeading.TITLE);
  body.appendParagraph('Comprobante de Solicitud').setHeading(DocumentApp.ParagraphHeading.HEADING2);
  body.appendHorizontalRule();

  const tipoTexto = cita.tipo === 'recoleccion' ? 'Recolección a domicilio' : 'Cita en sucursal';
  const direccionTexto = cita.direccion || 'No aplica (cita en sucursal)';

  const filas = [
    ['Solicitante', cita.paciente],
    ['Teléfono', cita.telefono],
    ['Servicio', cita.servicio],
    ['Fecha', cita.fecha],
    ['Hora', cita.hora],
    ['Tipo', tipoTexto],
    ['Dirección', direccionTexto],
    ['Estatus', cita.estado],
    ['Notas', cita.notas]
  ];

  const table = body.appendTable(filas);
  for (let i = 0; i < filas.length; i++) {
    const labelCell = table.getRow(i).getCell(0);
    labelCell.editAsText().setBold(true);
    labelCell.setWidth(120);
  }

  body.appendParagraph(' ');
  body.appendParagraph('Tel: ' + BRAND_PHONE).setFontSize(9);
  body.appendParagraph('Honramos su vida, celebramos su amor.').setFontSize(9).setItalic(true);
  body.appendParagraph('Generado el ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm'))
    .setItalic(true)
    .setFontSize(9);

  doc.saveAndClose();

  const pdfBlob = DriveApp.getFileById(doc.getId()).getAs(MimeType.PDF);
  const base64 = Utilities.base64Encode(pdfBlob.getBytes());

  DriveApp.getFileById(doc.getId()).setTrashed(true);

  const nombreArchivo = 'Solicitud_' + cita.paciente.replace(/[^a-zA-Z0-9]+/g, '_') + '_' + cita.fecha + '.pdf';

  return {
    base64: base64,
    filename: nombreArchivo,
    mimeType: 'application/pdf'
  };
}

// ==========================================================================
// RESPALDO SEMANAL
// ==========================================================================

function getOrCreateBackupFolder_() {
  const folders = DriveApp.getFoldersByName(BACKUP_FOLDER_NAME);
  if (folders.hasNext()) return folders.next();
  return DriveApp.createFolder(BACKUP_FOLDER_NAME);
}

function limpiarRespaldosAntiguos_(folder) {
  const archivos = [];
  const it = folder.getFilesByType(MimeType.MICROSOFT_EXCEL);
  while (it.hasNext()) archivos.push(it.next());

  archivos.sort((a, b) => b.getDateCreated().getTime() - a.getDateCreated().getTime());

  for (let i = MAX_BACKUPS_TO_KEEP; i < archivos.length; i++) {
    archivos[i].setTrashed(true);
  }
}

function backupCitasSemanal() {
  const sourceSheet = getSheet();

  const tempSS = SpreadsheetApp.create('Respaldo temporal - Solicitudes - ' + new Date().toISOString());
  const copiaCitas = sourceSheet.copyTo(tempSS);
  copiaCitas.setName('Solicitudes');

  const hojaPorDefecto = tempSS.getSheets().find(s => s.getSheetId() !== copiaCitas.getSheetId());
  if (hojaPorDefecto) tempSS.deleteSheet(hojaPorDefecto);

  SpreadsheetApp.flush();

  const url = 'https://docs.google.com/spreadsheets/d/' + tempSS.getId() + '/export?format=xlsx';
  const response = UrlFetchApp.fetch(url, {
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }
  });

  const nombreArchivo = 'Solicitudes_Respaldo_' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd') + '.xlsx';
  const blob = response.getBlob().setName(nombreArchivo);

  const folder = getOrCreateBackupFolder_();
  const file = folder.createFile(blob);

  DriveApp.getFileById(tempSS.getId()).setTrashed(true);

  const props = PropertiesService.getScriptProperties();
  props.setProperty('LAST_BACKUP_DATE', new Date().toISOString());
  props.setProperty('LAST_BACKUP_URL', file.getUrl());

  limpiarRespaldosAntiguos_(folder);

  const base64 = Utilities.base64Encode(blob.getBytes());

  return {
    fileId: file.getId(),
    fileName: file.getName(),
    url: file.getUrl(),
    base64: base64,
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  };
}

function instalarTriggerRespaldoSemanal() {
  ScriptApp.getProjectTriggers().forEach((t) => {
    if (t.getHandlerFunction() === 'backupCitasSemanal') ScriptApp.deleteTrigger(t);
  });

  ScriptApp.newTrigger('backupCitasSemanal')
    .timeBased()
    .onWeekDay(ScriptApp.WeekDay.MONDAY)
    .atHour(2)
    .create();

  Logger.log('✅ Respaldo automático instalado: cada lunes alrededor de las 2:00 AM.');
}

function adminGetBackupInfo(token) {
  validateToken_(token);
  const props = PropertiesService.getScriptProperties();
  return {
    lastBackupDate: props.getProperty('LAST_BACKUP_DATE') || null,
    lastBackupUrl: props.getProperty('LAST_BACKUP_URL') || null
  };
}

function adminForzarRespaldo(token) {
  validateToken_(token);
  return backupCitasSemanal();
}

// ==========================================================================
// UTILERÍAS ADICIONALES
// ==========================================================================

function resetearSetup() {
  PropertiesService.getScriptProperties().deleteProperty('SETUP_COMPLETE');
  Logger.log('✅ Permiso de configuración restablecido correctamente.');
}

function registrarVisita(data) {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName('Visitas');
    
    if (!sheet) {
      sheet = ss.insertSheet('Visitas');
      sheet.appendRow(['Fecha / Hora', 'Página / Ruta', 'User Agent']);
    }

    sheet.appendRow([
      new Date(),
      data.path || '/',
      data.userAgent || ''
    ]);

    return { status: 'success' };
  } catch (err) {
    return { status: 'error', message: err.toString() };
  }
}

// ==========================================================================
// FIN DEL ARCHIVO
// ==========================================================================