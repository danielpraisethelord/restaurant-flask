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
    mostrarNotificacion("Error al cargar los descuentos", "error");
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
                <td colspan="7" class="px-6 py-8 text-center text-gray-400">
                    <svg class="w-16 h-16 mx-auto mb-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"/>
                    </svg>
                    <p class="text-lg">No hay descuentos registrados</p>
                </td>
            </tr>
        `;
    return;
  }

  tbody.innerHTML = descuentos
    .map(
      (descuento) => `
        <tr class="hover:bg-gray-700 transition-colors">
            <td class="px-6 py-4">
                <div class="text-white font-medium">${descuento.nombre}</div>
                ${
                  descuento.descripcion
                    ? `<div class="text-sm text-gray-400">${descuento.descripcion}</div>`
                    : ""
                }
            </td>
            <td class="px-6 py-4">
                <span class="px-3 py-1 rounded-full text-xs font-medium ${
                  descuento.tipo === "porcentaje"
                    ? "bg-purple-900 text-purple-200"
                    : "bg-green-900 text-green-200"
                }">
                    ${
                      descuento.tipo === "porcentaje"
                        ? "Porcentaje"
                        : "Monto Fijo"
                    }
                </span>
            </td>
            <td class="px-6 py-4 text-white font-semibold">
                ${
                  descuento.tipo === "porcentaje"
                    ? `${descuento.valor}%`
                    : `$${descuento.valor.toFixed(2)}`
                }
            </td>
            <td class="px-6 py-4">
                <span class="px-3 py-1 rounded-full text-xs font-medium ${
                  descuento.aplicable_a === "global"
                    ? "bg-blue-900 text-blue-200"
                    : descuento.aplicable_a === "categoria"
                    ? "bg-yellow-900 text-yellow-200"
                    : "bg-pink-900 text-pink-200"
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
            <td class="px-6 py-4 text-sm text-gray-300">
                <div>${formatearFecha(descuento.fecha_inicio)}</div>
                <div class="text-gray-500">hasta</div>
                <div>${formatearFecha(descuento.fecha_fin)}</div>
            </td>
            <td class="px-6 py-4">
                <label class="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" ${descuento.activo ? "checked" : ""} 
                           onchange="toggleActivoDescuento(${descuento.id})"
                           class="sr-only peer">
                    <div class="w-11 h-6 bg-gray-600 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-blue-500 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-green-600"></div>
                </label>
            </td>
            <td class="px-6 py-4">
                <div class="flex items-center justify-center space-x-2">
                    <button onclick="abrirModalDescuento(${descuento.id})" 
                            class="p-2 text-blue-400 hover:bg-blue-900 hover:bg-opacity-30 rounded transition-colors"
                            title="Editar">
                        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/>
                        </svg>
                    </button>
                    <button onclick="eliminarDescuento(${descuento.id})" 
                            class="p-2 text-red-400 hover:bg-red-900 hover:bg-opacity-30 rounded transition-colors"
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
  const titulo = document.getElementById("modal_titulo");
  const form = document.getElementById("form_descuento");

  form.reset();
  descuentoEditando = null;

  if (descuentoId) {
    // Modo edición
    const descuento = descuentos.find((d) => d.id === descuentoId);
    if (!descuento) return;

    descuentoEditando = descuento;
    titulo.textContent = "Editar Descuento";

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
    titulo.textContent = "Nuevo Descuento";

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
  modal.classList.remove("hidden");
  modal.classList.add("flex");
};

/**
 * Cierra el modal de descuento
 */
window.cerrarModalDescuento = () => {
  const modal = document.getElementById("modal_descuento");
  modal.classList.add("hidden");
  modal.classList.remove("flex");
  descuentoEditando = null;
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
    mostrarNotificacion("El porcentaje debe estar entre 0 y 100", "error");
    return;
  }

  if (new Date(datos.fecha_fin) <= new Date(datos.fecha_inicio)) {
    mostrarNotificacion(
      "La fecha de fin debe ser posterior a la fecha de inicio",
      "error"
    );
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
      mostrarNotificacion(
        descuentoEditando
          ? "Descuento actualizado correctamente"
          : "Descuento creado correctamente",
        "success"
      );
      cerrarModalDescuento();
      await cargarDescuentos();
    }
  } catch (error) {
    console.error("Error al guardar descuento:", error);
    mostrarNotificacion(
      error.message || "Error al guardar el descuento",
      "error"
    );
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
      mostrarNotificacion("Descuento eliminado correctamente", "success");
      await cargarDescuentos();
    }
  } catch (error) {
    console.error("Error al eliminar descuento:", error);
    mostrarNotificacion(
      error.message || "Error al eliminar el descuento",
      "error"
    );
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
      mostrarNotificacion(
        `Descuento ${
          !descuento.activo ? "activado" : "desactivado"
        } correctamente`,
        "success"
      );
      await cargarDescuentos();
    }
  } catch (error) {
    console.error("Error al cambiar estado del descuento:", error);
    mostrarNotificacion("Error al cambiar el estado del descuento", "error");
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

/**
 * Muestra una notificación
 */
function mostrarNotificacion(mensaje, tipo = "info") {
  // Crear elemento de notificación
  const notificacion = document.createElement("div");
  notificacion.className = `fixed top-4 right-4 px-6 py-4 rounded-lg shadow-lg z-50 transition-opacity ${
    tipo === "success"
      ? "bg-green-600"
      : tipo === "error"
      ? "bg-red-600"
      : "bg-blue-600"
  } text-white`;
  notificacion.textContent = mensaje;

  document.body.appendChild(notificacion);

  // Remover después de 3 segundos
  setTimeout(() => {
    notificacion.style.opacity = "0";
    setTimeout(() => notificacion.remove(), 300);
  }, 3000);
}
