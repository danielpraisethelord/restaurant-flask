const apiClient = new APIClient();

// Estado global
let descuentos = [];
let productos = [];
let descuentoEditando = null;

// Inicialización
document.addEventListener("DOMContentLoaded", () => {
  cargarDescuentos();
  cargarProductos();
});

/**
 * Carga todos los descuentos desde la API
 */
async function cargarDescuentos() {
  try {
    const response = await apiClient.get("/descuentos");
    if (response.success) {
      descuentos = response.descuentos;
      renderizarTablaDescuentos();
    }
  } catch (error) {
    console.error("Error al cargar descuentos:", error);
    // mostrarNotificacion("Error al cargar los descuentos", "error");
  }
}

/**
 * Carga todos los productos para el selector
 */
async function cargarProductos() {
  try {
    const response = await apiClient.get("/productos");
    if (response.success) {
      productos = response.productos;
      renderizarSelectorProductos();
    }
  } catch (error) {
    console.error("Error al cargar productos:", error);
  }
}

/**
 * Renderiza la tabla de descuentos
 */
function renderizarTablaDescuentos() {
  const tbody = document.getElementById("tabla_descuentos");

  if (descuentos.length === 0) {
    tbody.innerHTML = `
            <tr>
                <td colspan="7" class="px-6 py-12 text-center text-slate-500">
                    <svg class="w-16 h-16 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"></path>
                    </svg>
                    <p class="text-lg font-medium">No hay descuentos registrados</p>
                </td>
            </tr>
        `;
    return;
  }

  tbody.innerHTML = descuentos
    .map(
      (descuento) => `
        <tr class="hover:bg-slate-800/50 transition-colors border-b border-slate-700/50 last:border-0">
            <td class="px-6 py-4">
                <div class="text-white font-medium">${descuento.nombre}</div>
                ${
                  descuento.descripcion
                    ? `<div class="text-sm text-slate-400">${descuento.descripcion}</div>`
                    : ""
                }
            </td>
            <td class="px-6 py-4">
                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  descuento.tipo === "porcentaje"
                    ? "bg-purple-500/10 text-purple-400 border border-purple-500/20"
                    : "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                }">
                    ${
                      descuento.tipo === "porcentaje"
                        ? "Porcentaje"
                        : "Monto Fijo"
                    }
                </span>
            </td>
            <td class="px-6 py-4 text-white font-bold">
                ${
                  descuento.tipo === "porcentaje"
                    ? `${descuento.valor}%`
                    : `$${descuento.valor.toFixed(2)}`
                }
            </td>
            <td class="px-6 py-4">
                <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                  descuento.aplicable_a === "global"
                    ? "bg-blue-500/10 text-blue-400 border border-blue-500/20"
                    : descuento.aplicable_a === "categoria"
                    ? "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20"
                    : "bg-pink-500/10 text-pink-400 border border-pink-500/20"
                }">
                    ${
                      descuento.aplicable_a === "global"
                        ? "Global"
                        : descuento.aplicable_a === "categoria"
                        ? `Categoría: ${descuento.categoria}`
                        : `Producto ID: ${descuento.producto_id}`
                    }
                </span>
            </td>
            <td class="px-6 py-4 text-sm text-slate-300">
                <div class="flex flex-col gap-1">
                    <span class="flex items-center gap-1 text-xs text-slate-400">
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                        ${formatearFecha(descuento.fecha_inicio)}
                    </span>
                    <span class="flex items-center gap-1 text-xs text-slate-400">
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                        ${formatearFecha(descuento.fecha_fin)}
                    </span>
                </div>
            </td>
            <td class="px-6 py-4 text-center">
                <label class="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" ${descuento.activo ? "checked" : ""} 
                           onchange="toggleActivoDescuento(${descuento.id})"
                           class="sr-only peer">
                    <div class="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-500"></div>
                </label>
            </td>
            <td class="px-6 py-4 text-right">
                <div class="flex items-center justify-end space-x-2">
                    <button onclick="abrirModalDescuento(${descuento.id})" 
                            class="p-2 text-blue-400 hover:bg-blue-500/20 rounded-lg transition-all"
                            title="Editar">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                        </svg>
                    </button>
                    <button onclick="eliminarDescuento(${descuento.id})" 
                            class="p-2 text-red-400 hover:bg-red-500/20 rounded-lg transition-all"
                            title="Eliminar">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                        </svg>
                    </button>
                </div>
            </td>
        </tr>
    `
    )
    .join("");
}

/**
 * Renderiza el selector de productos en el modal
 */
function renderizarSelectorProductos() {
  const select = document.getElementById("descuento_producto_id");
  select.innerHTML =
    '<option value="">Seleccionar producto</option>' +
    productos
      .map(
        (p) =>
          `<option value="${p.id}">${p.nombre} - $${p.precio.toFixed(
            2
          )}</option>`
      )
      .join("");
}

/**
 * Abre el modal para crear o editar descuento
 */
window.abrirModalDescuento = async (descuentoId = null) => {
  const modal = document.getElementById("modal_descuento");
  const backdrop = document.getElementById("modalBackdrop");
  const panel = document.getElementById("modalPanel");
  const titulo = document.getElementById("modal_titulo");
  const form = document.getElementById("form_descuento");

  form.reset();
  descuentoEditando = null;

  if (descuentoId) {
    // Modo edición
    const descuento = descuentos.find((d) => d.id === descuentoId);
    if (!descuento) return;

    descuentoEditando = descuento;
    titulo.innerHTML = `<svg class="w-5 h-5 text-pink-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg> Editar Descuento`;

    document.getElementById("descuento_id").value = descuento.id;
    document.getElementById("descuento_nombre").value = descuento.nombre;
    document.getElementById("descuento_descripcion").value =
      descuento.descripcion || "";
    document.getElementById("descuento_tipo").value = descuento.tipo;
    document.getElementById("descuento_valor").value = descuento.valor;

    // Aplicable a
    document.querySelector(
      `input[name="aplicable_a"][value="${descuento.aplicable_a}"]`
    ).checked = true;
    actualizarCamposAplicable();

    if (descuento.categoria) {
      document.getElementById("descuento_categoria").value =
        descuento.categoria;
    }
    if (descuento.producto_id) {
      document.getElementById("descuento_producto_id").value =
        descuento.producto_id;
    }

    // Convertir fechas UTC a local
    document.getElementById("descuento_fecha_inicio").value =
      convertirADatetimeLocal(descuento.fecha_inicio);
    document.getElementById("descuento_fecha_fin").value =
      convertirADatetimeLocal(descuento.fecha_fin);
    document.getElementById("descuento_activo").checked = descuento.activo;
  } else {
    // Modo creación
    titulo.innerHTML = `<svg class="w-5 h-5 text-pink-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path></svg> Nuevo Descuento`;

    // Establecer fechas predeterminadas
    const ahora = new Date();
    const enUnMes = new Date(ahora);
    enUnMes.setMonth(enUnMes.getMonth() + 1);

    document.getElementById("descuento_fecha_inicio").value = ahora
      .toISOString()
      .slice(0, 16);
    document.getElementById("descuento_fecha_fin").value = enUnMes
      .toISOString()
      .slice(0, 16);
    document.getElementById("descuento_activo").checked = true;

    actualizarCamposAplicable();
  }

  actualizarValorPlaceholder();
  
  // Mostrar modal con animación
  modal.classList.remove("hidden");
  // Forzar reflow
  void modal.offsetWidth;
  
  backdrop.classList.remove("opacity-0");
  panel.classList.remove("opacity-0", "translate-y-4", "sm:scale-95");
};

/**
 * Cierra el modal de descuento
 */
window.cerrarModalDescuento = () => {
  const modal = document.getElementById("modal_descuento");
  const backdrop = document.getElementById("modalBackdrop");
  const panel = document.getElementById("modalPanel");
  
  backdrop.classList.add("opacity-0");
  panel.classList.add("opacity-0", "translate-y-4", "sm:scale-95");
  
  setTimeout(() => {
    modal.classList.add("hidden");
    descuentoEditando = null;
  }, 300);
};

/**
 * Actualiza los campos de categoría/producto según aplicable_a
 */
window.actualizarCamposAplicable = () => {
  const aplicableA = document.querySelector(
    'input[name="aplicable_a"]:checked'
  ).value;
  const campoCategoria = document.getElementById("campo_categoria");
  const campoProducto = document.getElementById("campo_producto");

  campoCategoria.classList.add("hidden");
  campoProducto.classList.add("hidden");

  document.getElementById("descuento_categoria").removeAttribute("required");
  document.getElementById("descuento_producto_id").removeAttribute("required");

  if (aplicableA === "categoria") {
    campoCategoria.classList.remove("hidden");
    document
      .getElementById("descuento_categoria")
      .setAttribute("required", "required");
  } else if (aplicableA === "producto") {
    campoProducto.classList.remove("hidden");
    document
      .getElementById("descuento_producto_id")
      .setAttribute("required", "required");
  }
};

/**
 * Actualiza el placeholder del valor según el tipo
 */
window.actualizarValorPlaceholder = () => {
  const tipo = document.getElementById("descuento_tipo").value;
  const inputValor = document.getElementById("descuento_valor");

  if (tipo === "porcentaje") {
    inputValor.placeholder = "0 - 100";
    inputValor.max = "100";
  } else {
    inputValor.placeholder = "0.00";
    inputValor.removeAttribute("max");
  }
};

/**
 * Guarda el descuento (crear o actualizar)
 */
window.guardarDescuento = async () => {
  const form = document.getElementById("form_descuento");
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }

  const aplicableA = document.querySelector(
    'input[name="aplicable_a"]:checked'
  ).value;

  const datos = {
    nombre: document.getElementById("descuento_nombre").value.trim(),
    descripcion:
      document.getElementById("descuento_descripcion").value.trim() || null,
    tipo: document.getElementById("descuento_tipo").value,
    valor: parseFloat(document.getElementById("descuento_valor").value),
    aplicable_a: aplicableA,
    categoria:
      aplicableA === "categoria"
        ? document.getElementById("descuento_categoria").value
        : null,
    producto_id:
      aplicableA === "producto"
        ? parseInt(document.getElementById("descuento_producto_id").value)
        : null,
    fecha_inicio: document.getElementById("descuento_fecha_inicio").value,
    fecha_fin: document.getElementById("descuento_fecha_fin").value,
    activo: document.getElementById("descuento_activo").checked,
  };

  // Validaciones adicionales
  if (datos.tipo === "porcentaje" && (datos.valor < 0 || datos.valor > 100)) {
    // mostrarNotificacion("El porcentaje debe estar entre 0 y 100", "error");
    alert("El porcentaje debe estar entre 0 y 100");
    return;
  }

  if (new Date(datos.fecha_fin) <= new Date(datos.fecha_inicio)) {
    // mostrarNotificacion(
    //   "La fecha de fin debe ser posterior a la fecha de inicio",
    //   "error"
    // );
    alert("La fecha de fin debe ser posterior a la fecha de inicio");
    return;
  }

  try {
    let response;
    if (descuentoEditando) {
      // Actualizar
      response = await apiClient.put(
        `/descuentos/${descuentoEditando.id}`,
        datos
      );
    } else {
      // Crear
      response = await apiClient.post("/descuentos", datos);
    }

    if (response.success) {
      // mostrarNotificacion(
      //   descuentoEditando
      //     ? "Descuento actualizado correctamente"
      //     : "Descuento creado correctamente",
      //   "success"
      // );
      cerrarModalDescuento();
      await cargarDescuentos();
    }
  } catch (error) {
    console.error("Error al guardar descuento:", error);
    // mostrarNotificacion(
    //   error.message || "Error al guardar el descuento",
    //   "error"
    // );
    alert(error.message || "Error al guardar el descuento");
  }
};

/**
 * Elimina un descuento
 */
window.eliminarDescuento = async (descuentoId) => {
  const descuento = descuentos.find((d) => d.id === descuentoId);
  if (!descuento) return;

  if (
    !confirm(`¿Está seguro de eliminar el descuento "${descuento.nombre}"?`)
  ) {
    return;
  }

  try {
    const response = await apiClient.delete(`/descuentos/${descuentoId}`);
    if (response.success) {
      // mostrarNotificacion("Descuento eliminado correctamente", "success");
      await cargarDescuentos();
    }
  } catch (error) {
    console.error("Error al eliminar descuento:", error);
    // mostrarNotificacion(
    //   error.message || "Error al eliminar el descuento",
    //   "error"
    // );
    alert(error.message || "Error al eliminar el descuento");
  }
};

/**
 * Activa/desactiva un descuento
 */
window.toggleActivoDescuento = async (descuentoId) => {
  const descuento = descuentos.find((d) => d.id === descuentoId);
  if (!descuento) return;

  try {
    const response = await apiClient.put(`/descuentos/${descuentoId}`, {
      activo: !descuento.activo,
    });

    if (response.success) {
      // mostrarNotificacion(
      //   `Descuento ${
      //     !descuento.activo ? "activado" : "desactivado"
      //   } correctamente`,
      //   "success"
      // );
      await cargarDescuentos();
    }
  } catch (error) {
    console.error("Error al cambiar estado del descuento:", error);
    // mostrarNotificacion("Error al cambiar el estado del descuento", "error");
    alert("Error al cambiar el estado del descuento");
    // Revertir el cambio visual
    await cargarDescuentos();
  }
};

/**
 * Aplica filtros a la tabla
 */
window.aplicarFiltros = async () => {
  const tipo = document.getElementById("filtro_tipo").value;
  const aplicable = document.getElementById("filtro_aplicable").value;
  const activo = document.getElementById("filtro_activo").value;

  try {
    const response = await apiClient.get("/descuentos");
    if (response.success) {
      descuentos = response.descuentos.filter((d) => {
        if (tipo && d.tipo !== tipo) return false;
        if (aplicable && d.aplicable_a !== aplicable) return false;
        if (activo !== "" && d.activo !== (activo === "true")) return false;
        return true;
      });
      renderizarTablaDescuentos();
    }
  } catch (error) {
    console.error("Error al filtrar descuentos:", error);
  }
};

/**
 * Formatea una fecha para mostrar
 */
function formatearFecha(fechaStr) {
  const fecha = new Date(fechaStr);
  return fecha.toLocaleDateString("es-MX", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Convierte una fecha UTC a formato datetime-local
 */
function convertirADatetimeLocal(fechaStr) {
  const fecha = new Date(fechaStr);
  return fecha.toISOString().slice(0, 16);
}
