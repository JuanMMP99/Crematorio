/**
 * API Client para Google Apps Script
 */
const API = {
    async fetch(endpoint, params = {}) {
        const config = window.CLINIC_CONFIG || CLINIC_CONFIG;
        if (!config || !config.API_URL) {
            throw new Error('API_URL no configurada');
        }
        
        const searchParams = new URLSearchParams({ action: endpoint, ...params });
        const url = `${config.API_URL}?${searchParams.toString()}`;
        
        try {
            const response = await fetch(url, {
                method: 'GET',
                redirect: 'follow'
            });

            if (!response.ok) {
                throw new Error(`Error HTTP: ${response.status}`);
            }

            const data = await response.json();
            
            if (data.status === 'error') {
                throw new Error(data.data?.error || data.message || 'Error en el servidor');
            }

            return data.data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    },

    async post(endpoint, payload) {
        const config = window.CLINIC_CONFIG || CLINIC_CONFIG;
        if (!config || !config.API_URL) {
            throw new Error('API_URL no configurada');
        }

        try {
            const response = await fetch(config.API_URL, {
                method: 'POST',
                redirect: 'follow',
                headers: {
                    'Content-Type': 'text/plain;charset=utf-8',
                },
                body: JSON.stringify({
                    action: endpoint,
                    data: payload
                })
            });

            if (!response.ok) {
                throw new Error(`Error HTTP: ${response.status}`);
            }

            const data = await response.json();
            
            if (data.status === 'error') {
                throw new Error(data.data?.error || data.message || 'Error en el servidor');
            }

            return data.data;
        } catch (error) {
            console.error('API Error:', error);
            throw error;
        }
    },

    async getCitas(fecha, sucursal) {
        return this.fetch('getCitas', { fecha, sucursal });
    },

    async crearCita(citaData) {
        return this.post('crearCita', citaData);
    },

    async getHorariosDisponibles(fecha, sucursal) {
        return this.fetch('getHorariosDisponibles', { fecha, sucursal });
    }
};

// EXPONER API GLOBALMENTE
window.API = API;