/**
 * Módulo de Gestión de Productos (Gerente)
 * Maneja SOLO edición de productos (no crear/eliminar/duplicar)
 */
class ProductosGerenteModule {
    constructor(apiClient) {
        this.apiClient = apiClient;
        this.productos = [];
        this.categorias = [];
        this.productoActual = null;

        // Referencias DOM
        this.dom = {
            // Filtros
            inputBusqueda: document.getElementById('inputBusqueda'),
            selectCategoria: document.getElementById('selectCategoria'),
            selectEstado: document.getElementById('selectEstado'),

            // Estados
            loadingState: document.getElementById('loadingState'),
            emptyState: document.getElementById('emptyState'),
            containerTabla: document.getElementById('containerTabla'),

            // Tabla
            tbodyProductos: document.getElementById('tbodyProductos'),

            // Modal
            modalProducto: document.getElementById('modalProducto'),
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
            errorPrecio: document.getElementById('errorPrecio')
        };
    }

    /**
     * Inicializar módulo
     */
    async init() {
        console.log('Inicializando ProductosGerenteModule...');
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

        // Modal
        this.dom.btnCerrarModal.addEventListener('click', () => this.closeModal());
        this.dom.btnCancelar.addEventListener('click', () => this.closeModal());
        this.dom.formProducto.addEventListener('submit', (e) => this.handleSubmit(e));

        // Preview de imagen
        this.dom.inputImagen.addEventListener('input', () => this.updatePreviewImagen());

        // Cerrar modal al hacer click fuera
        this.dom.modalProducto.addEventListener('click', (e) => {
            if (e.target === this.dom.modalProducto) {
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
            alert('Error al cargar los datos. Por favor recarga la página.');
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
            <tr class="hover:bg-slate-800/50 transition-colors border-b border-slate-700/50 last:border-0">
                <td class="px-6 py-4 whitespace-nowrap">
                    <div class="relative group">
                        <img 
                            src="${this.escapeHtml(p.img) || 'https://ih1.redbubble.net/image.4905811472.8675/bg,f8f8f8-flat,750x,075,f-pad,750x1000,f8f8f8.jpg'}" 
                            alt="${this.escapeHtml(p.nombre)}"
                            class="h-16 w-16 object-cover rounded-xl border border-slate-700/50 shadow-lg group-hover:scale-105 transition-transform duration-200"
                            onerror="this.src='https://ih1.redbubble.net/image.4905811472.8675/bg,f8f8f8-flat,750x,075,f-pad,750x1000,f8f8f8.jpg'"
                        >
                    </div>
                </td>
                <td class="px-6 py-4">
                    <div class="text-sm font-medium text-white">${this.escapeHtml(p.nombre)}</div>
                    ${p.descripcion ? `<div class="text-xs text-slate-400 truncate max-w-xs">${this.escapeHtml(p.descripcion)}</div>` : ''}
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="text-sm text-slate-300">${this.escapeHtml(p.categoria)}</span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="text-sm font-bold text-emerald-400">$${p.precio.toFixed(2)}</span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap">
                    ${this.renderBadgeEstado(p.status)}
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-right">
                    <button 
                        onclick="productosModule.openModalEditar(${p.id})"
                        class="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-500 text-white px-4 py-2 rounded-xl transition-all shadow-lg shadow-teal-500/20 hover:shadow-teal-500/40 font-medium"
                        title="Editar"
                    >
                        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                        Editar
                    </button>
                </td>
            </tr>
        `).join('');
    }

    /**
     * Renderizar badge de estado
     */
    renderBadgeEstado(status) {
        if (status === 'disponible') {
            return '<span class="bg-emerald-500/20 text-emerald-300 text-xs font-bold px-2.5 py-0.5 rounded-full border border-emerald-500/30">Disponible</span>';
        }
        return '<span class="bg-red-500/20 text-red-300 text-xs font-bold px-2.5 py-0.5 rounded-full border border-red-500/30">Fuera de servicio</span>';
    }

    /**
     * Abrir modal para editar producto
     */
    async openModalEditar(productoId) {
        this.dom.modalTitle.textContent = 'Editar Producto';
        this.dom.btnGuardar.textContent = 'Guardar Cambios';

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
        this.dom.inputCosto.value = producto.costo; // Solo lectura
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
            // NO incluir costo (gerentes no pueden modificarlo)
            descripcion: this.dom.inputDescripcion.value.trim() || null,
            img: this.dom.inputImagen.value.trim() || null,
            status: this.dom.inputEstado.checked ? 'disponible' : 'fuera de servicio'
        };

        try {
            this.dom.btnGuardar.disabled = true;
            this.dom.btnGuardar.textContent = 'Guardando...';

            // Solo PUT, gerentes no pueden crear
            const response = await this.apiClient.put(`/productos/${this.productoActual.id}`, data);

            if (response.success) {
                alert('Producto actualizado correctamente');
                this.closeModal();
                await this.loadProductos();
            } else {
                throw new Error(response.message || 'Error al guardar el producto');
            }
        } catch (error) {
            console.error('Error al guardar producto:', error);
            if (error.response && error.response.errors) {
                const errors = error.response.errors;
                if (errors.nombre) this.dom.errorNombre.textContent = errors.nombre;
                if (errors.categoria) this.dom.errorCategoria.textContent = errors.categoria;
                if (errors.precio) this.dom.errorPrecio.textContent = errors.precio;
            } else {
                this.showValidationError(error.message || 'Error al guardar el producto');
            }
        } finally {
            this.dom.btnGuardar.disabled = false;
            this.dom.btnGuardar.textContent = 'Guardar Cambios';
        }
    }

    /**
     * Mostrar/ocultar modal
     */
    showModal() {
        this.dom.modalProducto.classList.remove('hidden');
    }

    closeModal() {
        this.dom.modalProducto.classList.add('hidden');
        this.resetForm();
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
window.ProductosGerenteModule = ProductosGerenteModule;
