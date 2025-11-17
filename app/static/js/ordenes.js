/**
 * Módulo de Órdenes
 * Maneja la lógica de creación, listado y pago de órdenes
 */
class OrdenesModule {
  constructor(apiClient, productosModule) {
    this.api = apiClient;
    this.productosModule = productosModule;
    this.currentOrder = {};
    this.orders = [];
    this.ordenSeleccionadaIdx = null;
    this.totalPagar = 0;
  }

  /**
   * Agrega un producto a la orden actual
   */
  addToOrder(productId) {
    const producto = this.productosModule.getProductById(productId);
    if (!producto || producto.status !== "disponible") return;

    if (!this.currentOrder[productId]) {
      this.currentOrder[productId] = { ...producto, cantidad: 1 };
    } else {
      this.currentOrder[productId].cantidad += 1;
    }
    this.renderCurrentOrder();
  }

  /**
   * Elimina un producto de la orden actual
   */
  removeFromOrder(productId) {
    delete this.currentOrder[productId];
    this.renderCurrentOrder();
  }

  /**
   * Renderiza la orden actual
   */
  renderCurrentOrder() {
    const orderDiv = document.getElementById("currentOrderList");
    const saveBtn = document.getElementById("saveOrderBtn");
    const productos = Object.values(this.currentOrder);

    if (productos.length === 0) {
      if (orderDiv) {
        orderDiv.innerHTML =
          '<p class="text-gray-400">No hay productos en la orden.</p>';
      }
      if (saveBtn) saveBtn.disabled = true;
      return;
    }

    let total = 0;
    const rows = productos
      .map((p) => {
        const subtotal = p.precio * p.cantidad;
        total += subtotal;
        return `<tr>
          <td class="px-2 py-1 text-gray-100">${p.nombre}</td>
          <td class="px-2 py-1 text-gray-100">${p.cantidad}</td>
          <td class="px-2 py-1 text-gray-100">$${p.precio.toFixed(2)}</td>
          <td class="px-2 py-1 text-gray-100">$${subtotal.toFixed(2)}</td>
          <td><button class="text-red-400 hover:text-red-600 text-xs" onclick="window.ordenesModule.removeFromOrder(${
            p.id
          })">Eliminar</button></td>
        </tr>`;
      })
      .join("");

    if (orderDiv) {
      orderDiv.innerHTML = `
        <table class="min-w-full divide-y divide-gray-700 mb-2">
          <thead><tr>
            <th class="px-2 py-1 text-xs text-gray-400">Producto</th>
            <th class="px-2 py-1 text-xs text-gray-400">Cantidad</th>
            <th class="px-2 py-1 text-xs text-gray-400">Precio</th>
            <th class="px-2 py-1 text-xs text-gray-400">Subtotal</th>
            <th></th>
          </tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <div class="text-right text-gray-200 font-semibold">Total: $${total.toFixed(
          2
        )}</div>
      `;
    }

    if (saveBtn) saveBtn.disabled = false;
  }

  /**
   * Guarda la orden en el backend
   */
  async saveOrder() {
    const productos = Object.values(this.currentOrder).map((p) => ({
      producto_id: p.id,
      cantidad: p.cantidad,
      precio_unitario: p.precio,
    }));
    if (productos.length === 0) return;

    try {
      const data = await this.api.createOrden(productos);
      if (data.success) {
        this.currentOrder = {};
        this.renderCurrentOrder();
        await this.loadOrders();
        alert("Orden guardada correctamente");
      } else {
        alert(data.message || "Error al guardar la orden");
      }
    } catch (error) {
      alert(error.message || "Error al guardar la orden");
    }
  }

  /**
   * Carga las órdenes guardadas
   */
  async loadOrders() {
    const ordersDiv = document.getElementById("ordersList");
    if (!ordersDiv) return;

    try {
      const data = await this.api.getOrdenes();
      if (!data.success || !data.ordenes || data.ordenes.length === 0) {
        ordersDiv.innerHTML =
          '<p class="text-gray-400">No hay órdenes guardadas.</p>';
        return;
      }

      this.orders = data.ordenes;
      ordersDiv.innerHTML = this.orders
        .map((orden, idx) => this.renderOrdenCard(orden, idx))
        .join("");
    } catch (error) {
      console.error("Error loading orders:", error);
      ordersDiv.innerHTML =
        '<p class="text-red-400">Error al cargar órdenes.</p>';
    }
  }

  renderOrdenCard(orden, idx) {
    let total = 0;
    const productosHtml = orden.productos
      .map((p) => {
        // Buscar el producto por id para obtener el nombre
        const productoInfo = this.productosModule.getProductById
          ? this.productosModule.getProductById(p.producto_id)
          : null;
        const nombre = productoInfo ? productoInfo.nombre : "Producto";
        const precio = p.precio_unitario ?? p.precio ?? 0;
        const subtotal = precio * p.cantidad;
        total += subtotal;
        return `<li class="flex justify-between text-gray-100 text-sm">
          <span>${nombre} x${p.cantidad}</span>
          <span>$${subtotal.toFixed(2)}</span>
        </li>`;
      })
      .join("");

    return `<div class="mb-4 p-3 border border-gray-700 rounded-lg">
      <div class="flex justify-between items-center mb-2">
        <span class="font-semibold text-gray-200">Orden #${idx + 1}</span>
        <button 
          class="bg-green-700 hover:bg-green-600 text-white px-3 py-1 rounded text-xs font-semibold transition duration-200" 
          onclick="window.ordenesModule.abrirModalPago(${idx})" 
          ${orden.pagada ? "disabled" : ""}
        >${orden.pagada ? "Pagada" : "Pagar"}</button>
      </div>
      <ul>${productosHtml}</ul>
      <div class="text-right text-gray-300 font-semibold mt-2">Total: $${total.toFixed(
        2
      )}</div>
    </div>`;
  }

  /**
   * Abre el modal de pago
   */
  abrirModalPago(idx) {
    const orden = this.orders[idx];
    this.ordenSeleccionadaIdx = idx;
    this.totalPagar = orden.productos.reduce(
      (acc, p) => acc + p.precio * p.cantidad,
      0
    );

    const modalTotal = document.getElementById("modalTotal");
    const modalTotalOriginal = document.getElementById("modalTotalOriginal");
    const modalConCuanto = document.getElementById("modalConCuanto");
    const modalCambio = document.getElementById("modalCambio");
    const modalPago = document.getElementById("modalPago");

    // Configurar totales
    if (modalTotal) modalTotal.textContent = this.totalPagar.toFixed(2);
    if (modalTotalOriginal)
      modalTotalOriginal.textContent = this.totalPagar.toFixed(2);
    if (modalConCuanto) modalConCuanto.value = "";
    if (modalCambio) modalCambio.textContent = "0.00";

    // Configurar sección de puntos si hay cliente seleccionado
    const seccionPuntos = document.getElementById("seccionPuntos");
    const inputPuntosAUsar = document.getElementById("inputPuntosAUsar");
    const puntosDisponibles = document.getElementById("puntosDisponibles");
    const descuentoPuntos = document.getElementById("descuentoPuntos");

    if (window.clientesModule && window.clientesModule.clienteSeleccionado) {
      const cliente = window.clientesModule.clienteSeleccionado;
      const puntosMax = Math.min(
        cliente.puntos || 0,
        Math.floor(this.totalPagar)
      );

      if (seccionPuntos) seccionPuntos.classList.remove("hidden");
      if (puntosDisponibles)
        puntosDisponibles.textContent = cliente.puntos || 0;
      if (inputPuntosAUsar) {
        inputPuntosAUsar.value = 0;
        inputPuntosAUsar.max = puntosMax;
      }
      if (descuentoPuntos) descuentoPuntos.textContent = "0.00";

      // Event listener para actualizar descuento en tiempo real
      if (inputPuntosAUsar) {
        inputPuntosAUsar.oninput = () => this.actualizarDescuentoPuntos();
      }
    } else {
      if (seccionPuntos) seccionPuntos.classList.add("hidden");
    }

    if (modalPago) modalPago.classList.remove("hidden");
  }

  /**
   * Actualiza el descuento de puntos en tiempo real
   */
  actualizarDescuentoPuntos() {
    const inputPuntosAUsar = document.getElementById("inputPuntosAUsar");
    const descuentoPuntos = document.getElementById("descuentoPuntos");
    const modalTotal = document.getElementById("modalTotal");
    const modalTotalOriginal = document.getElementById("modalTotalOriginal");

    const puntosAUsar = parseInt(inputPuntosAUsar?.value || 0);
    const descuento = puntosAUsar * 1.0; // 1 punto = $1
    const totalConDescuento = Math.max(0, this.totalPagar - descuento);

    if (descuentoPuntos) descuentoPuntos.textContent = descuento.toFixed(2);
    if (modalTotal) modalTotal.textContent = totalConDescuento.toFixed(2);
    if (modalTotalOriginal)
      modalTotalOriginal.textContent = this.totalPagar.toFixed(2);

    // Actualizar cambio también
    this.calcularCambio(totalConDescuento);
  }

  /**
   * Cierra el modal de pago
   */
  cerrarModalPago() {
    const modalPago = document.getElementById("modalPago");
    if (modalPago) modalPago.classList.add("hidden");
    this.ordenSeleccionadaIdx = null;
  }

  /**
   * Confirma el pago de una orden
   */
  async confirmarPago() {
    const modalConCuanto = document.getElementById("modalConCuanto");
    const inputPuntosAUsar = document.getElementById("inputPuntosAUsar");
    const pago = parseFloat(modalConCuanto?.value || 0);
    const puntosAUsar = parseInt(inputPuntosAUsar?.value || 0);

    // Calcular total con descuento
    const descuento = puntosAUsar * 1.0;
    const totalConDescuento = Math.max(0, this.totalPagar - descuento);

    if (pago < totalConDescuento) {
      alert(
        `El pago es insuficiente. Debe pagar al menos $${totalConDescuento.toFixed(
          2
        )}`
      );
      return;
    }

    // Obtener el ID del cliente seleccionado si existe
    const cliente_id = window.clientesModule
      ? window.clientesModule.obtenerClienteIdSeleccionado()
      : null;

    try {
      const data = await this.api.pagarOrden(
        this.ordenSeleccionadaIdx,
        pago,
        cliente_id,
        puntosAUsar
      );
      if (data.success) {
        this.cerrarModalPago();
        await this.loadOrders();

        // Actualizar el display de caja después del pago
        if (window.updateCajaDisplay) {
          await window.updateCajaDisplay();
        }

        // Limpiar cliente seleccionado después del pago
        if (window.clientesModule) {
          window.clientesModule.limpiarClienteSeleccionado();
        }

        // Mostrar mensaje con información de puntos
        let mensaje = `Pago realizado correctamente. Cambio: $${data.cambio.toFixed(
          2
        )}`;

        if (cliente_id) {
          if (data.puntos_usados > 0) {
            mensaje += `\n\n✓ Puntos usados: ${
              data.puntos_usados
            } (-$${data.descuento_aplicado.toFixed(2)})`;
          }
          if (data.puntos_ganados > 0) {
            mensaje += `\n✓ Puntos ganados: ${data.puntos_ganados}`;
          }
        }

        alert(mensaje);
      } else {
        alert(data.message || "Error al procesar el pago");
      }
    } catch (error) {
      alert(error.message || "Error al procesar el pago");
    }
  }

  /**
   * Calcula el cambio en tiempo real
   */
  calcularCambio(totalConDescuento = null) {
    const modalConCuanto = document.getElementById("modalConCuanto");
    const modalCambio = document.getElementById("modalCambio");
    const pago = parseFloat(modalConCuanto?.value || 0);

    // Si no se proporciona total con descuento, usar el total original
    const total =
      totalConDescuento !== null ? totalConDescuento : this.totalPagar;
    const cambio = pago - total;

    if (modalCambio) {
      modalCambio.textContent = cambio >= 0 ? cambio.toFixed(2) : "0.00";
    }
  }
}
