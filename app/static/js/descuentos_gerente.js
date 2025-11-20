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
            <tr class="hover:bg-slate-800/50 transition-colors border-b border-slate-700/50 last:border-0">
                <td class="px-6 py-4">
                    <div class="text-sm font-medium text-white">${this.escapeHtml(d.nombre)}</div>
                    ${d.descripcion ? `<div class="text-xs text-slate-400">${this.escapeHtml(d.descripcion)}</div>` : ''}
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    ${this.renderBadgeTipo(d.tipo)}
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="text-sm font-bold text-emerald-400">
                        ${d.tipo === 'porcentaje' ? `${d.valor}%` : `$${d.valor.toFixed(2)}`}
                    </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="text-sm text-slate-300">${this.formatAplicableA(d)}</span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="text-xs text-slate-400">
                        <div class="flex items-center gap-1">
                            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                            ${this.formatFecha(d.fecha_inicio)}
                        </div>
                        <div class="flex items-center gap-1 mt-0.5">
                            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>
                            ${this.formatFecha(d.fecha_fin)}
                        </div>
                    </div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-right">
                    <div class="flex items-center justify-end gap-3">
                        ${this.renderBadgeEstado(d.activo)}
                        <label class="relative inline-flex items-center cursor-pointer">
                            <input 
                                type="checkbox" 
                                class="sr-only peer" 
                                ${d.activo ? 'checked' : ''}
                                onchange="descuentosModule.toggleEstado(${d.id}, ${d.activo})"
                            >
                            <div class="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-500 shadow-inner"></div>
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
                // Usar una notificación toast si fuera posible, por ahora alert es funcional pero intrusivo
                // Idealmente implementar un sistema de notificaciones global
                // alert(`Descuento ${accion} correctamente`); 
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
            return '<span class="bg-blue-500/20 text-blue-300 text-xs font-bold px-2.5 py-0.5 rounded-full border border-blue-500/30">Porcentaje</span>';
        }
        return '<span class="bg-purple-500/20 text-purple-300 text-xs font-bold px-2.5 py-0.5 rounded-full border border-purple-500/30">Monto Fijo</span>';
    }

    /**
     * Renderizar badge de estado
     */
    renderBadgeEstado(activo) {
        if (activo) {
            return '<span class="bg-emerald-500/20 text-emerald-300 text-xs font-bold px-2.5 py-0.5 rounded-full border border-emerald-500/30">Activo</span>';
        }
        return '<span class="bg-slate-700/50 text-slate-400 text-xs font-bold px-2.5 py-0.5 rounded-full border border-slate-600/50">Inactivo</span>';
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
