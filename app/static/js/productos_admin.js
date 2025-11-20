/**
 * Módulo de Gestión de Productos (Administrador)
 * Maneja CRUD completo de productos del menú
 */
class ProductosAdminModule {
    constructor(apiClient) {
        this.apiClient = apiClient;
        this.productos = [];
        this.categorias = [];
        this.productoActual = null;
        this.modoEdicion = false;

        // Referencias DOM
        this.dom = {
            // Filtros
            inputBusqueda: document.getElementById('inputBusqueda'),
            selectCategoria: document.getElementById('selectCategoria'),
            selectEstado: document.getElementById('selectEstado'),

            // Botones principales
            btnNuevoProducto: document.getElementById('btnNuevoProducto'),

            // Estados
            loadingState: document.getElementById('loadingState'),
            emptyState: document.getElementById('emptyState'),
            containerTabla: document.getElementById('containerTabla'),

            // Tabla
            tbodyProductos: document.getElementById('tbodyProductos'),

            // Modal
            modalProducto: document.getElementById('modalProducto'),
            modalBackdrop: document.getElementById('modalBackdrop'),
            modalPanel: document.getElementById('modalPanel'),
            modalTitle: document.getElementById('modalTitle'),
            formProducto: document.getElementById('formProducto'),
            btnCerrarModal: document.getElementById('btnCerrarModal'),
            btnCancelar: document.getElementById('btnCancelar'),
            btnGuardar: document.getElementById('btnGuardar'),

            // Inputs del formulario
            inputNombre: document.getElementById('inputNombre'),
            inputCategoria: document.getElementById('inputCategoria'),
            inputPrecio: document.getElementById('inputPrecio'),
            inputCosto: document.getElementById('inputCosto'),
            inputDescripcion: document.getElementById('inputDescripcion'),
            inputImagen: document.getElementById('inputImagen'),
            inputEstado: document.getElementById('inputEstado'),

            // Preview y validación
            previewContainer: document.getElementById('previewContainer'),
            previewImagen: document.getElementById('previewImagen'),
            alertValidacion: document.getElementById('alertValidacion'),
            mensajeValidacion: document.getElementById('mensajeValidacion'),

            // Errores
            errorNombre: document.getElementById('errorNombre'),
            errorCategoria: document.getElementById('errorCategoria'),
            errorPrecio: document.getElementById('errorPrecio'),
            errorCosto: document.getElementById('errorCosto')
        };
    }

    /**
     * Inicializar módulo
     */
    async init() {
        console.log('Inicializando ProductosAdminModule...');
        this.setupEventListeners();
        await this.loadData();
    }

    /**
     * Configurar event listeners
     */
    setupEventListeners() {
        // Filtros
        this.dom.inputBusqueda.addEventListener('input', () => this.applyFilters());
        this.dom.selectCategoria.addEventListener('change', () => this.applyFilters());
        this.dom.selectEstado.addEventListener('change', () => this.applyFilters());

        // Botón nuevo producto
        this.dom.btnNuevoProducto.addEventListener('click', () => this.openModalNuevo());

        // Modal
        this.dom.btnCerrarModal.addEventListener('click', () => this.closeModal());
        this.dom.btnCancelar.addEventListener('click', () => this.closeModal());
        this.dom.formProducto.addEventListener('submit', (e) => this.handleSubmit(e));

        // Preview de imagen
        this.dom.inputImagen.addEventListener('input', () => this.updatePreviewImagen());

        // Validación en tiempo real precio > costo
        this.dom.inputPrecio.addEventListener('input', () => this.validatePrecioCosto());
        this.dom.inputCosto.addEventListener('input', () => this.validatePrecioCosto());

        // Cerrar modal al hacer click fuera
        this.dom.modalProducto.addEventListener('click', (e) => {
            if (e.target === this.dom.modalProducto || e.target === this.dom.modalBackdrop) {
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
            await Promise.all([
                this.loadProductos(),
                this.loadCategorias()
            ]);
        } catch (error) {
            console.error('Error al cargar datos:', error);
            // alert('Error al cargar los datos. Por favor recarga la página.');
        } finally {
            this.showLoading(false);
        }
    }

    /**
     * Cargar productos desde el API
     */
    async loadProductos() {
        try {
            const response = await this.apiClient.get('/productos');
            if (response.success) {
                this.productos = response.productos;
                this.applyFilters();
            }
        } catch (error) {
            console.error('Error al cargar productos:', error);
            throw error;
        }
    }

    /**
     * Cargar categorías desde el API
     */
    async loadCategorias() {
        try {
            const response = await this.apiClient.get('/categorias');
            if (response.success) {
                this.categorias = response.categorias;
                this.renderCategoriasSelects();
            }
        } catch (error) {
            console.error('Error al cargar categorías:', error);
            throw error;
        }
    }

    /**
     * Renderizar opciones de categorías en los selects
     */
    renderCategoriasSelects() {
        // Select de filtro
        this.dom.selectCategoria.innerHTML = '<option value="">Todas las categorías</option>';
        this.categorias.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat;
            option.textContent = cat;
            this.dom.selectCategoria.appendChild(option);
        });

        // Select del formulario
        this.dom.inputCategoria.innerHTML = '<option value="">Seleccionar categoría</option>';
        this.categorias.forEach(cat => {
            const option = document.createElement('option');
            option.value = cat;
            option.textContent = cat;
            this.dom.inputCategoria.appendChild(option);
        });
    }

    /**
     * Aplicar filtros a los productos
     */
    applyFilters() {
        const busqueda = this.dom.inputBusqueda.value.toLowerCase().trim();
        const categoria = this.dom.selectCategoria.value;
        const estado = this.dom.selectEstado.value;

        let productosFiltrados = this.productos;

        // Filtro de búsqueda
        if (busqueda) {
            productosFiltrados = productosFiltrados.filter(p =>
                p.nombre.toLowerCase().includes(busqueda) ||
                p.categoria.toLowerCase().includes(busqueda)
            );
        }

        // Filtro de categoría
        if (categoria) {
            productosFiltrados = productosFiltrados.filter(p => p.categoria === categoria);
        }

        // Filtro de estado
        if (estado) {
            productosFiltrados = productosFiltrados.filter(p => p.status === estado);
        }

        this.renderProductos(productosFiltrados);
    }

    /**
     * Renderizar tabla de productos
     */
    renderProductos(productos) {
        if (productos.length === 0) {
            this.dom.containerTabla.classList.add('hidden');
            this.dom.emptyState.classList.remove('hidden');
            return;
        }

        this.dom.containerTabla.classList.remove('hidden');
        this.dom.emptyState.classList.add('hidden');

        this.dom.tbodyProductos.innerHTML = productos.map(p => `
            <tr class="hover:bg-slate-800/30 transition-colors group">
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="relative h-12 w-12 rounded-lg overflow-hidden border border-slate-600 bg-slate-800">
                        <img 
                            src="${this.escapeHtml(p.img) || 'https://ih1.redbubble.net/image.4905811472.8675/bg,f8f8f8-flat,750x,075,f-pad,750x1000,f8f8f8.jpg'}" 
                            alt="${this.escapeHtml(p.nombre)}"
                            class="h-full w-full object-cover"
                            onerror="this.src='https://ih1.redbubble.net/image.4905811472.8675/bg,f8f8f8-flat,750x,075,f-pad,750x1000,f8f8f8.jpg'"
                        >
                    </div>
                </td>
                <td class="px-6 py-4">
                    <div class="text-sm font-medium text-white">${this.escapeHtml(p.nombre)}</div>
                    ${p.descripcion ? `<div class="text-xs text-slate-400 truncate max-w-xs">${this.escapeHtml(p.descripcion)}</div>` : ''}
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                        ${this.escapeHtml(p.categoria)}
                    </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="text-sm font-semibold text-emerald-400">$${p.precio.toFixed(2)}</span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="text-sm text-slate-400">$${p.costo.toFixed(2)}</span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="text-sm font-medium ${this.getMargenColor(p.precio, p.costo)}">
                        ${this.calcularMargen(p.precio, p.costo)}%
                    </span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    ${this.renderBadgeEstado(p.status)}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm">
                    <div class="flex gap-2 opacity-70 group-hover:opacity-100 transition-opacity">
                        <button 
                            onclick="productosModule.openModalEditar(${p.id})"
                            class="p-1.5 rounded-lg text-blue-400 hover:bg-blue-400/10 transition-colors"
                            title="Editar"
                        >
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                        </button>
                        <button 
                            onclick="productosModule.duplicarProducto(${p.id})"
                            class="p-1.5 rounded-lg text-purple-400 hover:bg-purple-400/10 transition-colors"
                            title="Duplicar"
                        >
                            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"></path></svg>
                        </button>
                        <button 
                            onclick="productosModule.eliminarProducto(${p.id}, '${this.escapeHtml(p.nombre)}')"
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
     * Calcular margen de ganancia
     */
    calcularMargen(precio, costo) {
        if (precio <= 0) return '0.0';
        const margen = ((precio - costo) / precio * 100).toFixed(1);
        return margen;
    }

    /**
     * Obtener color del margen
     */
    getMargenColor(precio, costo) {
        const margen = parseFloat(this.calcularMargen(precio, costo));
        if (margen < 20) return 'text-red-400';
        if (margen < 40) return 'text-yellow-400';
        return 'text-emerald-400';
    }

    /**
     * Renderizar badge de estado
     */
    renderBadgeEstado(status) {
        if (status === 'disponible') {
            return '<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">Disponible</span>';
        }
        return '<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-500/10 text-red-400 border border-red-500/20">Fuera de servicio</span>';
    }

    /**
     * Abrir modal para nuevo producto
     */
    openModalNuevo() {
        this.modoEdicion = false;
        this.productoActual = null;
        this.dom.modalTitle.textContent = 'Nuevo Producto';
        this.dom.btnGuardar.textContent = 'Crear Producto';
        this.resetForm();
        this.showModal();
    }

    /**
     * Abrir modal para editar producto
     */
    async openModalEditar(productoId) {
        this.modoEdicion = true;
        this.dom.modalTitle.textContent = 'Editar Producto';
        this.dom.btnGuardar.textContent = 'Actualizar Producto';

        try {
            const response = await this.apiClient.get(`/productos/${productoId}`);
            if (response.success) {
                this.productoActual = response.producto;
                this.fillForm(this.productoActual);
                this.showModal();
            }
        } catch (error) {
            console.error('Error al cargar producto:', error);
            alert('Error al cargar el producto');
        }
    }

    /**
     * Llenar formulario con datos del producto
     */
    fillForm(producto) {
        this.dom.inputNombre.value = producto.nombre;
        this.dom.inputCategoria.value = producto.categoria;
        this.dom.inputPrecio.value = producto.precio;
        this.dom.inputCosto.value = producto.costo;
        this.dom.inputDescripcion.value = producto.descripcion || '';
        this.dom.inputImagen.value = producto.img || '';
        this.dom.inputEstado.checked = producto.status === 'disponible';

        this.updatePreviewImagen();
    }

    /**
     * Resetear formulario
     */
    resetForm() {
        this.dom.formProducto.reset();
        this.dom.inputEstado.checked = true;
        this.hideAllErrors();
        this.dom.previewContainer.classList.add('hidden');
        this.dom.alertValidacion.classList.add('hidden');
    }

    /**
     * Actualizar preview de imagen
     */
    updatePreviewImagen() {
        const url = this.dom.inputImagen.value.trim();
        if (url) {
            this.dom.previewImagen.src = url;
            this.dom.previewContainer.classList.remove('hidden');
        } else {
            this.dom.previewContainer.classList.add('hidden');
        }
    }

    /**
     * Validar que precio > costo
     */
    validatePrecioCosto() {
        const precio = parseFloat(this.dom.inputPrecio.value) || 0;
        const costo = parseFloat(this.dom.inputCosto.value) || 0;

        if (precio > 0 && costo > 0 && precio <= costo) {
            this.showValidationError('El precio debe ser mayor que el costo para tener ganancia');
            return false;
        } else {
            this.hideValidationError();
            return true;
        }
    }

    /**
     * Mostrar error de validación
     */
    showValidationError(mensaje) {
        this.dom.mensajeValidacion.textContent = mensaje;
        this.dom.alertValidacion.classList.remove('hidden');
    }

    /**
     * Ocultar error de validación
     */
    hideValidationError() {
        this.dom.alertValidacion.classList.add('hidden');
    }

    /**
     * Ocultar todos los errores
     */
    hideAllErrors() {
        this.dom.errorNombre.classList.add('hidden');
        this.dom.errorCategoria.classList.add('hidden');
        this.dom.errorPrecio.classList.add('hidden');
        this.dom.errorCosto.classList.add('hidden');
        this.hideValidationError();
    }

    /**
     * Validar formulario completo
     */
    validateForm() {
        this.hideAllErrors();
        let isValid = true;

        // Validar nombre
        if (!this.dom.inputNombre.value.trim()) {
            this.dom.errorNombre.textContent = 'El nombre es requerido';
            this.dom.errorNombre.classList.remove('hidden');
            isValid = false;
        }

        // Validar categoría
        if (!this.dom.inputCategoria.value) {
            this.dom.errorCategoria.textContent = 'La categoría es requerida';
            this.dom.errorCategoria.classList.remove('hidden');
            isValid = false;
        }

        // Validar precio
        const precio = parseFloat(this.dom.inputPrecio.value);
        if (!precio || precio <= 0) {
            this.dom.errorPrecio.textContent = 'El precio debe ser mayor a 0';
            this.dom.errorPrecio.classList.remove('hidden');
            isValid = false;
        }

        // Validar costo
        const costo = parseFloat(this.dom.inputCosto.value);
        if (!costo || costo <= 0) {
            this.dom.errorCosto.textContent = 'El costo debe ser mayor a 0';
            this.dom.errorCosto.classList.remove('hidden');
            isValid = false;
        }

        // Validar precio > costo
        if (precio > 0 && costo > 0 && precio <= costo) {
            this.showValidationError('El precio debe ser mayor que el costo');
            isValid = false;
        }

        return isValid;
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
            categoria: this.dom.inputCategoria.value,
            precio: parseFloat(this.dom.inputPrecio.value),
            costo: parseFloat(this.dom.inputCosto.value),
            descripcion: this.dom.inputDescripcion.value.trim() || null,
            img: this.dom.inputImagen.value.trim() || null,
            status: this.dom.inputEstado.checked ? 'disponible' : 'fuera de servicio'
        };

        try {
            this.dom.btnGuardar.disabled = true;
            this.dom.btnGuardar.textContent = 'Guardando...';

            let response;
            if (this.modoEdicion) {
                response = await this.apiClient.put(`/productos/${this.productoActual.id}`, data);
            } else {
                response = await this.apiClient.post('/productos', data);
            }

            if (response.success) {
                // alert(this.modoEdicion ? 'Producto actualizado correctamente' : 'Producto creado correctamente');
                this.closeModal();
                await this.loadProductos();
            } else {
                throw new Error(response.message || 'Error al guardar el producto');
            }
        } catch (error) {
            console.error('Error al guardar producto:', error);
            if (error.response && error.response.errors) {
                // Mostrar errores de validación del backend
                const errors = error.response.errors;
                if (errors.precio) this.showValidationError(errors.precio);
                else if (errors.costo) this.showValidationError(errors.costo);
                else this.showValidationError('Error de validación en el formulario');
            } else {
                alert('Error al guardar el producto: ' + (error.message || 'Error desconocido'));
            }
        } finally {
            this.dom.btnGuardar.disabled = false;
            this.dom.btnGuardar.textContent = this.modoEdicion ? 'Actualizar Producto' : 'Crear Producto';
        }
    }

    /**
     * Duplicar producto
     */
    async duplicarProducto(productoId) {
        if (!confirm('¿Deseas crear una copia de este producto?')) {
            return;
        }

        try {
            const response = await this.apiClient.post(`/productos/${productoId}/duplicar`);
            if (response.success) {
                // alert('Producto duplicado correctamente');
                await this.loadProductos();
            }
        } catch (error) {
            console.error('Error al duplicar producto:', error);
            alert('Error al duplicar el producto');
        }
    }

    /**
     * Eliminar producto
     */
    async eliminarProducto(productoId, nombreProducto) {
        if (!confirm(`¿Estás seguro de eliminar "${nombreProducto}"?\n\nEsta acción no se puede deshacer.`)) {
            return;
        }

        try {
            const response = await this.apiClient.delete(`/productos/${productoId}`);
            if (response.success) {
                // alert('Producto eliminado correctamente');
                await this.loadProductos();
            }
        } catch (error) {
            console.error('Error al eliminar producto:', error);
            alert('Error al eliminar el producto');
        }
    }

    /**
     * Mostrar/ocultar modal
     */
    showModal() {
        this.dom.modalProducto.classList.remove('hidden');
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
            this.dom.modalProducto.classList.add('hidden');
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
window.ProductosAdminModule = ProductosAdminModule;
