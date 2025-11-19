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
    updateConexionEstado(estado) {
        const estados = {
            'conectado': {
                class: 'border-green-500',
                text: '✅ Conectado - Actualizaciones en tiempo real activas',
                color: 'text-green-300'
            },
            'desconectado': {
                class: 'border-red-500',
                text: '❌ Desconectado - Intentando reconectar...',
                color: 'text-red-300'
            },
            'error': {
                class: 'border-yellow-500',
                text: '⚠️ Error de conexión - Por favor recarga la página',
                color: 'text-yellow-300'
            }
        };

        const config = estados[estado] || estados['error'];
        this.dom.conexion.className = `mb-4 p-3 bg-gray-800 rounded-lg border-l-4 ${config.class}`;
        this.dom.conexion.innerHTML = `<p class="text-sm ${config.color}">${config.text}</p>`;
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
            alert('Error al cargar órdenes pendientes');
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
            <div class="bg-gray-800 rounded-lg shadow-xl border-l-4 ${estadoConfig.borderColor} p-6 transition-all duration-300 hover:shadow-2xl orden-card" data-orden-id="${orden.id}">
                <!-- Header -->
                <div class="flex justify-between items-center mb-4">
                    <h3 class="text-2xl font-bold text-white">Orden #${orden.id}</h3>
                    <span class="px-3 py-1 rounded-full text-xs font-bold ${estadoConfig.badgeClass}">
                        ${estadoConfig.label}
                    </span>
                </div>

                <!-- Timer -->
                <div class="mb-4 p-3 bg-gray-700 rounded-lg">
                    <p class="text-sm text-gray-400">Tiempo transcurrido:</p>
                    <p id="timer-${orden.id}" class="text-xl font-bold ${estadoConfig.timerColor}">
                        Calculando...
                    </p>
                </div>

                <!-- Productos -->
                <div class="mb-4">
                    <p class="text-sm text-gray-400 mb-2">Productos:</p>
                    <ul class="space-y-2">
                        ${productos.map(p => `
                            <li class="flex justify-between items-center p-2 bg-gray-700 rounded">
                                <div>
                                    <span class="text-white font-medium">${this.escapeHtml(p.producto_nombre || 'Producto')}</span>
                                    <span class="text-gray-400 text-sm ml-2">${this.escapeHtml(p.producto_categoria || '')}</span>
                                </div>
                                <span class="bg-blue-600 text-white px-2 py-1 rounded text-sm font-bold">x${p.cantidad}</span>
                            </li>
                        `).join('')}
                    </ul>
                </div>

                <!-- Botones de Acción -->
                <div class="flex gap-2">
                    ${this.renderBotonesAccion(orden)}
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
                    class="flex-1 bg-yellow-600 hover:bg-yellow-500 text-white py-2 rounded-lg font-bold transition"
                >
                    🍳 Iniciar Preparación
                </button>
            `;
        }

        if (estado === 'en_preparacion') {
            return `
                <button 
                    onclick="cocinaModule.cambiarEstado(${orden.id}, 'lista')"
                    class="flex-1 bg-green-600 hover:bg-green-500 text-white py-2 rounded-lg font-bold transition"
                >
                    ✅ Marcar como Lista
                </button>
            `;
        }

        if (estado === 'lista') {
            return `
                <button 
                    onclick="cocinaModule.cambiarEstado(${orden.id}, 'entregada')"
                    class="flex-1 bg-blue-600 hover:bg-blue-500 text-white py-2 rounded-lg font-bold transition"
                >
                    🚚 Marcar como Entregada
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
            alert('Error al actualizar estado de la orden');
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
                timerElement.textContent = `Hace ${minutos}m ${segundos}s`;
            } else {
                timerElement.textContent = `Hace ${segundos}s`;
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
                badgeClass: 'bg-red-900 text-red-200',
                borderColor: 'border-red-600',
                timerColor: 'text-red-400'
            },
            'en_preparacion': {
                label: 'EN PREPARACIÓN',
                badgeClass: 'bg-yellow-900 text-yellow-200',
                borderColor: 'border-yellow-600',
                timerColor: 'text-yellow-400'
            },
            'lista': {
                label: 'LISTA',
                badgeClass: 'bg-green-900 text-green-200',
                borderColor: 'border-green-600',
                timerColor: 'text-green-400'
            },
            'entregada': {
                label: 'ENTREGADA',
                badgeClass: 'bg-blue-900 text-blue-200',
                borderColor: 'border-blue-600',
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
