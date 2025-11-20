/**
 * Módulo para gestión de clientes en el sistema POS (solo Tailwind)
 */
class ClientesModule {
  constructor(apiClient) {
    this.apiClient = apiClient;
    this.clienteSeleccionado = null;
  }

  /**
   * Buscar clientes por término
   */
  async buscarClientes(termino) {
    try {
      const clientes = await this.apiClient.get(
        `/clientes?buscar=${encodeURIComponent(termino)}`
      );
      console.log("Clientes encontrados:", clientes);
      return clientes;
    } catch (error) {
      console.error("Error buscando clientes:", error);
      throw error;
    }
  }

  /**
   * Crear nuevo cliente
   */
  async crearCliente(datos) {
    try {
      const cliente = await this.apiClient.post("/clientes", datos);
      console.log("Cliente creado:", cliente);
      return cliente;
    } catch (error) {
      console.error("Error creando cliente:", error);
      throw error;
    }
  }

  /**
   * Obtener cliente por ID
   */
  async obtenerCliente(id) {
    try {
      const cliente = await this.apiClient.get(`/api/clientes/${id}`);
      return cliente;
    } catch (error) {
      console.error("Error obteniendo cliente:", error);
      throw error;
    }
  }

  /**
   * Seleccionar cliente para la orden actual
   */
  seleccionarCliente(cliente) {
    this.clienteSeleccionado = cliente;
    this.actualizarUIClienteSeleccionado();
  }

  /**
   * Limpiar cliente seleccionado
   */
  limpiarClienteSeleccionado() {
    this.clienteSeleccionado = null;
    this.actualizarUIClienteSeleccionado();
  }

  /**
   * Obtener ID del cliente seleccionado
   */
  obtenerClienteIdSeleccionado() {
    return this.clienteSeleccionado ? this.clienteSeleccionado.id : null;
  }

  /**
   * Actualizar UI con cliente seleccionado
   */
  /**
   * Actualizar UI con cliente seleccionado
   */
  actualizarUIClienteSeleccionado() {
    const container = document.getElementById("cliente-seleccionado-container");
    if (!container) return;

    if (this.clienteSeleccionado) {
      container.innerHTML = `
        <div class="flex items-center justify-between bg-indigo-500/10 border border-indigo-500/20 rounded-xl p-3 animate-fade-in">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7"></path></svg>
            </div>
            <div>
                <p class="text-white font-medium text-sm">${this.clienteSeleccionado.nombre}</p>
                ${
                  this.clienteSeleccionado.correo
                    ? `<p class="text-xs text-slate-400">${this.clienteSeleccionado.correo}</p>`
                    : ""
                }
                <p class="text-xs text-indigo-300 font-medium mt-0.5">Puntos: ${this.clienteSeleccionado.puntos || 0}</p>
            </div>
          </div>
          <button id="btnLimpiarCliente" class="p-2 text-slate-400 hover:text-red-400 transition-colors rounded-lg hover:bg-red-500/10">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>
      `;
      // Agregar event listener al botón de limpiar
      const btnLimpiar = document.getElementById("btnLimpiarCliente");
      if (btnLimpiar) {
        btnLimpiar.addEventListener("click", () =>
          this.limpiarClienteSeleccionado()
        );
      }
    } else {
      container.innerHTML = `
        <button id="btnAgregarCliente" class="w-full py-3 px-4 rounded-xl border-2 border-dashed border-slate-700 text-slate-400 hover:border-indigo-500 hover:text-indigo-400 hover:bg-indigo-500/5 transition-all duration-300 flex items-center justify-center gap-2 group">
          <div class="p-1 rounded-full bg-slate-800 group-hover:bg-indigo-500/20 transition-colors">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"></path></svg>
          </div>
          <span class="font-medium">Asignar Cliente</span>
        </button>
      `;
      // Agregar event listener al botón de agregar
      const btnAgregar = document.getElementById("btnAgregarCliente");
      if (btnAgregar) {
        btnAgregar.addEventListener("click", () => this.mostrarModalCliente());
      }
    }
  }

  /**
   * Mostrar modal de búsqueda/creación de cliente (Tailwind)
   */
  mostrarModalCliente() {
    const modal = document.getElementById("modalCliente");
    if (modal) {
        modal.classList.remove("hidden");
        // Focus input
        setTimeout(() => {
            const input = document.getElementById("busquedaCliente");
            if(input) input.focus();
        }, 100);
    }
  }

  /**
   * Ocultar modal de cliente (Tailwind)
   */
  ocultarModalCliente() {
    const modal = document.getElementById("modalCliente");
    if (modal) modal.classList.add("hidden");
  }

  /**
   * Seleccionar cliente y cerrar modal
   */
  seleccionarYCerrarModal(id, nombre, correo, puntos) {
    this.seleccionarCliente({ id, nombre, correo, puntos });
    this.ocultarModalCliente();
  }

  /**
   * Inicializar búsqueda de clientes
   */
  inicializarBusqueda() {
    const inputBusqueda = document.getElementById("busquedaCliente");
    const resultadosContainer = document.getElementById(
      "resultadosBusquedaClientes"
    );

    if (!inputBusqueda) return;

    let timeoutId;
    inputBusqueda.addEventListener("input", (e) => {
      clearTimeout(timeoutId);
      const termino = e.target.value.trim();

      if (termino.length < 2) {
        resultadosContainer.innerHTML =
          '<div class="flex flex-col items-center justify-center h-full text-slate-500 py-4"><svg class="w-8 h-8 mb-2 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg><p class="text-sm">Escribe al menos 2 caracteres...</p></div>';
        return;
      }

      timeoutId = setTimeout(async () => {
        try {
          resultadosContainer.innerHTML =
            '<div class="flex justify-center py-4"><div class="animate-spin rounded-full h-6 w-6 border-2 border-blue-500 border-t-transparent"></div></div>';
          const respuesta = await this.buscarClientes(termino);
          const clientes = respuesta.clientes || [];
          console.log("Clientes obtenidos para mostrar:", clientes);
          this.mostrarResultadosBusqueda(clientes);
        } catch (error) {
          resultadosContainer.innerHTML =
            '<p class="text-red-400 text-center py-2 text-sm">Error al buscar clientes</p>';
        }
      }, 300);
    });
  }

  /**
   * Mostrar resultados de búsqueda
   */
  mostrarResultadosBusqueda(clientes) {
    const resultadosContainer = document.getElementById(
      "resultadosBusquedaClientes"
    );

    if (!clientes || clientes.length === 0) {
      resultadosContainer.innerHTML =
        '<div class="text-center py-4 text-slate-500"><p class="text-sm">No se encontraron clientes</p></div>';
      return;
    }

    const html = clientes
      .map(
        (cliente) => `
          <div class="group flex items-center justify-between p-3 rounded-xl hover:bg-slate-800/50 border border-transparent hover:border-slate-700 transition-all cursor-pointer mb-2" data-cliente-id="${
            cliente.id
          }" data-cliente-nombre="${cliente.nombre}" data-cliente-correo="${
          cliente.correo || ""
        }" data-cliente-puntos="${cliente.puntos || 0}">
            <div class="flex items-center gap-3">
                <div class="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 group-hover:bg-blue-500/20 group-hover:text-blue-400 transition-colors">
                    <span class="font-bold text-xs">${cliente.nombre.charAt(0).toUpperCase()}</span>
                </div>
                <div>
                    <p class="text-white font-medium text-sm">${cliente.nombre}</p>
                    ${
                        cliente.correo
                        ? `<p class="text-xs text-slate-400">${cliente.correo}</p>`
                        : ""
                    }
                </div>
            </div>
            <div class="text-right">
                <span class="text-xs font-medium text-blue-400 bg-blue-500/10 px-2 py-1 rounded-lg">${cliente.puntos || 0} pts</span>
            </div>
          </div>
        `
      )
      .join("");

    resultadosContainer.innerHTML = html;

    // Agregar event listeners a cada resultado
    resultadosContainer.querySelectorAll("[data-cliente-id]").forEach((div) => {
      div.addEventListener("click", () => {
        const id = parseInt(div.dataset.clienteId);
        const nombre = div.dataset.clienteNombre;
        const correo = div.dataset.clienteCorreo;
        const puntos = parseInt(div.dataset.clientePuntos);
        this.seleccionarYCerrarModal(id, nombre, correo, puntos);
      });
    });
  }

  /**
   * Manejar envío de formulario de nuevo cliente
   */
  async manejarFormularioNuevoCliente(event) {
    event.preventDefault();

    const form = event.target;
    const datos = {
      nombre: form.nombre.value.trim(),
      correo: form.correo.value.trim() || null,
      telefono: form.telefono.value.trim() || null,
    };

    try {
      const btnSubmit = form.querySelector('button[type="submit"]');
      const originalContent = btnSubmit.innerHTML;
      btnSubmit.disabled = true;
      btnSubmit.innerHTML =
        '<div class="flex items-center gap-2"><div class="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div><span>Creando...</span></div>';

      const respuesta = await this.crearCliente(datos);
      const cliente = respuesta.cliente;

      this.seleccionarCliente(cliente);
      this.ocultarModalCliente();
      form.reset();

      // TODO: Use flash message instead of alert
      // alert("Cliente creado exitosamente");
    } catch (error) {
      alert(
        "Error al crear cliente: " + (error.message || "Error desconocido")
      );
    } finally {
      const btnSubmit = form.querySelector('button[type="submit"]');
      if(btnSubmit) {
          btnSubmit.disabled = false;
          btnSubmit.innerHTML = '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"></path></svg> Crear Cliente';
      }
    }
  }

  /**
   * Inicializar módulo
   */
  inicializar() {
    this.actualizarUIClienteSeleccionado();
    this.inicializarBusqueda();

    // Inicializar formulario de nuevo cliente
    const formNuevoCliente = document.getElementById("formNuevoCliente");
    if (formNuevoCliente) {
      formNuevoCliente.addEventListener("submit", (e) =>
        this.manejarFormularioNuevoCliente(e)
      );
    }

    // Agregar event listener al botón de cerrar modal
    const btnCerrarModal = document.getElementById("btnCerrarModalCliente");
    if (btnCerrarModal) {
      btnCerrarModal.addEventListener("click", () =>
        this.ocultarModalCliente()
      );
    }
  }
}

// Haz disponible la clase globalmente
window.ClientesModule = ClientesModule;
