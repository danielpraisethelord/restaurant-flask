/**
 * Módulo de Gestión de Impuestos
 * Maneja CRUD de impuestos y cálculo en órdenes
 */
class ImpuestosModule {
  constructor(apiClient) {
    this.api = apiClient;
    this.impuestos = [];
    this.productos = [];
    this.impuestoEditando = null;
  }

  /**
   * Carga todos los impuestos desde el backend
   */
  async cargarImpuestos() {
    try {
      const response = await this.api.get("/impuestos");
      if (response.success) {
        this.impuestos = response.impuestos;
        this.renderTabla();
      } else {
        console.error("Error cargando impuestos:", response.message);
        this.renderTabla([]);
      }
    } catch (error) {
      console.error("Error cargando impuestos:", error);
      this.renderTabla([]);
    }
  }

  /**
   * Carga productos para el selector
   */
  async cargarProductos() {
    try {
      const response = await this.api.get("/productos");
      if (response.success) {
        this.productos = response.productos;
        this.actualizarSelectorProductos();
      }
    } catch (error) {
      console.error("Error cargando productos:", error);
    }
  }

  /**
   * Actualiza el selector de productos en el modal
   */
  actualizarSelectorProductos() {
    const select = document.getElementById("inputProducto");
    if (!select) return;

    select.innerHTML = '<option value="">Seleccione producto...</option>';
    this.productos.forEach((p) => {
      const option = document.createElement("option");
      option.value = p.id;
      option.textContent = `${p.nombre} - ${p.categoria}`;
      select.appendChild(option);
    });
  }

  /**
   * Renderiza la tabla de impuestos
   */
  renderTabla() {
    const tbody = document.getElementById("impuestosTableBody");
    if (!tbody) return;

    if (this.impuestos.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="px-6 py-4 text-center text-gray-400">
            No hay impuestos configurados. Haz clic en "Nuevo Impuesto" para crear uno.
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = this.impuestos
      .map((impuesto) => {
        const referencia = this.obtenerReferencia(impuesto);
        const estadoBadge = impuesto.activo
          ? '<span class="px-2 py-1 text-xs font-semibold rounded-full bg-green-900 text-green-300">Activo</span>'
          : '<span class="px-2 py-1 text-xs font-semibold rounded-full bg-gray-700 text-gray-400">Inactivo</span>';

        return `
          <tr class="hover:bg-gray-750 transition-colors">
            <td class="px-6 py-4 whitespace-nowrap text-gray-100 font-medium">
              ${impuesto.nombre}
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-gray-300">
              ${impuesto.porcentaje}%
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-gray-300">
              ${this.formatearAplicacion(impuesto.aplicacion)}
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-gray-300">
              ${referencia}
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              ${estadoBadge}
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm">
              <div class="flex gap-2">
                ${
                  impuesto.activo
                    ? `<button 
                      onclick="impuestosModule.desactivar(${impuesto.id})"
                      class="text-yellow-400 hover:text-yellow-300 font-medium"
                      title="Desactivar"
                    >
                      ⏸️
                    </button>`
                    : `<button 
                      onclick="impuestosModule.activar(${impuesto.id})"
                      class="text-green-400 hover:text-green-300 font-medium"
                      title="Activar"
                    >
                      ▶️
                    </button>`
                }
                <button 
                  onclick="impuestosModule.editar(${impuesto.id})"
                  class="text-blue-400 hover:text-blue-300 font-medium"
                  title="Editar"
                >
                  ✏️
                </button>
                <button 
                  onclick="impuestosModule.eliminar(${impuesto.id})"
                  class="text-red-400 hover:text-red-300 font-medium"
                  title="Eliminar"
                >
                  🗑️
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  /**
   * Obtiene la referencia del impuesto (categoría o producto)
   */
  obtenerReferencia(impuesto) {
    if (impuesto.aplicacion === "global") {
      return '<span class="text-gray-500">-</span>';
    } else if (impuesto.aplicacion === "categoria") {
      return impuesto.categoria || "-";
    } else if (impuesto.aplicacion === "producto") {
      const producto = this.productos.find((p) => p.id === impuesto.producto_id);
      return producto ? producto.nombre : `Producto #${impuesto.producto_id}`;
    }
    return "-";
  }

  /**
   * Formatea el tipo de aplicación para mostrar
   */
  formatearAplicacion(aplicacion) {
    const tipos = {
      global: "🌍 Global",
      categoria: "📁 Categoría",
      producto: "🍔 Producto",
    };
    return tipos[aplicacion] || aplicacion;
  }

  /**
   * Abre el modal para crear/editar impuesto
   */
  abrirModal(impuesto = null) {
    this.impuestoEditando = impuesto;
    const modal = document.getElementById("modalImpuesto");
    const title = document.getElementById("modalTitle");
    const form = document.getElementById("formImpuesto");

    if (impuesto) {
      // Modo edición
      title.textContent = "Editar Impuesto";
      document.getElementById("inputNombre").value = impuesto.nombre;
      document.getElementById("inputPorcentaje").value = impuesto.porcentaje;
      document.getElementById("inputAplicacion").value = impuesto.aplicacion;
      document.getElementById("inputActivo").checked = impuesto.activo;

      // Mostrar campos condicionales
      this.cambiarAplicacion();

      if (impuesto.aplicacion === "categoria") {
        document.getElementById("inputCategoria").value = impuesto.categoria || "";
      } else if (impuesto.aplicacion === "producto") {
        document.getElementById("inputProducto").value = impuesto.producto_id || "";
      }
    } else {
      // Modo creación
      title.textContent = "Nuevo Impuesto";
      form.reset();
      document.getElementById("inputActivo").checked = true;
      this.cambiarAplicacion();
    }

    modal.classList.remove("hidden");
  }

  /**
   * Cierra el modal
   */
  cerrarModal() {
    const modal = document.getElementById("modalImpuesto");
    modal.classList.add("hidden");
    this.impuestoEditando = null;
  }

  /**
   * Maneja el cambio de tipo de aplicación
   */
  cambiarAplicacion() {
    const aplicacion = document.getElementById("inputAplicacion").value;
    const divCategoria = document.getElementById("divCategoria");
    const divProducto = document.getElementById("divProducto");
    const inputCategoria = document.getElementById("inputCategoria");
    const inputProducto = document.getElementById("inputProducto");

    // Ocultar todos
    divCategoria.classList.add("hidden");
    divProducto.classList.add("hidden");
    inputCategoria.removeAttribute("required");
    inputProducto.removeAttribute("required");

    // Mostrar según aplicación
    if (aplicacion === "categoria") {
      divCategoria.classList.remove("hidden");
      inputCategoria.setAttribute("required", "required");
    } else if (aplicacion === "producto") {
      divProducto.classList.remove("hidden");
      inputProducto.setAttribute("required", "required");
    }
  }

  /**
   * Guarda el impuesto (crear o actualizar)
   */
  async guardarImpuesto(event) {
    event.preventDefault();

    const data = {
      nombre: document.getElementById("inputNombre").value.trim(),
      porcentaje: parseFloat(document.getElementById("inputPorcentaje").value),
      aplicacion: document.getElementById("inputAplicacion").value,
      activo: document.getElementById("inputActivo").checked,
    };

    // Agregar campos condicionales
    if (data.aplicacion === "categoria") {
      data.categoria = document.getElementById("inputCategoria").value;
      if (!data.categoria) {
        alert("Por favor seleccione una categoría");
        return;
      }
    } else if (data.aplicacion === "producto") {
      data.producto_id = parseInt(document.getElementById("inputProducto").value);
      if (!data.producto_id) {
        alert("Por favor seleccione un producto");
        return;
      }
    }

    try {
      let response;
      if (this.impuestoEditando) {
        // Actualizar
        response = await this.api.put(`/impuestos/${this.impuestoEditando.id}`, data);
      } else {
        // Crear
        response = await this.api.post("/impuestos", data);
      }

      if (response.success) {
        alert(response.message || "Impuesto guardado correctamente");
        this.cerrarModal();
        await this.cargarImpuestos();
      } else {
        alert(response.message || "Error al guardar impuesto");
      }
    } catch (error) {
      console.error("Error guardando impuesto:", error);
      alert("Error al guardar impuesto: " + error.message);
    }
  }

  /**
   * Edita un impuesto
   */
  editar(id) {
    const impuesto = this.impuestos.find((i) => i.id === id);
    if (impuesto) {
      this.abrirModal(impuesto);
    }
  }

  /**
   * Elimina un impuesto
   */
  async eliminar(id) {
    const impuesto = this.impuestos.find((i) => i.id === id);
    if (!impuesto) return;

    if (!confirm(`¿Está seguro de eliminar el impuesto "${impuesto.nombre}"?`)) {
      return;
    }

    try {
      const response = await this.api.delete(`/impuestos/${id}`);
      if (response.success) {
        alert("Impuesto eliminado correctamente");
        await this.cargarImpuestos();
      } else {
        alert(response.message || "Error al eliminar impuesto");
      }
    } catch (error) {
      console.error("Error eliminando impuesto:", error);
      alert("Error al eliminar impuesto: " + error.message);
    }
  }

  /**
   * Activa un impuesto
   */
  async activar(id) {
    try {
      const response = await this.api.put(`/impuestos/${id}/activar`, {});
      if (response.success) {
        alert("Impuesto activado correctamente");
        await this.cargarImpuestos();
      } else {
        alert(response.message || "Error al activar impuesto");
      }
    } catch (error) {
      console.error("Error activando impuesto:", error);
      alert("Error al activar impuesto: " + error.message);
    }
  }

  /**
   * Desactiva un impuesto
   */
  async desactivar(id) {
    try {
      const response = await this.api.put(`/impuestos/${id}/desactivar`, {});
      if (response.success) {
        alert("Impuesto desactivado correctamente");
        await this.cargarImpuestos();
      } else {
        alert(response.message || "Error al desactivar impuesto");
      }
    } catch (error) {
      console.error("Error desactivando impuesto:", error);
      alert("Error al desactivar impuesto: " + error.message);
    }
  }
}
