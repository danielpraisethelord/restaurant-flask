/**
 * Módulo de Gestión de Descuentos (Gerente)
 * Maneja SOLO activar/desactivar descuentos (no crear/editar/eliminar)
 */
class DescuentosGerenteModule {
    constructor(apiClient) {
        this.apiClient = apiClient;
        this.descuentos = [];

        // Referencias DOM
        this.dom = {
            // Estados
            loadingState: document.getElementById('loadingState'),
            emptyState: document.getElementById('emptyState'),
            containerTabla: document.getElementById('containerTabla'),

            // Tabla
            tbodyDescuentos: document.getElementById('tbodyDescuentos')
        };
    }

    /**
     * Inicializar módulo
     */
    async init() {
        console.log('Inicializando DescuentosGerenteModule...');
        await this.loadData();
    }

    /**
     * Cargar datos iniciales
     */
    async loadData() {
        this.showLoading(true);
        try {
            await this.loadDescuentos();
        } catch (error) {
            console.error('Error al cargar datos:', error);
            alert('Error al cargar los datos. Por favor recarga la página.');
        } finally {
            this.showLoading(false);
        }
    }

    /**
     * Cargar descuentos desde el API
     */
    async loadDescuentos() {
        try {
            const response = await this.apiClient.get('/descuentos');
            if (response.success) {
                this.descuentos = response.descuentos;
                this.renderDescuentos();
            }
        } catch (error) {
            console.error('Error al cargar descuentos:', error);
            throw error;
        }
    }

    /**
     * Renderizar tabla de descuentos
     */
    renderDescuentos() {
        if (this.descuentos.length === 0) {
            this.dom.containerTabla.classList.add('hidden');
            this.dom.emptyState.classList.remove('hidden');
            return;
        }

        this.dom.containerTabla.classList.remove('hidden');
        this.dom.emptyState.classList.add('hidden');

        this.dom.tbodyDescuentos.innerHTML = this.descuentos.map(d => `
            <tr class="hover:bg-gray-700 transition">
                <td class="px-6 py-4">
                    <div class="text-sm font-medium text-white">${this.escapeHtml(d.nombre)}</div>
                    ${d.descripcion ? `<div class="text-xs text-gray-400">${this.escapeHtml(d.descripcion)}</div>` : ''}
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    ${this.renderBadgeTipo(d.tipo)}
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="text-sm font-semibold text-green-400">
                        ${d.tipo === 'porcentaje' ? `${d.valor}%` : `$${d.valor.toFixed(2)}`}
                    </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="text-sm text-gray-300">${this.formatAplicableA(d)}</span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="text-xs text-gray-400">
                        <div>Inicio: ${this.formatFecha(d.fecha_inicio)}</div>
                        <div>Fin: ${this.formatFecha(d.fecha_fin)}</div>
                    </div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="flex items-center gap-3">
                        ${this.renderBadgeEstado(d.activo)}
                        <label class="relative inline-flex items-center cursor-pointer">
                            <input 
                                type="checkbox" 
                                class="sr-only peer" 
                                ${d.activo ? 'checked' : ''}
                                onchange="descuentosModule.toggleEstado(${d.id}, ${d.activo})"
                            >
                            <div class="w-11 h-6 bg-gray-600 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-pink-800 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-pink-600"></div>
                        </label>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    /**
     * Toggle estado de un descuento
     */
    async toggleEstado(descuentoId, estadoActual) {
        try {
            const nuevoEstado = !estadoActual;
            const response = await this.apiClient.patch(
                `/descuentos/${descuentoId}/estado`,
                { activo: nuevoEstado }
            );

            if (response.success) {
                const accion = nuevoEstado ? 'activado' : 'desactivado';
                alert(`Descuento ${accion} correctamente`);
                await this.loadDescuentos();
            }
        } catch (error) {
            console.error('Error al cambiar estado:', error);
            alert('Error al cambiar el estado del descuento');
            // Recargar para revertir el toggle visualmente
            await this.loadDescuentos();
        }
    }

    /**
     * Renderizar badge de tipo
     */
    renderBadgeTipo(tipo) {
        if (tipo === 'porcentaje') {
            return '<span class="bg-blue-900 text-blue-200 text-xs font-medium px-2.5 py-0.5 rounded border border-blue-700">Porcentaje</span>';
        }
        return '<span class="bg-purple-900 text-purple-200 text-xs font-medium px-2.5 py-0.5 rounded border border-purple-700">Monto Fijo</span>';
    }

    /**
     * Renderizar badge de estado
     */
    renderBadgeEstado(activo) {
        if (activo) {
            return '<span class="bg-green-900 text-green-200 text-xs font-medium px-2.5 py-0.5 rounded border border-green-700">Activo</span>';
        }
        return '<span class="bg-gray-700 text-gray-300 text-xs font-medium px-2.5 py-0.5 rounded border border-gray-600">Inactivo</span>';
    }

    /**
     * Formatear aplicable_a
     */
    formatAplicableA(descuento) {
        switch (descuento.aplicable_a) {
            case 'global':
                return 'Global';
            case 'categoria':
                return `Categoría: ${descuento.categoria || 'N/A'}`;
            case 'producto':
                return `Producto ID: ${descuento.producto_id || 'N/A'}`;
            default:
                return descuento.aplicable_a;
        }
    }

    /**
     * Formatear fecha
     */
    formatFecha(fecha) {
        if (!fecha) return 'N/A';
        try {
            const date = new Date(fecha);
            return date.toLocaleDateString('es-MX', {
                year: 'numeric',
                month: '2-digit',
                day: '2-digit'
            });
        } catch {
            return fecha;
        }
    }

    /**
     * Mostrar/ocultar loading
     */
    showLoading(show) {
        if (show) {
            this.dom.loadingState.classList.remove('hidden');
            this.dom.containerTabla.classList.add('hidden');
            this.dom.emptyState.classList.add('hidden');
        } else {
            this.dom.loadingState.classList.add('hidden');
        }
    }

    /**
     * Escapar HTML para prevenir XSS
     */
    escapeHtml(text) {
        if (!text) return '';
        const map = {
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#039;'
        };
        return String(text).replace(/[&<>"']/g, m => map[m]);
    }
}

// Exponer al scope global
window.DescuentosGerenteModule = DescuentosGerenteModule;
