/**
 * Módulo de Dashboard de Cocina en Tiempo Real
 * Usa WebSockets (Socket.IO) para actualizaciones en vivo
 */
class CocinaDashboardModule {
    constructor(apiClient) {
        this.apiClient = apiClient;
        this.ordenes = [];
        this.socket = null;
        this.timers = {}; // Almacena intervalos de timers por orden_id

        // Referencias DOM
        this.dom = {
            conexion: document.getElementById('conexion-estado'),
            contador: document.getElementById('contador-ordenes'),
            loadingState: document.getElementById('loadingState'),
            emptyState: document.getElementById('emptyState'),
            containerOrdenes: document.getElementById('containerOrdenes')
        };
    }

    /**
     * Inicializar módulo
     */
    async init() {
        console.log('Inicializando CocinaDashboardModule...');
        this.connectWebSocket();
        await this.loadOrdenesPendientes();
    }

    /**
     * Conectar WebSocket
     */
    connectWebSocket() {
        try {
            // Conectar a Socket.IO
            this.socket = io();

            this.socket.on('connect', () => {
                console.log('✅ WebSocket conectado');
                this.updateConexionEstado('conectado');
            });

            this.socket.on('disconnect', () => {
                console.log('❌ WebSocket desconectado');
                this.updateConexionEstado('desconectado');
            });

            // Escuchar nueva orden
            this.socket.on('nueva_orden', (data) => {
                console.log('📥 Nueva orden recibida:', data);
                this.handleNuevaOrden(data.orden);
            });

            // Escuchar actualización de estado
            this.socket.on('estado_orden_actualizado', (data) => {
                console.log('🔄 Estado actualizado:', data);
                this.handleEstadoActualizado(data.orden_id, data.estado);
            });

        } catch (error) {
            console.error('Error conectando WebSocket:', error);
            this.updateConexionEstado('error');
        }
    }

    /**
     * Actualizar indicador de conexión
     */
    /**
     * Actualizar indicador de conexión
     */
    updateConexionEstado(estado) {
        const estados = {
            'conectado': {
                class: 'border-emerald-500/30 bg-emerald-500/10',
                text: 'Conectado - En tiempo real',
                color: 'text-emerald-400',
                icon: '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>'
            },
            'desconectado': {
                class: 'border-red-500/30 bg-red-500/10',
                text: 'Desconectado - Intentando reconectar...',
                color: 'text-red-400',
                icon: '<div class="animate-spin h-4 w-4 border-2 border-red-500 border-t-transparent rounded-full"></div>'
            },
            'error': {
                class: 'border-amber-500/30 bg-amber-500/10',
                text: 'Error de conexión - Recarga la página',
                color: 'text-amber-400',
                icon: '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>'
            }
        };

        const config = estados[estado] || estados['error'];
        this.dom.conexion.className = `mb-6 p-4 rounded-xl border backdrop-blur-sm flex items-center gap-3 animate-fade-in ${config.class}`;
        this.dom.conexion.innerHTML = `
            <div class="${config.color}">${config.icon}</div>
            <p class="text-sm font-bold ${config.color}">${config.text}</p>
        `;
    }

    /**
     * Cargar órdenes pendientes
     */
    async loadOrdenesPendientes() {
        this.showLoading(true);
        try {
            const response = await this.apiClient.get('/ordenes/pendientes');
            if (response.success) {
                this.ordenes = response.ordenes;
                this.renderOrdenes();
            }
        } catch (error) {
            console.error('Error cargando órdenes:', error);
            // alert('Error al cargar órdenes pendientes');
        } finally {
            this.showLoading(false);
        }
    }

    /**
     * Manejar nueva orden (WebSocket)
     */
    handleNuevaOrden(orden) {
        // Agregar al inicio de la lista
        this.ordenes.unshift(orden);
        
        // Reproducir sonido
        this.playNotificationSound();
        
        // Mostrar notificación
        this.showNotification(`Nueva orden #${orden.id}`);
        
        // Re-renderizar
        this.renderOrdenes();
    }

    /**
     * Manejar actualización de estado (WebSocket)
     */
    handleEstadoActualizado(orden_id, nuevo_estado) {
        const index = this.ordenes.findIndex(o => o.id === orden_id);
        if (index !== -1) {
            this.ordenes[index].estado_cocina = nuevo_estado;
            
            // Si está entregada, removerla después de 2 segundos
            if (nuevo_estado === 'entregada') {
                setTimeout(() => {
                    this.ordenes = this.ordenes.filter(o => o.id !== orden_id);
                    this.renderOrdenes();
                }, 2000);
            }
        }
        
        this.renderOrdenes();
    }

    /**
     * Render órdenes en grid
     */
    renderOrdenes() {
        // Detener todos los timers anteriores
        Object.values(this.timers).forEach(interval => clearInterval(interval));
        this.timers = {};

        // Actualizar contador
        const pendientes = this.ordenes.filter(o => o.estado_cocina !== 'entregada');
        this.dom.contador.textContent = `${pendientes.length} pendiente${pendientes.length !== 1 ? 's' : ''}`;

        if (this.ordenes.length === 0) {
            this.dom.containerOrdenes.classList.add('hidden');
            this.dom.emptyState.classList.remove('hidden');
            return;
        }

        this.dom.containerOrdenes.classList.remove('hidden');
        this.dom.emptyState.classList.add('hidden');

        this.dom.containerOrdenes.innerHTML = this.ordenes.map(orden => 
            this.renderOrdenCard(orden)
        ).join('');

        // Iniciar timers para cada orden
        this.ordenes.forEach(orden => {
            this.startTimer(orden.id, orden.fecha);
        });
    }

    /**
     * Renderizar tarjeta de orden
     */
    renderOrdenCard(orden) {
        const estadoConfig = this.getEstadoConfig(orden.estado_cocina);
        const productos = orden.productos || [];
        
        return `
            <div class="glass-card p-0 overflow-hidden hover:scale-[1.02] transition-all duration-300 orden-card border-l-4 ${estadoConfig.borderColor}" data-orden-id="${orden.id}">
                <!-- Header -->
                <div class="p-5 border-b border-white/5 bg-slate-800/30">
                    <div class="flex justify-between items-center mb-3">
                        <h3 class="text-xl font-bold text-white flex items-center gap-2">
                            <span class="text-slate-400 text-sm font-normal">#</span>${orden.id}
                        </h3>
                        <span class="px-3 py-1 rounded-lg text-xs font-bold border ${estadoConfig.badgeClass}">
                            ${estadoConfig.label}
                        </span>
                    </div>

                    <!-- Timer -->
                    <div class="flex items-center gap-2 text-sm">
                        <svg class="w-4 h-4 ${estadoConfig.timerColor}" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                        <span class="text-slate-400">Tiempo:</span>
                        <span id="timer-${orden.id}" class="font-mono font-bold ${estadoConfig.timerColor}">
                            00m 00s
                        </span>
                    </div>
                </div>

                <!-- Productos -->
                <div class="p-5 bg-slate-900/20">
                    <p class="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Productos (${productos.reduce((acc, p) => acc + p.cantidad, 0)})</p>
                    <ul class="space-y-2 max-h-60 overflow-y-auto custom-scrollbar pr-1">
                        ${productos.map(p => `
                            <li class="flex justify-between items-start p-3 bg-slate-800/50 rounded-xl border border-slate-700/50">
                                <div class="flex-1">
                                    <span class="text-white font-medium block">${this.escapeHtml(p.producto_nombre || 'Producto')}</span>
                                    <span class="text-slate-400 text-xs">${this.escapeHtml(p.producto_categoria || '')}</span>
                                </div>
                                <span class="ml-3 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 px-2.5 py-1 rounded-lg text-sm font-bold">x${p.cantidad}</span>
                            </li>
                        `).join('')}
                    </ul>
                </div>

                <!-- Botones de Acción -->
                <div class="p-5 border-t border-white/5 bg-slate-800/30">
                    <div class="flex gap-2">
                        ${this.renderBotonesAccion(orden)}
                    </div>
                </div>
            </div>
        `;
    }

    /**
     * Renderizar botones según estado
     */
    renderBotonesAccion(orden) {
        const estado = orden.estado_cocina;

        if (estado === 'pendiente') {
            return `
                <button 
                    onclick="cocinaModule.cambiarEstado(${orden.id}, 'en_preparacion')"
                    class="flex-1 bg-amber-600 hover:bg-amber-500 text-white py-3 rounded-xl font-bold transition-all shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 group"
                >
                    <svg class="w-5 h-5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 14v6m-3-3h6M6 10h2a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v2a2 2 0 002 2zm10 0h2a2 2 0 002-2V6a2 2 0 00-2-2h-2a2 2 0 00-2 2v2a2 2 0 002 2zM6 20h2a2 2 0 002-2v-2a2 2 0 00-2-2H6a2 2 0 00-2 2v2a2 2 0 002 2z"></path></svg>
                    Iniciar Preparación
                </button>
            `;
        }

        if (estado === 'en_preparacion') {
            return `
                <button 
                    onclick="cocinaModule.cambiarEstado(${orden.id}, 'lista')"
                    class="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white py-3 rounded-xl font-bold transition-all shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 group"
                >
                    <svg class="w-5 h-5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg>
                    Marcar Lista
                </button>
            `;
        }

        if (estado === 'lista') {
            return `
                <button 
                    onclick="cocinaModule.cambiarEstado(${orden.id}, 'entregada')"
                    class="flex-1 bg-blue-600 hover:bg-blue-500 text-white py-3 rounded-xl font-bold transition-all shadow-lg shadow-blue-500/20 flex items-center justify-center gap-2 group"
                >
                    <svg class="w-5 h-5 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"></path></svg>
                    Entregar Orden
                </button>
            `;
        }

        return '';
    }

    /**
     * Cambiar estado de una orden
     */
    async cambiarEstado(ordenId, nuevoEstado) {
        try {
            const response = await this.apiClient.put(`/ordenes/${ordenId}/estado`, {
                estado_cocina: nuevoEstado
            });

            if (response.success) {
                // La actualización llegará por WebSocket, no actualizar manualmente
                console.log(`Estado actualizado para orden #${ordenId}`);
            }
        } catch (error) {
            console.error('Error actualizando estado:', error);
            this.showNotification('Error al actualizar estado', 'error');
        }
    }

    /**
     * Iniciar timer para una orden
     */
    startTimer(ordenId, fechaOrden) {
        const timerElement = document.getElementById(`timer-${ordenId}`);
        if (!timerElement) return;

        const updateTimer = () => {
            const fechaInicio = new Date(fechaOrden);
            const ahora = new Date();
            const diff = Math.floor((ahora - fechaInicio) / 1000); // segundos

            const minutos = Math.floor(diff / 60);
            const segundos = diff % 60;

            if (minutos > 0) {
                timerElement.textContent = `${minutos}m ${segundos}s`;
            } else {
                timerElement.textContent = `${segundos}s`;
            }
        };

        // Actualizar inmediatamente
        updateTimer();

        // Actualizar cada segundo
        this.timers[ordenId] = setInterval(updateTimer, 1000);
    }

    /**
     * Configuración de estados
     */
    getEstadoConfig(estado) {
        const configs = {
            'pendiente': {
                label: 'PENDIENTE',
                badgeClass: 'bg-red-500/20 text-red-300 border-red-500/30',
                borderColor: 'border-red-500',
                timerColor: 'text-red-400'
            },
            'en_preparacion': {
                label: 'EN PREPARACIÓN',
                badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
                borderColor: 'border-amber-500',
                timerColor: 'text-amber-400'
            },
            'lista': {
                label: 'LISTA',
                badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
                borderColor: 'border-emerald-500',
                timerColor: 'text-emerald-400'
            },
            'entregada': {
                label: 'ENTREGADA',
                badgeClass: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
                borderColor: 'border-blue-500',
                timerColor: 'text-blue-400'
            }
        };

        return configs[estado] || configs['pendiente'];
    }

    /**
     * Reproducir sonido de notificación
     */
    playNotificationSound() {
        try {
            // Crear audio context para sonido beep
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);

            oscillator.frequency.value = 800;
            oscillator.type = 'sine';

            gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);

            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + 0.5);
        } catch (error) {
            console.error('Error reproduciendo sonido:', error);
        }
    }

    /**
     * Mostrar notificación
     */
    showNotification(mensaje) {
        // Crear notificación toast
        const toast = document.createElement('div');
        toast.className = 'fixed top-4 right-4 bg-red-600 text-white px-6 py-3 rounded-lg shadow-2xl z-50 animate-bounce';
        toast.innerHTML = `<p class="font-bold">${this.escapeHtml(mensaje)}</p>`;
        document.body.appendChild(toast);

        // Remover después de 3 segundos
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transition = 'opacity 0.5s';
            setTimeout(() => toast.remove(), 500);
        }, 3000);
    }

    /**
     * Mostrar/ocultar loading
     */
    showLoading(show) {
        if (show) {
            this.dom.loadingState.classList.remove('hidden');
            this.dom.containerOrdenes.classList.add('hidden');
            this.dom.emptyState.classList.add('hidden');
        } else {
            this.dom.loadingState.classList.add('hidden');
        }
    }

    /**
     * Escapar HTML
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
window.CocinaDashboardModule = CocinaDashboardModule;
