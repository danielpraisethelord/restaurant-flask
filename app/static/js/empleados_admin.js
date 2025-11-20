/**
 * Módulo de Gestión de Empleados (Administrador)
 * Maneja CRUD completo de empleados con generación de PIN
 */
class EmpleadosAdminModule {
    constructor(apiClient) {
        this.apiClient = apiClient;
        this.empleados = [];
        this.empleadoActual = null;
        this.modoEdicion = false;

        // Referencias DOM
        this.dom = {
            // Botones principales
            btnNuevoEmpleado: document.getElementById('btnNuevoEmpleado'),

            // Estados
            loadingState: document.getElementById('loadingState'),
            emptyState: document.getElementById('emptyState'),
            containerTabla: document.getElementById('containerTabla'),

            // Tabla
            tbodyEmpleados: document.getElementById('tbodyEmpleados'),

            // Modal
            modalEmpleado: document.getElementById('modalEmpleado'),
            modalBackdrop: document.getElementById('modalBackdrop'),
            modalPanel: document.getElementById('modalPanel'),
            modalTitle: document.getElementById('modalTitle'),
            formEmpleado: document.getElementById('formEmpleado'),
            btnCerrarModal: document.getElementById('btnCerrarModal'),
            btnCancelar: document.getElementById('btnCancelar'),
            btnGuardar: document.getElementById('btnGuardar'),

            // Inputs del formulario
            inputNombre: document.getElementById('inputNombre'),
            inputRol: document.getElementById('inputRol'),
            inputCodigo: document.getElementById('inputCodigo'),
            btnGenerarPin: document.getElementById('btnGenerarPin'),

            // Validación
            alertValidacion: document.getElementById('alertValidacion'),
            mensajeValidacion: document.getElementById('mensajeValidacion'),

            // Errores
            errorNombre: document.getElementById('errorNombre'),
            errorRol: document.getElementById('errorRol'),
            errorCodigo: document.getElementById('errorCodigo')
        };
    }

    /**
     * Inicializar módulo
     */
    async init() {
        console.log('Inicializando EmpleadosAdminModule...');
        this.setupEventListeners();
        await this.loadData();
    }

    /**
     * Configurar event listeners
     */
    setupEventListeners() {
        // Botón nuevo empleado
        this.dom.btnNuevoEmpleado.addEventListener('click', () => this.openModalNuevo());

        // Modal
        this.dom.btnCerrarModal.addEventListener('click', () => this.closeModal());
        this.dom.btnCancelar.addEventListener('click', () => this.closeModal());
        this.dom.formEmpleado.addEventListener('submit', (e) => this.handleSubmit(e));

        // Generar PIN
        this.dom.btnGenerarPin.addEventListener('click', () => this.generarPinAleatorio());

        // Input código: solo números
        this.dom.inputCodigo.addEventListener('input', (e) => {
            e.target.value = e.target.value.replace(/\D/g, '').substring(0, 4);
        });

        // Cerrar modal al hacer click fuera
        this.dom.modalEmpleado.addEventListener('click', (e) => {
            if (e.target === this.dom.modalEmpleado || e.target === this.dom.modalBackdrop) {
                this.closeModal();
            }
        });
    }

    /**
     * Cargar datos iniciales
     */
    async loadData() {
        this.showLoading(true);
        try {
            await this.loadEmpleados();
        } catch (error) {
            console.error('Error al cargar datos:', error);
            // alert('Error al cargar los datos. Por favor recarga la página.');
        } finally {
            this.showLoading(false);
        }
    }

    /**
     * Cargar empleados desde el API
     */
    async loadEmpleados() {
        try {
            const response = await this.apiClient.get('/empleados');
            if (response.success) {
                this.empleados = response.empleados;
                this.renderEmpleados();
            }
        } catch (error) {
            console.error('Error al cargar empleados:', error);
            throw error;
        }
    }

    /**
     * Renderizar tabla de empleados
     */
    renderEmpleados() {
        if (this.empleados.length === 0) {
            this.dom.containerTabla.classList.add('hidden');
            this.dom.emptyState.classList.remove('hidden');
            return;
        }

        this.dom.containerTabla.classList.remove('hidden');
        this.dom.emptyState.classList.add('hidden');

        this.dom.tbodyEmpleados.innerHTML = this.empleados.map(e => `
            <tr class="hover:bg-slate-800/30 transition-colors group">
                <td class="px-6 py-4">
                    <div class="text-sm font-medium text-white">${this.escapeHtml(e.nombre)}</div>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    ${this.renderBadgeRol(e.rol)}
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="font-mono text-lg text-indigo-300 tracking-wider bg-indigo-500/10 px-2 py-1 rounded-lg border border-indigo-500/20">${this.escapeHtml(e.codigo)}</span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm">
                    <div class="flex gap-2 opacity-70 group-hover:opacity-100 transition-opacity">
                        <button 
                            onclick="empleadosModule.openModalEditar(${e.id})"
                            class="p-1.5 rounded-lg text-blue-400 hover:bg-blue-400/10 transition-colors"
                            title="Editar"
                        >
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                        </button>
                        <button 
                            onclick="empleadosModule.eliminarEmpleado(${e.id}, '${this.escapeHtml(e.nombre)}')"
                            class="p-1.5 rounded-lg text-red-400 hover:bg-red-400/10 transition-colors"
                            title="Eliminar"
                        >
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    /**
     * Renderizar badge de rol
     */
    renderBadgeRol(rol) {
        const badges = {
            'administrador': '<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-500/10 text-red-400 border border-red-500/20">Administrador</span>',
            'gerente': '<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">Gerente</span>',
            'cajero': '<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Cajero</span>',
            'cocinero': '<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-500/10 text-orange-400 border border-orange-500/20">Cocinero</span>'
        };
        return badges[rol] || rol;
    }

    /**
     * Abrir modal para nuevo empleado
     */
    openModalNuevo() {
        this.modoEdicion = false;
        this.empleadoActual = null;
        this.dom.modalTitle.textContent = 'Nuevo Empleado';
        this.dom.btnGuardar.textContent = 'Crear Empleado';
        this.resetForm();
        this.showModal();
    }

    /**
     * Abrir modal para editar empleado
     */
    async openModalEditar(empleadoId) {
        this.modoEdicion = true;
        this.dom.modalTitle.textContent = 'Editar Empleado';
        this.dom.btnGuardar.textContent = 'Actualizar Empleado';

        try {
            const response = await this.apiClient.get(`/empleados/${empleadoId}`);
            if (response.success) {
                this.empleadoActual = response.empleado;
                this.fillForm(this.empleadoActual);
                this.showModal();
            }
        } catch (error) {
            console.error('Error al cargar empleado:', error);
            alert('Error al cargar el empleado');
        }
    }

    /**
     * Llenar formulario con datos del empleado
     */
    fillForm(empleado) {
        this.dom.inputNombre.value = empleado.nombre;
        this.dom.inputRol.value = empleado.rol;
        this.dom.inputCodigo.value = empleado.codigo;
    }

    /**
     * Resetear formulario
     */
    resetForm() {
        this.dom.formEmpleado.reset();
        this.hideAllErrors();
    }

    /**
     * Generar PIN aleatorio
     */
    async generarPinAleatorio() {
        try {
            const response = await this.apiClient.post('/empleados/generar-pin');
            if (response.success) {
                // Animación de cambio
                this.dom.inputCodigo.classList.add('animate-pulse', 'text-indigo-400');
                this.dom.inputCodigo.value = response.pin;
                
                setTimeout(() => {
                    this.dom.inputCodigo.classList.remove('animate-pulse', 'text-indigo-400');
                }, 500);
            }
        } catch (error) {
            console.error('Error al generar PIN:', error);
            alert('Error al generar PIN');
        }
    }

    /**
     * Validar formulario completo
     */
    validateForm() {
        this.hideAllErrors();
        let isValid = true;

        // Validar nombre
        const nombre = this.dom.inputNombre.value.trim();
        if (!nombre || nombre.length < 3) {
            this.dom.errorNombre.textContent = 'El nombre debe tener al menos 3 caracteres';
            this.dom.errorNombre.classList.remove('hidden');
            isValid = false;
        }

        // Validar rol
        if (!this.dom.inputRol.value) {
            this.dom.errorRol.textContent = 'El rol es requerido';
            this.dom.errorRol.classList.remove('hidden');
            isValid = false;
        }

        // Validar código
        const codigo = this.dom.inputCodigo.value;
        if (!codigo || codigo.length !== 4 || !/^\d{4}$/.test(codigo)) {
            this.dom.errorCodigo.textContent = 'El código debe tener exactamente 4 dígitos';
            this.dom.errorCodigo.classList.remove('hidden');
            isValid = false;
        }

        return isValid;
    }

    /**
     * Ocultar todos los errores
     */
    hideAllErrors() {
        this.dom.errorNombre.classList.add('hidden');
        this.dom.errorRol.classList.add('hidden');
        this.dom.errorCodigo.classList.add('hidden');
        this.dom.alertValidacion.classList.add('hidden');
    }

    /**
     * Mostrar error de validación general
     */
    showValidationError(mensaje) {
        this.dom.mensajeValidacion.textContent = mensaje;
        this.dom.alertValidacion.classList.remove('hidden');
    }

    /**
     * Manejar submit del formulario
     */
    async handleSubmit(e) {
        e.preventDefault();

        if (!this.validateForm()) {
            return;
        }

        const data = {
            nombre: this.dom.inputNombre.value.trim(),
            rol: this.dom.inputRol.value,
            codigo: this.dom.inputCodigo.value
        };

        try {
            this.dom.btnGuardar.disabled = true;
            this.dom.btnGuardar.textContent = 'Guardando...';

            let response;
            if (this.modoEdicion) {
                response = await this.apiClient.put(`/empleados/${this.empleadoActual.id}`, data);
            } else {
                response = await this.apiClient.post('/empleados', data);
            }

            if (response.success) {
                // alert(this.modoEdicion ? 'Empleado actualizado correctamente' : 'Empleado creado correctamente');
                this.closeModal();
                await this.loadEmpleados();
            } else {
                throw new Error(response.message || 'Error al guardar el empleado');
            }
        } catch (error) {
            console.error('Error al guardar empleado:', error);
            if (error.response && error.response.errors) {
                // Mostrar errores de validación del backend
                const errors = error.response.errors;
                if (errors.nombre) this.dom.errorNombre.textContent = errors.nombre;
                if (errors.rol) this.dom.errorRol.textContent = errors.rol;
                if (errors.codigo) this.dom.errorCodigo.textContent = errors.codigo;
            } else {
                this.showValidationError(error.message || 'Error al guardar el empleado');
            }
        } finally {
            this.dom.btnGuardar.disabled = false;
            this.dom.btnGuardar.textContent = this.modoEdicion ? 'Actualizar Empleado' : 'Crear Empleado';
        }
    }

    /**
     * Eliminar empleado
     */
    async eliminarEmpleado(empleadoId, nombreEmpleado) {
        if (!confirm(`¿Estás seguro de eliminar a "${nombreEmpleado}"?\n\nEsta acción no se puede deshacer.`)) {
            return;
        }

        try {
            const response = await this.apiClient.delete(`/empleados/${empleadoId}`);
            if (response.success) {
                // alert('Empleado eliminado correctamente');
                await this.loadEmpleados();
            }
        } catch (error) {
            console.error('Error al eliminar empleado:', error);
            alert('Error al eliminar el empleado');
        }
    }

    /**
     * Mostrar/ocultar modal
     */
    showModal() {
        this.dom.modalEmpleado.classList.remove('hidden');
        // Animations
        setTimeout(() => {
            this.dom.modalBackdrop.classList.remove('opacity-0');
            this.dom.modalPanel.classList.remove('opacity-0', 'translate-y-4', 'sm:translate-y-0', 'sm:scale-95');
        }, 10);
    }

    closeModal() {
        this.dom.modalBackdrop.classList.add('opacity-0');
        this.dom.modalPanel.classList.add('opacity-0', 'translate-y-4', 'sm:translate-y-0', 'sm:scale-95');

        setTimeout(() => {
            this.dom.modalEmpleado.classList.add('hidden');
            this.resetForm();
        }, 300);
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
window.EmpleadosAdminModule = EmpleadosAdminModule;
