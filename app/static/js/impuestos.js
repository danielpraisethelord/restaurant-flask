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
          <td colspan="6" class="px-6 py-12 text-center text-slate-500">
            <div class="flex flex-col items-center gap-3">
                <svg class="w-12 h-12 text-slate-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z"></path></svg>
                <p>No hay impuestos configurados</p>
                <button onclick="impuestosModule.abrirModal()" class="text-indigo-400 hover:text-indigo-300 text-sm font-medium">Crear el primero</button>
            </div>
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = this.impuestos
      .map((impuesto) => {
        const referencia = this.obtenerReferencia(impuesto);
        const estadoBadge = impuesto.activo
          ? '<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-500/10 text-green-400 border border-green-500/20">Activo</span>'
          : '<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-700 text-slate-400 border border-slate-600">Inactivo</span>';

        return `
          <tr class="hover:bg-slate-800/30 transition-colors group">
            <td class="px-6 py-4 whitespace-nowrap text-white font-medium">
              ${impuesto.nombre}
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-slate-300">
              ${impuesto.porcentaje}%
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-slate-300">
              ${this.formatearAplicacion(impuesto.aplicacion)}
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-slate-300">
              ${referencia}
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              ${estadoBadge}
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm">
              <div class="flex gap-2 opacity-70 group-hover:opacity-100 transition-opacity">
                ${
                  impuesto.activo
                    ? `<button 
                      onclick="impuestosModule.desactivar(${impuesto.id})"
                      class="p-1.5 rounded-lg text-yellow-400 hover:bg-yellow-400/10 transition-colors"
                      title="Desactivar"
                    >
                      <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                    </button>`
                    : `<button 
                      onclick="impuestosModule.activar(${impuesto.id})"
                      class="p-1.5 rounded-lg text-green-400 hover:bg-green-400/10 transition-colors"
                      title="Activar"
                    >
                      <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
                    </button>`
                }
                <button 
                  onclick="impuestosModule.editar(${impuesto.id})"
                  class="p-1.5 rounded-lg text-blue-400 hover:bg-blue-400/10 transition-colors"
                  title="Editar"
                >
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"></path></svg>
                </button>
                <button 
                  onclick="impuestosModule.eliminar(${impuesto.id})"
                  class="p-1.5 rounded-lg text-red-400 hover:bg-red-400/10 transition-colors"
                  title="Eliminar"
                >
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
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
      return '<span class="text-slate-500">-</span>';
    } else if (impuesto.aplicacion === "categoria") {
      return `<span class="inline-flex items-center gap-1"><svg class="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"></path></svg> ${impuesto.categoria || "-"}</span>`;
    } else if (impuesto.aplicacion === "producto") {
      const producto = this.productos.find((p) => p.id === impuesto.producto_id);
      return `<span class="inline-flex items-center gap-1"><svg class="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"></path></svg> ${producto ? producto.nombre : `Producto #${impuesto.producto_id}`}</span>`;
    }
    return "-";
  }

  /**
   * Formatea el tipo de aplicación para mostrar
   */
  formatearAplicacion(aplicacion) {
    const tipos = {
      global: '<span class="flex items-center gap-1 text-indigo-400"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg> Global</span>',
      categoria: '<span class="flex items-center gap-1 text-purple-400"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z"></path></svg> Categoría</span>',
      producto: '<span class="flex items-center gap-1 text-pink-400"><svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"></path></svg> Producto</span>',
    };
    return tipos[aplicacion] || aplicacion;
  }

  /**
   * Abre el modal para crear/editar impuesto
   */
  abrirModal(impuesto = null) {
    this.impuestoEditando = impuesto;
    const modal = document.getElementById("modalImpuesto");
    const backdrop = document.getElementById("modalBackdrop");
    const panel = document.getElementById("modalPanel");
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
    // Animations
    setTimeout(() => {
        backdrop.classList.remove("opacity-0");
        panel.classList.remove("opacity-0", "translate-y-4", "sm:translate-y-0", "sm:scale-95");
    }, 10);
  }

  /**
   * Cierra el modal
   */
  cerrarModal() {
    const modal = document.getElementById("modalImpuesto");
    const backdrop = document.getElementById("modalBackdrop");
    const panel = document.getElementById("modalPanel");

    backdrop.classList.add("opacity-0");
    panel.classList.add("opacity-0", "translate-y-4", "sm:translate-y-0", "sm:scale-95");

    setTimeout(() => {
        modal.classList.add("hidden");
        this.impuestoEditando = null;
    }, 300);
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
        // alert(response.message || "Impuesto guardado correctamente");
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
        // alert("Impuesto eliminado correctamente");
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
        // alert("Impuesto activado correctamente");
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
        // alert("Impuesto desactivado correctamente");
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
