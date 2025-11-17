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
  actualizarUIClienteSeleccionado() {
    const container = document.getElementById("cliente-seleccionado-container");
    if (!container) return;

    if (this.clienteSeleccionado) {
      container.innerHTML = `
        <div class="flex items-center justify-between bg-blue-100 text-blue-800 rounded px-3 py-2 mb-2">
          <div>
            <strong>Cliente:</strong> ${this.clienteSeleccionado.nombre}
            ${
              this.clienteSeleccionado.correo
                ? `<br><small>${this.clienteSeleccionado.correo}</small>`
                : ""
            }
            <br><small class="text-gray-600">Puntos: ${
              this.clienteSeleccionado.puntos || 0
            }</small>
          </div>
          <button id="btnLimpiarCliente" class="ml-2 text-red-500 hover:text-red-700">
            &times;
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
        <button id="btnAgregarCliente" class="w-full bg-blue-500 hover:bg-blue-600 text-white py-2 px-4 rounded flex items-center justify-center gap-2">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 4v16m8-8H4"></path></svg>
          Agregar Cliente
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
    if (modal) modal.classList.remove("hidden");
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
          '<p class="text-gray-500">Escribe al menos 2 caracteres para buscar...</p>';
        return;
      }

      timeoutId = setTimeout(async () => {
        try {
          resultadosContainer.innerHTML =
            '<p class="text-gray-500">Buscando...</p>';
          const respuesta = await this.buscarClientes(termino);
          const clientes = respuesta.clientes || [];
          console.log("Clientes obtenidos para mostrar:", clientes);
          this.mostrarResultadosBusqueda(clientes);
        } catch (error) {
          resultadosContainer.innerHTML =
            '<p class="text-red-500">Error al buscar clientes</p>';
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
        '<p class="text-gray-500">No se encontraron clientes</p>';
      return;
    }

    const html = clientes
      .map(
        (cliente) => `
          <div class="border rounded p-2 mb-2 cursor-pointer hover:bg-blue-50" data-cliente-id="${
            cliente.id
          }" data-cliente-nombre="${cliente.nombre}" data-cliente-correo="${
          cliente.correo || ""
        }" data-cliente-puntos="${cliente.puntos || 0}">
            <div>
              <strong>${cliente.nombre}</strong>
              ${
                cliente.correo
                  ? `<br><small class="text-gray-600">${cliente.correo}</small>`
                  : ""
              }
              <span class="ml-2 text-blue-600">${cliente.puntos || 0} pts</span>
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
      btnSubmit.disabled = true;
      btnSubmit.innerHTML =
        '<span class="animate-spin mr-2">⏳</span> Creando...';

      const respuesta = await this.crearCliente(datos);
      const cliente = respuesta.cliente;

      this.seleccionarCliente(cliente);
      this.ocultarModalCliente();
      form.reset();

      alert("Cliente creado exitosamente");
    } catch (error) {
      alert(
        "Error al crear cliente: " + (error.message || "Error desconocido")
      );
    } finally {
      const btnSubmit = form.querySelector('button[type="submit"]');
      btnSubmit.disabled = false;
      btnSubmit.innerHTML = '<i class="fas fa-save"></i> Crear Cliente';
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
