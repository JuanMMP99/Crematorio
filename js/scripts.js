/**
 * ==========================================================================
 * LÓGICA DE RENDERIZADO Y FUNCIONALIDADES INTERACTIVAS - HUELLITAS ETERNAS
 * ==========================================================================
 */

document.addEventListener("DOMContentLoaded", function() {
    console.log("🐾 Iniciando Huellitas Eternas...");

    // Ejecuta cada paso de forma aislada: si CLINIC_CONFIG no cargó (por una
    // ruta de archivo incorrecta, ej. js/config.js con 404) u otra función
    // falla, el error se registra en consola pero NO detiene el resto del
    // script. Esto es lo que antes impedía que el wizard de citas se
    // inicializara (botón "Continuar" sin respuesta y Enter recargando la página).
    function safeRun(name, fn) {
        try {
            fn();
        } catch (err) {
            console.error('⚠️ Error en ' + name + ':', err);
        }
    }

    // 1. Poblado de Información General
    safeRun('populateGeneralInfo', populateGeneralInfo);

    // 2. Renderizado de Componentes Dinámicos
    safeRun('renderStats', renderStats);
    safeRun('renderServices', renderServices);
    safeRun('renderFeatures', renderFeatures);
    safeRun('renderDoctors', renderDoctors);
    safeRun('renderSocialLinks', renderSocialLinks);
    safeRun('renderLocations', renderLocations);
    safeRun('renderTestimonials', renderTestimonials);
    safeRun('renderFAQ', renderFAQ);
    safeRun('renderProcess', renderProcess);

    // 3. Inicializar Sistema de Agenda - DESPUÉS de renderizar servicios
    // Esta línea es la crítica: si no corre, el botón "Continuar" no
    // funciona y Enter en el teléfono envía el formulario de forma nativa.
    safeRun('initAppointmentSystem', initAppointmentSystem);

    // 4. Inicializar ScrollReveal
    safeRun('initScrollReveal', initScrollReveal);

    // Registrar visita
    if (typeof registrarAccesoPagina === "function") {
        safeRun('registrarAccesoPagina', function() {
            registrarAccesoPagina("Pública - Huellitas Eternas");
        });
    }

    if (typeof window.CLINIC_CONFIG === 'undefined') {
        console.error('❌ CLINIC_CONFIG no está definido. Revisa que js/config.js se esté cargando correctamente (posible 404 por ruta incorrecta).');
    }
});

/* ==========================================================================
   SISTEMA DE AGENDA DE CITAS (WIZARD DE 3 PASOS) - CORREGIDO
   ========================================================================== */

var currentBookingStep = 1;

function initAppointmentSystem() {
    var form = document.getElementById('appointmentForm');
    var phoneInput = document.getElementById('formPhone');

    if (!form) {
        console.error('❌ No se encontró el formulario de citas');
        return;
    }

    console.log('✅ Inicializando sistema de agenda...');

    // Configurar fecha mínima = hoy para los inputs de fecha
    var today = new Date();
    var todayStr = today.toISOString().split('T')[0];
    
    var fechaReco = document.getElementById('formFechaRecoleccion');
    var fechaCita = document.getElementById('formFechaCita');
    if (fechaReco) fechaReco.setAttribute('min', todayStr);
    if (fechaCita) fechaCita.setAttribute('min', todayStr);

    // ============================================================
    // NAVEGACIÓN DEL WIZARD - CORREGIDA CON DELEGACIÓN DE EVENTOS
    // ============================================================
    
    // Usar delegación de eventos para los botones del wizard
    // Esto asegura que los botones funcionen incluso si se añaden dinámicamente
    document.addEventListener('click', function(e) {
        var target = e.target;
        // Buscar el botón más cercano con data-next o data-prev
        var btn = target.closest('[data-next]') || target.closest('[data-prev]');
        if (!btn) return;
        
        e.preventDefault();
        e.stopPropagation();
        
        var next = btn.getAttribute('data-next');
        var prev = btn.getAttribute('data-prev');
        
        if (next) {
            var step = parseInt(next, 10);
            console.log('➡️ Continuar al paso:', step);
            if (validateBookingStep(currentBookingStep)) {
                goToBookingStep(step);
            }
        } else if (prev) {
            var step = parseInt(prev, 10);
            console.log('⬅️ Ir al paso:', step);
            goToBookingStep(step);
        }
    });

    // Toggle entre recolección y cita
    var recoSi = document.getElementById('recoSi');
    var recoNo = document.getElementById('recoNo');
    var recoleccionFields = document.getElementById('recoleccionFields');
    var citaFields = document.getElementById('citaFields');

    if (recoSi && recoNo) {
        recoSi.addEventListener('change', function() {
            if (this.checked) {
                recoleccionFields.style.display = 'block';
                citaFields.style.display = 'none';
                setRecoleccionRequired(true);
                populateRecoleccionHorarios();
                clearValidationMessages();
            }
        });

        recoNo.addEventListener('change', function() {
            if (this.checked) {
                recoleccionFields.style.display = 'none';
                citaFields.style.display = 'block';
                setRecoleccionRequired(false);
                populateCitaHorarios();
                clearValidationMessages();
            }
        });
    }

    // Fecha de cita - verificar disponibilidad
    var fechaCitaInput = document.getElementById('formFechaCita');
    if (fechaCitaInput) {
        fechaCitaInput.addEventListener('change', function() {
            if (document.getElementById('recoNo').checked) {
                populateCitaHorarios();
                validateDate(this, 'citaDateValidation');
            }
        });
    }

    // Fecha de recolección
    var fechaRecoInput = document.getElementById('formFechaRecoleccion');
    if (fechaRecoInput) {
        fechaRecoInput.addEventListener('change', function() {
            if (document.getElementById('recoSi').checked) {
                populateRecoleccionHorarios();
                validateDate(this, 'recoDateValidation');
            }
        });
    }

    // Validación de teléfono en tiempo real
    if (phoneInput) {
        phoneInput.addEventListener('input', validatePhoneField);
    }

    // Inicializar con recolección seleccionada
    if (recoSi && recoSi.checked) {
        recoleccionFields.style.display = 'block';
        citaFields.style.display = 'none';
        setRecoleccionRequired(true);
        populateRecoleccionHorarios();
    }

    // Submit del formulario
    form.addEventListener('submit', handleAppointmentSubmit);
    
    console.log('✅ Sistema de agenda inicializado correctamente');
}

function goToBookingStep(step) {
    var form = document.getElementById('appointmentForm');
    if (!form) return;
    
    currentBookingStep = step;
    console.log('📍 Navegando al paso:', step);

    // Mostrar/ocultar paneles
    var panels = form.querySelectorAll('.booking-panel');
    for (var i = 0; i < panels.length; i++) {
        var panel = panels[i];
        var panelStep = parseInt(panel.getAttribute('data-panel'), 10);
        if (panelStep === step) {
            panel.classList.remove('d-none');
        } else {
            panel.classList.add('d-none');
        }
    }

    // Actualizar indicador de pasos
    var steps = document.querySelectorAll('#bookingSteps .booking-step');
    for (var j = 0; j < steps.length; j++) {
        var el = steps[j];
        var indicatorStep = parseInt(el.getAttribute('data-step-indicator'), 10);
        el.classList.toggle('active', indicatorStep === step);
        el.classList.toggle('completed', indicatorStep < step);
    }

    // Si es paso 3, actualizar horarios según selección
    if (step === 3) {
        var recoSi = document.getElementById('recoSi');
        if (recoSi && recoSi.checked) {
            populateRecoleccionHorarios();
        } else {
            populateCitaHorarios();
        }
    }

    // Scroll al inicio del formulario
    var cardTop = document.getElementById('bookingSteps');
    if (cardTop) {
        cardTop.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
}

function validateBookingStep(step) {
    console.log('🔍 Validando paso:', step);
    
    if (step === 1) {
        var name = document.getElementById('formName').value.trim();
        var phone = document.getElementById('formPhone').value.trim();
        if (!name || name.length < 3) {
            showNotification('Por favor ingresa tu nombre completo', 'warning');
            return false;
        }
        if (!validatePhoneField()) {
            showNotification('Ingresa un número de teléfono válido (10 dígitos)', 'warning');
            return false;
        }
        return true;
    }

    if (step === 2) {
        var service = document.getElementById('formService').value;
        if (!service) {
            showNotification('Selecciona un servicio', 'warning');
            return false;
        }
        return true;
    }

    return true;
}

function validatePhoneField() {
    var phoneInput = document.getElementById('formPhone');
    var msg = document.getElementById('phoneValidationMsg');
    if (!phoneInput || !msg) return false;
    
    var digits = phoneInput.value.replace(/\D/g, '');

    if (!digits) {
        msg.innerHTML = '';
        return false;
    }

    if (digits.length !== 10) {
        msg.innerHTML = '<span class="text-danger"><i class="bi bi-exclamation-circle"></i> Ingresa un número a 10 dígitos</span>';
        return false;
    }

    msg.innerHTML = '<span class="text-success"><i class="bi bi-check-circle"></i> Número válido</span>';
    return true;
}

function validateDate(input, validationId) {
    var msg = document.getElementById(validationId);
    if (!input || !msg) return false;
    
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var selectedDate = new Date(input.value + 'T00:00:00');
    
    if (!input.value) {
        msg.innerHTML = '';
        return true;
    }
    
    if (selectedDate < today) {
        msg.innerHTML = '<span class="text-danger"><i class="bi bi-exclamation-circle"></i> No se pueden seleccionar fechas pasadas</span>';
        input.classList.add('is-invalid');
        return false;
    } else {
        msg.innerHTML = '<span class="text-success"><i class="bi bi-check-circle"></i> Fecha válida</span>';
        input.classList.remove('is-invalid');
        return true;
    }
}

function clearValidationMessages() {
    var ids = ['recoDateValidation', 'recoHoraValidation', 'citaDateValidation', 'citaHoraValidation', 'availabilityMessage'];
    for (var i = 0; i < ids.length; i++) {
        var el = document.getElementById(ids[i]);
        if (el) el.innerHTML = '';
    }
}

function setRecoleccionRequired(required) {
    var fields = ['formCalle', 'formNumero', 'formColonia', 'formCiudad', 'formFechaRecoleccion', 'formHoraRecoleccion'];
    for (var i = 0; i < fields.length; i++) {
        var el = document.getElementById(fields[i]);
        if (el) el.required = required;
    }
    // Campos de cita no requeridos cuando recolección está activa
    var citaFields = ['formFechaCita', 'formHoraCita'];
    for (var j = 0; j < citaFields.length; j++) {
        var el = document.getElementById(citaFields[j]);
        if (el) el.required = !required;
    }
}

function populateRecoleccionHorarios() {
    var select = document.getElementById('formHoraRecoleccion');
    var fechaInput = document.getElementById('formFechaRecoleccion');
    var validationMsg = document.getElementById('recoHoraValidation');
    
    if (!select) return;
    
    var fecha = fechaInput ? fechaInput.value : '';
    var today = new Date();
    var todayStr = today.toISOString().split('T')[0];
    var isToday = fecha === todayStr;
    
    // Generar horarios de 24 horas en intervalos de 30 minutos
    var horas = [];
    for (var h = 0; h < 24; h++) {
        for (var m = 0; m < 60; m += 30) {
            var horaStr = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
            // Si es hoy, filtrar horas pasadas
            if (isToday) {
                var parts = horaStr.split(':').map(Number);
                var horaDate = new Date();
                horaDate.setHours(parts[0], parts[1], 0, 0);
                if (horaDate <= today) continue;
            }
            horas.push(horaStr);
        }
    }
    
    select.innerHTML = '<option value="">Seleccionar hora</option>';
    if (horas.length === 0) {
        select.innerHTML = '<option value="">No hay horas disponibles para hoy</option>';
        if (validationMsg) {
            validationMsg.innerHTML = '<span class="text-danger">No hay horas disponibles para el día de hoy</span>';
        }
    } else {
        for (var i = 0; i < horas.length; i++) {
            var option = document.createElement('option');
            option.value = horas[i];
            option.textContent = horas[i];
            select.appendChild(option);
        }
        if (validationMsg) {
            validationMsg.innerHTML = '';
        }
    }
}

function populateCitaHorarios() {
    var select = document.getElementById('formHoraCita');
    var fechaInput = document.getElementById('formFechaCita');
    var validationMsg = document.getElementById('citaHoraValidation');
    var availabilityMsg = document.getElementById('availabilityMessage');
    
    if (!select || !fechaInput) {
        if (select) select.innerHTML = '<option value="">Seleccionar fecha primero</option>';
        return;
    }

    var fecha = fechaInput.value;
    var today = new Date();
    var todayStr = today.toISOString().split('T')[0];
    var isToday = fecha === todayStr;
    
    if (!fecha) {
        select.innerHTML = '<option value="">Seleccionar fecha primero</option>';
        return;
    }

    select.innerHTML = '<option value="">Cargando horarios...</option>';
    if (availabilityMsg) {
        availabilityMsg.innerHTML = '<span class="text-muted"><i class="bi bi-arrow-repeat"></i> Verificando disponibilidad...</span>';
    }
    
    // Horarios de 9am a 7pm
    var horasCita = [];
    for (var h = 9; h < 19; h++) {
        for (var m = 0; m < 60; m += 30) {
            var horaStr = String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
            // Si es hoy, filtrar horas pasadas
            if (isToday) {
                var parts = horaStr.split(':').map(Number);
                var horaDate = new Date();
                horaDate.setHours(parts[0], parts[1], 0, 0);
                if (horaDate <= today) continue;
            }
            horasCita.push(horaStr);
        }
    }

    // Verificar disponibilidad con la API
    var location = 'Huellitas Eternas - Oaxaca';
    
    // Usar API global
    var api = (typeof API !== 'undefined') ? API : window.API;
    
    if (typeof api === 'undefined') {
        console.error('❌ API no disponible');
        select.innerHTML = '<option value="">Error: API no disponible</option>';
        if (availabilityMsg) {
            availabilityMsg.innerHTML = '<span class="text-danger">Error al cargar horarios</span>';
        }
        return;
    }
    
    api.getCitas(fecha, location)
        .then(function(ocupados) {
            var horasOcupadas = (ocupados || []).map(function(c) { return c.hora; });
            var disponibles = horasCita.filter(function(h) {
                return horasOcupadas.indexOf(h) === -1;
            });
            
            if (disponibles.length === 0) {
                select.innerHTML = '<option value="">Sin horarios disponibles</option>';
                if (validationMsg) {
                    validationMsg.innerHTML = '<span class="text-danger">No hay horarios disponibles para esta fecha</span>';
                }
                if (availabilityMsg) {
                    availabilityMsg.innerHTML = '<span class="text-danger">No hay horarios disponibles para esta fecha</span>';
                }
            } else {
                select.innerHTML = '<option value="">Seleccionar hora</option>';
                for (var i = 0; i < disponibles.length; i++) {
                    var option = document.createElement('option');
                    option.value = disponibles[i];
                    option.textContent = disponibles[i];
                    select.appendChild(option);
                }
                if (validationMsg) {
                    validationMsg.innerHTML = '<span class="text-success">Horarios disponibles</span>';
                }
                if (availabilityMsg) {
                    availabilityMsg.innerHTML = '<span class="text-success">✅ ' + disponibles.length + ' horarios disponibles</span>';
                }
            }
        })
        .catch(function(error) {
            console.error('Error al verificar disponibilidad:', error);
            select.innerHTML = '<option value="">Error al cargar horarios</option>';
            if (validationMsg) {
                validationMsg.innerHTML = '<span class="text-danger">Error al verificar disponibilidad</span>';
            }
            if (availabilityMsg) {
                availabilityMsg.innerHTML = '<span class="text-danger">Error al verificar disponibilidad</span>';
            }
        });
}

/* ==========================================================================
   ENVÍO DEL FORMULARIO
   ========================================================================== */

async function handleAppointmentSubmit(e) {
    e.preventDefault();

    // Honeypot anti-spam
    var honeypot = document.getElementById('formWebsite');
    if (honeypot && honeypot.value.trim() !== '') {
        console.log('🤖 Honeypot detectado - solicitud ignorada');
        return;
    }

    var submitBtn = document.getElementById('submitBtn');
    var submitSpinner = document.getElementById('submitSpinner');
    var submitText = document.getElementById('submitText');

    var name = document.getElementById('formName').value.trim();
    var phone = document.getElementById('formPhone').value.trim();
    var service = document.getElementById('formService').value;
    var location = document.getElementById('formLocation').value;
    var message = document.getElementById('formMessage').value.trim();
    
    var recoSi = document.getElementById('recoSi');
    var recoNo = document.getElementById('recoNo');
    var esRecoleccion = recoSi && recoSi.checked;

    // 1. Validaciones locales previas al envío
    var errors = [];
    if (!name || name.length < 3) errors.push('Nombre completo');
    if (!validatePhoneField()) errors.push('Teléfono (10 dígitos)');
    if (!service) errors.push('Servicio');

    var fecha, hora, calle, numero, colonia, ciudad;
    var direccionCompleta = '';

    if (esRecoleccion) {
        calle = document.getElementById('formCalle').value.trim();
        numero = document.getElementById('formNumero').value.trim();
        colonia = document.getElementById('formColonia').value.trim();
        ciudad = document.getElementById('formCiudad').value.trim();
        fecha = document.getElementById('formFechaRecoleccion').value;
        hora = document.getElementById('formHoraRecoleccion').value;
        
        if (!calle) errors.push('Calle');
        if (!numero) errors.push('Número exterior');
        if (!colonia) errors.push('Colonia');
        if (!ciudad) errors.push('Ciudad');
        if (!fecha) errors.push('Fecha de recolección');
        if (!hora) errors.push('Hora de recolección');
        
        // Validar fecha no pasada
        var today = new Date();
        today.setHours(0, 0, 0, 0);
        var selectedDate = new Date(fecha + 'T00:00:00');
        if (fecha && selectedDate < today) {
            errors.push('La fecha de recolección no puede ser anterior a hoy');
        }
        
        direccionCompleta = calle + ' ' + numero + ', ' + colonia + ', ' + ciudad;
    } else {
        fecha = document.getElementById('formFechaCita').value;
        hora = document.getElementById('formHoraCita').value;
        
        if (!fecha) errors.push('Fecha de cita');
        if (!hora) errors.push('Hora de cita');
        
        // Validar fecha no pasada
        var today = new Date();
        today.setHours(0, 0, 0, 0);
        var selectedDate = new Date(fecha + 'T00:00:00');
        if (fecha && selectedDate < today) {
            errors.push('La fecha de cita no puede ser anterior a hoy');
        }
    }

    if (errors.length > 0) {
        showNotification('⚠️ Por favor revisa: ' + errors.join(', '), 'warning');
        return;
    }

    // 2. Activar Estado de Carga
    if (submitBtn) submitBtn.disabled = true;
    if (submitSpinner) submitSpinner.classList.remove('d-none');
    if (submitText) submitText.innerText = 'Enviando...';

    try {
        // Construir notas con toda la información
        var notasExtra = message || '';
        if (esRecoleccion) {
            notasExtra = 'RECOLECCIÓN A DOMICILIO - Dirección: ' + direccionCompleta + ' | ' + (message || '');
        } else {
            notasExtra = 'CITA EN SUCURSAL - ' + (message || '');
        }

        var citaData = {
            paciente: name,
            telefono: phone,
            sucursal: location || "Huellitas Eternas - Oaxaca",
            servicio: service,
            fecha: fecha,
            hora: hora,
            notas: notasExtra,
            estado: 'Pendiente',
            tipo: esRecoleccion ? 'recoleccion' : 'cita',
            calle: esRecoleccion ? calle : '',
            numero: esRecoleccion ? numero : '',
            colonia: esRecoleccion ? colonia : '',
            ciudad: esRecoleccion ? ciudad : ''
        };

        // Usar API global
        var api = (typeof API !== 'undefined') ? API : window.API;
        
        if (typeof api === 'undefined') {
            throw new Error('API no disponible');
        }

        await api.crearCita(citaData);

        var mensajeExito = esRecoleccion 
            ? '🐾 Solicitud de recolección enviada. Te contactaremos para confirmar.'
            : '🐾 Cita agendada exitosamente. Te esperamos en nuestra sucursal.';
        
        showNotification(mensajeExito, 'success');
        
        // Enviar los datos del formulario a WhatsApp
        // sendWhatsAppConfirmation(name, phone, location, service, fecha, hora, esRecoleccion, direccionCompleta);

        // Resetear formulario
        document.getElementById('appointmentForm').reset();
        goToBookingStep(1);
        
        // Resetear estados
        if (recoSi) recoSi.checked = true;
        if (recoNo) recoNo.checked = false;
        document.getElementById('recoleccionFields').style.display = 'block';
        document.getElementById('citaFields').style.display = 'none';
        setRecoleccionRequired(true);
        
        // Limpiar mensajes de validación
        clearValidationMessages();

    } catch (error) {
        console.error('Error al enviar mensaje:', error);
        showNotification('❌ Error al enviar el mensaje: ' + (error.message || 'Error desconocido'), 'error');
    } finally {
        if (submitBtn) submitBtn.disabled = false;
        if (submitSpinner) submitSpinner.classList.add('d-none');
        if (submitText) submitText.innerText = 'Enviar Mensaje';
    }
}

function sendWhatsAppConfirmation(name, phone, location, service, date, time, esRecoleccion, direccion) {
    var config = window.CLINIC_CONFIG || CLINIC_CONFIG;
    var tipo = esRecoleccion ? 'Recolección a domicilio\nDirección: ' + direccion : 'Cita en sucursal';
    var message = 'Hola, soy ' + name + '. Mi número es ' + phone + '.\n' +
        'He solicitado información sobre: ' + service + '\n' +
        'Tipo: ' + tipo + '\n' +
        'Fecha: ' + date + '\n' +
        'Hora: ' + time + '\n' +
        (location ? 'Sucursal: ' + location : '');

    var encodedMessage = encodeURIComponent(message);
    var waUrl = 'https://wa.me/' + config.whatsappNumber + '?text=' + encodedMessage;
    
    window.open(waUrl, '_blank');
}

/* ==========================================================================
   SISTEMA DE NOTIFICACIONES
   ========================================================================== */

function showNotification(message, type) {
    type = type || 'info';
    var container = document.getElementById('notificationContainer');
    if (!container) {
        container = createNotificationContainer();
    }
    
    var colors = {
        success: 'bg-success text-white',
        error: 'bg-danger text-white',
        warning: 'bg-warning text-dark',
        info: 'bg-info text-white'
    };

    var notification = document.createElement('div');
    notification.className = 'alert ' + (colors[type] || colors.info) + ' alert-dismissible fade show';
    notification.role = 'alert';
    notification.style.cssText = 'animation: slideInRight 0.3s ease; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.15);';
    notification.innerHTML = message + 
        '<button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>';

    container.appendChild(notification);

    setTimeout(function() {
        if (notification.parentNode) {
            notification.style.opacity = '0';
            notification.style.transform = 'translateX(100px)';
            setTimeout(function() {
                if (notification.parentNode) {
                    notification.remove();
                }
            }, 300);
        }
    }, 5000);
}

function createNotificationContainer() {
    var container = document.createElement('div');
    container.id = 'notificationContainer';
    container.style.cssText = 'position: fixed; top: 20px; right: 20px; z-index: 9999; max-width: 400px; width: 100%; display: flex; flex-direction: column; gap: 10px;';
    document.body.appendChild(container);

    var style = document.createElement('style');
    style.textContent = '@keyframes slideInRight { from { opacity: 0; transform: translateX(100px); } to { opacity: 1; transform: translateX(0); } }';
    document.head.appendChild(style);

    return container;
}

/* ==========================================================================
   TOGGLE WHATSAPP POPUP
   ========================================================================== */

function toggleWhatsApp() {
    var popup = document.getElementById("waPopup");
    if (popup) {
        popup.style.display = popup.style.display === "flex" ? "none" : "flex";
    }
}

/* ==========================================================================
   SCROLL REVEAL
   ========================================================================== */

function initScrollReveal() {
    if (typeof ScrollReveal !== "undefined") {
        ScrollReveal().reveal(".hero-title, .subtitle-script", {
            delay: 200,
            origin: "top",
            distance: "30px",
            duration: 800,
        });
        ScrollReveal().reveal(".service-card", {
            delay: 200,
            interval: 100,
            origin: "bottom",
            distance: "30px",
            duration: 800,
        });
        ScrollReveal().reveal(".process-card", {
            delay: 200,
            interval: 100,
            origin: "bottom",
            distance: "30px",
            duration: 800,
        });
        ScrollReveal().reveal(".doctor-card", {
            delay: 200,
            interval: 100,
            origin: "bottom",
            distance: "30px",
            duration: 800,
        });
        ScrollReveal().reveal(".feature-soft-bg", {
            delay: 200,
            origin: "bottom",
            distance: "30px",
            duration: 800,
        });
        ScrollReveal().reveal(".cta-box", {
            delay: 200,
            origin: "bottom",
            distance: "30px",
            duration: 800,
        });
        console.log("✅ ScrollReveal inicializado");
    }
}

/* ==========================================================================
   RENDERIZADO DE COMPONENTES
   ========================================================================== */

function renderLocations() {
    var locationsContainer = document.getElementById("locations-list-container");
    var formLocationSelect = document.getElementById("formLocation");
    var mapTabsContainer = document.getElementById("map-tabs-container");
    var mapIframe = document.getElementById("interactiveMap");

    if (!CLINIC_CONFIG.locations || CLINIC_CONFIG.locations.length === 0) return;

    // Lista de ubicaciones
    if (locationsContainer) {
        locationsContainer.innerHTML = CLINIC_CONFIG.locations
            .map(function(loc) {
                return '<div class="mb-2">' +
                    '<strong>' + loc.name + ':</strong>' +
                    '<p class="text-muted small mb-0">' + loc.address + '</p>' +
                    '</div>';
            })
            .join("");
    }

    // Opciones del Formulario
    if (formLocationSelect) {
        formLocationSelect.innerHTML = '<option value="">-- Seleccionar Sucursal --</option>' +
            CLINIC_CONFIG.locations
                .map(function(loc) {
                    return '<option value="' + loc.name + '">' + loc.name + '</option>';
                })
                .join("");
    }

    // Botones del mapa
    if (mapTabsContainer && mapIframe) {
        mapTabsContainer.innerHTML = CLINIC_CONFIG.locations
            .map(function(loc, index) {
                return '<button type="button" class="btn btn-outline-secondary btn-sm map-tab-btn ' + (index === 0 ? "active" : "") + '" data-map-url="' + loc.mapEmbed + '">' +
                    loc.name +
                    '</button>';
            })
            .join("");

        if (CLINIC_CONFIG.locations.length > 0) {
            mapIframe.src = CLINIC_CONFIG.locations[0].mapEmbed;
        }

        var tabs = mapTabsContainer.querySelectorAll(".map-tab-btn");
        for (var i = 0; i < tabs.length; i++) {
            (function(tab) {
                tab.addEventListener("click", function() {
                    for (var j = 0; j < tabs.length; j++) {
                        tabs[j].classList.remove("active");
                    }
                    this.classList.add("active");
                    mapIframe.src = this.getAttribute("data-map-url");
                });
            })(tabs[i]);
        }
    }
}

function renderProcess() {
    var container = document.getElementById("process-container");
    if (!container || !CLINIC_CONFIG.process) return;
    
    container.innerHTML = CLINIC_CONFIG.process
        .map(function(p) {
            return '<div class="col-md-4 col-lg-3">' +
                '<div class="process-card">' +
                '<div class="process-number">' + p.step + '</div>' +
                '<h4>' + p.title + '</h4>' +
                '<p>' + p.description + '</p>' +
                '</div>' +
                '</div>';
        })
        .join("");
}

/* ==========================================================================
   POBLADO DE INFORMACIÓN GENERAL Y SEO
   ========================================================================== */

function populateGeneralInfo() {
    // SEO
    document.title = CLINIC_CONFIG.brandName + ' Eternas | Cremación para Mascotas';
    document.getElementById("seo-title").innerText =
        CLINIC_CONFIG.brandName + ' Eternas | Cremación para Mascotas';
    document
        .getElementById("seo-desc")
        .setAttribute("content", CLINIC_CONFIG.seoDescription);
    document
        .getElementById("seo-author")
        .setAttribute("content", CLINIC_CONFIG.brandName);

    document
        .getElementById("og-title")
        .setAttribute(
            "content",
            CLINIC_CONFIG.brandName + ' Eternas | Cremación para Mascotas'
        );
    document
        .getElementById("og-desc")
        .setAttribute("content", CLINIC_CONFIG.seoDescription);
    document
        .getElementById("og-url")
        .setAttribute("content", CLINIC_CONFIG.websiteUrl);

    // Schema JSON-LD
    var schemaObj = {
        "@context": "https://schema.org",
        "@type": "FuneralHome",
        name: CLINIC_CONFIG.brandName + ' Eternas',
        telephone: CLINIC_CONFIG.phoneDisplay,
        email: CLINIC_CONFIG.email,
        address: CLINIC_CONFIG.address,
        openingHours: "Mo-Su 00:00-23:59",
    };
    document.getElementById("schema-json").textContent =
        JSON.stringify(schemaObj);

    // Marca y textos repetidos
    var brandElements = document.querySelectorAll(".data-brand-name");
    for (var i = 0; i < brandElements.length; i++) {
        brandElements[i].innerText = CLINIC_CONFIG.brandName;
    }
    
    var promoElements = document.querySelectorAll(".data-promo");
    for (var j = 0; j < promoElements.length; j++) {
        promoElements[j].innerText = CLINIC_CONFIG.topPromoText;
    }
    
    var phoneElements = document.querySelectorAll(".data-phone");
    for (var k = 0; k < phoneElements.length; k++) {
        phoneElements[k].innerText = CLINIC_CONFIG.phoneDisplay;
    }
    
    var addressElements = document.querySelectorAll(".data-address");
    for (var l = 0; l < addressElements.length; l++) {
        addressElements[l].innerText = CLINIC_CONFIG.address;
    }
    
    var hoursElements = document.querySelectorAll(".data-hours");
    for (var m = 0; m < hoursElements.length; m++) {
        hoursElements[m].innerText = CLINIC_CONFIG.openingHours;
    }

    // Hero section
    var heroSubtitle = document.querySelector(".data-hero-subtitle");
    if (heroSubtitle) heroSubtitle.innerText = CLINIC_CONFIG.hero.subtitle;
    
    var heroTitle = document.querySelector(".data-hero-title");
    if (heroTitle) heroTitle.innerHTML = CLINIC_CONFIG.hero.title;
    
    var heroDesc = document.querySelector(".data-hero-desc");
    if (heroDesc) heroDesc.innerText = CLINIC_CONFIG.hero.description;
    
    var statSatisfaction = document.querySelector(".data-stat-satisfaction");
    if (statSatisfaction) statSatisfaction.innerText = CLINIC_CONFIG.hero.satisfactionRate;

    // Enlaces a WhatsApp
    var waUrl = 'https://wa.me/' + CLINIC_CONFIG.whatsappNumber + '?text=' + encodeURIComponent("Hola, necesito información sobre el servicio de cremación");
    var waLinks = document.querySelectorAll(".wa-link-btn");
    for (var n = 0; n < waLinks.length; n++) {
        waLinks[n].setAttribute("href", waUrl);
    }

    // Año Footer
    var yearEl = document.getElementById("current-year");
    if (yearEl) yearEl.innerText = new Date().getFullYear();
}

/* ==========================================================================
   RENDERIZAR ESTADÍSTICAS
   ========================================================================== */

function renderStats() {
    var container = document.getElementById("stats-container");
    if (!container) return;
    container.innerHTML = CLINIC_CONFIG.stats
        .map(function(stat) {
            return '<div class="col-6 col-md-3">' +
                '<div class="stat-number">' + stat.number + '</div>' +
                '<p class="stat-label">' + stat.label + '</p>' +
                '</div>';
        })
        .join("");
}

/* ==========================================================================
   RENDERIZAR SERVICIOS
   ========================================================================== */

function renderServices() {
    var container = document.getElementById("services-container");
    var footerList = document.getElementById("footer-services-list");
    var formSelect = document.getElementById("formService");

    if (container) {
        container.innerHTML = CLINIC_CONFIG.services
            .map(function(service) {
                var waMsg = encodeURIComponent(
                    'Hola, deseo información sobre ' + service.title + ' en Huellitas Eternas'
                );
                return '<div class="col-md-6 col-lg-3">' +
                    '<div class="service-card">' +
                    '<div class="service-icon"><i class="' + (service.icon || 'bi bi-star') + '"></i></div>' +
                    '<h3 class="service-title">' + service.title + '</h3>' +
                    '<p class="text-muted small">' + service.description + '</p>' +
                    '<div class="service-price mb-2">' + (service.price || '') + '</div>' +
                    '<a href="https://wa.me/' + CLINIC_CONFIG.whatsappNumber + '?text=' + waMsg + '" target="_blank" class="text-decoration-none fw-bold small" style="color: var(--primary-color);">' +
                    'Más Información <i class="bi bi-arrow-right"></i>' +
                    '</a>' +
                    '</div>' +
                    '</div>';
            })
            .join("");
    }

    if (footerList) {
        footerList.innerHTML = CLINIC_CONFIG.services
            .map(function(s) {
                return '<li class="mb-2"><a href="#servicios">' + s.title + '</a></li>';
            })
            .join("");
    }

    if (formSelect) {
        formSelect.innerHTML = '<option value="">-- Seleccionar Servicio --</option>' +
            CLINIC_CONFIG.services
                .map(function(s) {
                    return '<option value="' + s.title + '">' + s.title + '</option>';
                })
                .join("");
    }
}

/* ==========================================================================
   RENDERIZAR CARACTERÍSTICAS
   ========================================================================== */

function renderFeatures() {
    var container = document.getElementById("features-container");
    if (!container) return;
    container.innerHTML = CLINIC_CONFIG.features
        .map(function(f) {
            return '<div class="col-md-6 col-lg-3">' +
                '<div class="feature-card-white">' +
                '<div class="feature-icon-box"><i class="bi ' + f.icon + '"></i></div>' +
                '<h4 class="h6 fw-bold">' + f.title + '</h4>' +
                '<p class="extra-small mb-0">' + f.desc + '</p>' +
                '</div>' +
                '</div>';
        })
        .join("");
}

/* ==========================================================================
   RENDERIZAR DOCTORES
   ========================================================================== */

function renderDoctors() {
    var container = document.getElementById("doctors-container");
    if (!container) return;
    
    var justifyClass = CLINIC_CONFIG.doctors.length <= 2 ? "justify-content-center" : "";
    container.className = 'row g-4 ' + justifyClass;

    container.innerHTML = CLINIC_CONFIG.doctors
        .map(function(d) {
            return '<div class="col-sm-8 col-md-6 col-lg-4">' +
                '<div class="doctor-card">' +
                '<img src="' + d.image + '" alt="' + d.name + '" class="doctor-img">' +
                '<div class="card-body text-center">' +
                '<h3 class="card-title h5 fw-bold mb-1">' + d.name + '</h3>' +
                '<p class="text-muted small mb-0">' + d.role + '</p>' +
                '</div>' +
                '</div>' +
                '</div>';
        })
        .join("");
}

/* ==========================================================================
   RENDERIZAR REDES SOCIALES
   ========================================================================== */

function renderSocialLinks() {
    var container = document.getElementById("social-links-container");
    var links = CLINIC_CONFIG.socialLinks;
    if (!container) return;
    var html = '';
    if (links.facebook) html += '<a href="' + links.facebook + '" target="_blank" aria-label="Facebook"><i class="bi bi-facebook"></i></a>';
    if (links.instagram) html += '<a href="' + links.instagram + '" target="_blank" aria-label="Instagram"><i class="bi bi-instagram"></i></a>';
    if (links.twitter) html += '<a href="' + links.twitter + '" target="_blank" aria-label="Twitter"><i class="bi bi-twitter-x"></i></a>';
    container.innerHTML = html;
}

/* ==========================================================================
   RENDERIZAR TESTIMONIOS
   ========================================================================== */

var testimonialIndex = 0;
var testimonialInterval = null;

function renderTestimonials() {
    var container = document.getElementById('testimonials-container');
    var dotsContainer = document.getElementById('testimonials-dots');
    var items = CLINIC_CONFIG.testimonials;

    if (!container || !items || items.length === 0) return;

    function paintTestimonial() {
        var t = items[testimonialIndex];
        container.innerHTML = 
            '<div class="text-warning mb-3">' + '<i class="bi bi-star-fill"></i>'.repeat(5) + '</div>' +
            '<p class="fs-5 fst-italic mb-4">"' + t.quote + '"</p>' +
            '<h4 class="h6 fw-bold mb-0">' + t.author + '</h4>' +
            '<small class="text-muted">' + t.role + '</small>';

        if (dotsContainer) {
            dotsContainer.innerHTML = items
                .map(function(_, i) {
                    return '<button type="button" class="testimonial-dot ' + (i === testimonialIndex ? 'active' : '') + '" data-index="' + i + '" aria-label="Ver testimonio ' + (i + 1) + '"></button>';
                })
                .join('');

            var dots = dotsContainer.querySelectorAll('.testimonial-dot');
            for (var i = 0; i < dots.length; i++) {
                (function(dot) {
                    dot.addEventListener('click', function() {
                        testimonialIndex = parseInt(this.getAttribute('data-index'), 10);
                        paintTestimonial();
                        restartTestimonialInterval();
                    });
                })(dots[i]);
            }
        }
    }

    function restartTestimonialInterval() {
        if (testimonialInterval) clearInterval(testimonialInterval);
        if (items.length > 1) {
            testimonialInterval = setInterval(function() {
                testimonialIndex = (testimonialIndex + 1) % items.length;
                paintTestimonial();
            }, 6000);
        }
    }

    paintTestimonial();
    restartTestimonialInterval();
}

/* ==========================================================================
   RENDERIZAR PREGUNTAS FRECUENTES
   ========================================================================== */

function renderFAQ() {
    var container = document.getElementById('faqAccordion');
    if (!container || !CLINIC_CONFIG.faqs) return;

    container.innerHTML = CLINIC_CONFIG.faqs
        .map(function(faq, i) {
            return '<div class="accordion-item faq-item">' +
                '<h2 class="accordion-header">' +
                '<button class="accordion-button ' + (i === 0 ? '' : 'collapsed') + '" type="button" data-bs-toggle="collapse" data-bs-target="#faqCollapse' + i + '">' +
                faq.q +
                '</button>' +
                '</h2>' +
                '<div id="faqCollapse' + i + '" class="accordion-collapse collapse ' + (i === 0 ? 'show' : '') + '" data-bs-parent="#faqAccordion">' +
                '<div class="accordion-body text-muted">' + faq.a + '</div>' +
                '</div>' +
                '</div>';
        })
        .join('');
}