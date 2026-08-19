/**
 * ARCHIVO DE CONFIGURACIÓN - HUELLITAS ETERNAS
 */

const CLINIC_CONFIG = {
  // Info General
  brandName: "Huellitas",
  brandTagline: "Eternas",
  whatsappNumber: "529515044267",
  phoneDisplay: "951 504 4267",
  email: "crematoriumitla@gmail.com",
  address: "Eucaliptos 105 colonia reforma, Oaxaca de Juárez, Mexico",
  openingHours: "Abierto 24 horas - Todos los días",
  topPromoText: "Honramos su vida, celebramos su amor. Atención 24 horas - 951 504 4267",

  // URL de Google Apps Script
  API_URL: "https://script.google.com/macros/s/AKfycbyOdt62RhNskqVy4E9BE6M2vpdjEMlWanX0m15xEKBluhNY66bzwMIuJrzeL6Nn9QtH/exec",

  // Ubicaciones
  locations: [
    {
      id: "sucursal-1",
      name: "Huellitas Eternas - Oaxaca",
      address: "Eucaliptos 105 colonia reforma, Oaxaca de Juárez, Mexico",
      mapEmbed: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3821.4022882815266!2d-96.70966062508141!3d16.706767584068917!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x85c743468b75df0f%3A0xcf3cd33842a30382!2sC%26H%20Dental!5e0!3m2!1ses!2smx!4v1785783472413!5m2!1ses!2smx",
    },
  ],

  // Horarios de atención
  timeSlots: [
    "00:00", "00:30", "01:00", "01:30", "02:00", "02:30",
    "03:00", "03:30", "04:00", "04:30", "05:00", "05:30",
    "06:00", "06:30", "07:00", "07:30", "08:00", "08:30",
    "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
    "12:00", "12:30", "13:00", "13:30", "14:00", "14:30",
    "15:00", "15:30", "16:00", "16:30", "17:00", "17:30",
    "18:00", "18:30", "19:00", "19:30", "20:00", "20:30",
    "21:00", "21:30", "22:00", "22:30", "23:00", "23:30",
  ],

  // SEO & Redes
  websiteUrl: "https://huellitaseternas.com",
  seoDescription: "Servicio de cremación para mascotas con respeto, dignidad y calidez humana. Acompañamos a las familias en momentos difíciles.",
  socialLinks: {
    facebook: "https://www.facebook.com/",
    instagram: "https://www.instagram.com/",
    twitter: "",
  },

  // Textos Principales
  hero: {
    subtitle: "Amor que trasciende",
    title: "Un final digno<br />para el más fiel<br />compañero",
    description: "Servicio de cremación para mascotas con respeto, dignidad y calidez humana. Acompañamos a las familias en momentos difíciles.",
    satisfactionRate: "24/7",
  },

  // Estadísticas
  stats: [
    { number: "24/7", label: "Atención Siempre Abierta" },
    { number: "100%", label: "Cremación Individual" },
    { number: "Digno", label: "Trato Respetuoso" },
    { number: "Empático", label: "Acompañamiento Humano" },
  ],

  // Servicios (basados en la información proporcionada)
  services: [
    {
      title: "Cremación Individual",
      description: "Proceso de cremación con respeto y dignidad, asegurando que tu compañero reciba un tratamiento individualizado.",
      price: "Desde $999",
      icon: "bi bi-fire",
    },
    {
      title: "Urnas Personalizadas",
      description: "Un recuerdo único y especial para honrar la vida de tu fiel compañero. Disponemos de diversas opciones.",
      price: "Incluido",
      icon: "bi bi-box",
    },
    {
      title: "Certificado Conmemorativo",
      description: "En honor a su vida y su historia. Un documento que preserva el recuerdo de tu compañero.",
      price: "Incluido",
      icon: "bi bi-award",
    },
    {
      title: "Acta de Huella Eterna",
      description: "Un documento simbólico que preserva su recuerdo para siempre. Una huella imborrable en tu corazón.",
      price: "Incluido",
      icon: "bi bi-paw",
    },
    {
      title: "Servicio de Despedida Asistida",
      description: "Acompañamiento profesional, respetuoso y compasivo para ayudarte en este difícil momento.",
      price: "Incluido",
      icon: "bi bi-heart",
    },
    {
      title: "Recolección a Domicilio",
      description: "Recolección en tu domicilio o veterinaria para facilitar el proceso en este momento difícil.",
      price: "Incluido",
      icon: "bi bi-truck",
    },
    {
      title: "Servicio de Eutanasia",
      description: "Proceso indoloro y humano realizado por médico veterinario certificado. Priorizamos su bienestar en todo momento.",
      price: "Consultar",
      icon: "bi bi-shield-heart",
    },
    {
      title: "Acompañamiento Emático y Humano",
      description: "Estamos contigo en cada paso del camino. Acompañamiento personalizado y lleno de empatía.",
      price: "Incluido",
      icon: "bi bi-people",
    },
  ],

  // Proceso de Cremación
  process: [
    {
      step: "1",
      title: "Recolección",
      description: "Recolección en tu domicilio o veterinaria, con el respeto que tu compañero merece."
    },
    {
      step: "2",
      title: "Cremación Individual",
      description: "Proceso de cremación individual, asegurando que sea solo para tu compañero."
    },
    {
      step: "3",
      title: "Proceso Digno",
      description: "Cremación respetuosa, segura y controlada en todo momento."
    },
    {
      step: "4",
      title: "Entrega",
      description: "Urna personalizada, certificado conmemorativo y evidencia de cremación."
    },
    {
      step: "5",
      title: "Devolución",
      description: "Entrega en tu domicilio o puedes recoger en nuestra sucursal."
    },
    {
      step: "6",
      title: "Atención 24/7",
      description: "Estamos disponibles las 24 horas del día, todos los días del año."
    },
  ],

  // Características (Filosofía)
  features: [
    {
      icon: "bi bi-shield-heart",
      title: "Trato Digno y Respetuoso",
      desc: "Honramos la vida de tu compañero con el respeto que merece.",
    },
    {
      icon: "bi bi-fire",
      title: "Cremación Individual",
      desc: "Proceso exclusivo para tu mascota, sin mezcla con otros animales.",
    },
    {
      icon: "bi bi-box",
      title: "Urnas y Recuerdos Conmemorativos",
      desc: "Opciones personalizadas para preservar su memoria.",
    },
    {
      icon: "bi bi-people",
      title: "Acompañamiento Personalizado",
      desc: "Te acompañamos en cada paso con empatía y comprensión.",
    },
  ],

  // Especialistas
  doctors: [
    {
      name: "Huellitas Eternas",
      role: "Servicio de Cremación para Mascotas",
      image: "https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=500&q=80",
    },
  ],

  // Testimonios
  testimonials: [
    {
      quote: "Gracias por permitirnos acompañarte en este acto de amor. Tu amor fue incondicional, tu compañía invaluable y tu recuerdo, eterno.",
      author: "Familia González",
      role: "Cliente Huellitas Eternas",
    },
    {
      quote: "El servicio fue excepcional. Nos acompañaron en todo momento con respeto y dignidad. Mi compañero tuvo una despedida digna.",
      author: "María F.",
      role: "Cliente Huellitas Eternas",
    },
    {
      quote: "Honramos su vida, celebramos su amor. Gracias por el acompañamiento en este momento tan difícil.",
      author: "Familia Ramírez",
      role: "Cliente Huellitas Eternas",
    },
  ],

  // Preguntas Frecuentes
  faqs: [
    {
      q: "¿Cómo funciona el servicio de cremación?",
      a: "Realizamos la recolección en tu domicilio o veterinaria, realizamos la cremación individual en un proceso digno y respetuoso, y entregamos las cenizas en una urna personalizada junto con un certificado conmemorativo y acta de huella eterna."
    },
    {
      q: "¿Cuánto cuesta el servicio?",
      a: "Nuestros servicios de cremación tienen un costo desde $999. Incluye cremación individual, urna personalizada, certificado conmemorativo y acta de huella eterna."
    },
    {
      q: "¿Ofrecen servicio de eutanasia?",
      a: "Sí, contamos con servicio de eutanasia indolora y humana, realizada por médico veterinario certificado. Priorizamos el bienestar de tu compañero en todo momento."
    },
    {
      q: "¿Puedo recoger las cenizas en persona?",
      a: "Sí, puedes recoger las cenizas en nuestra sucursal o podemos realizar la entrega en tu domicilio. Tú eliges la opción que más te acomode."
    },
    {
      q: "¿Cuánto tiempo toma el proceso?",
      a: "El proceso completo, desde la recolección hasta la entrega de las cenizas, se realiza en un plazo de 24 a 48 horas, dependiendo de la ubicación."
    },
    {
      q: "¿Qué tipo de urnas ofrecen?",
      a: "Ofrecemos urnas personalizadas en diferentes materiales y diseños, para que puedas elegir la que mejor represente a tu compañero."
    },
  ],
};

// EXPONER CONFIGURACIÓN GLOBALMENTE
window.CLINIC_CONFIG = CLINIC_CONFIG;

/**
 * Función global para registrar el acceso a cualquier página
 */
function registrarAccesoPagina(nombrePagina) {
  if (!window.CLINIC_CONFIG || !window.CLINIC_CONFIG.API_URL) {
    console.warn("API_URL no está configurada");
    return;
  }

  const payload = {
    action: "registrarVisita",
    data: {
      pagina: nombrePagina,
      userAgent: navigator.userAgent,
      referrer: document.referrer || "Acceso directo",
    },
  };

  fetch(window.CLINIC_CONFIG.API_URL, {
    method: "POST",
    mode: "no-cors",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  }).catch((error) => {
    console.error("Error al registrar el acceso:", error);
  });
}