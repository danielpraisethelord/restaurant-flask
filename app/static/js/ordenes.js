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
          '<div class="flex flex-col items-center justify-center h-64 text-slate-500"><svg class="w-16 h-16 mb-4 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"></path></svg><p class="text-lg font-medium">La orden está vacía</p><p class="text-sm">Agrega productos del menú</p></div>';
      }
      if (saveBtn) {
          saveBtn.disabled = true;
          saveBtn.classList.add("opacity-50", "cursor-not-allowed");
      }
      return;
    }

    if (saveBtn) {
        saveBtn.disabled = false;
        saveBtn.classList.remove("opacity-50", "cursor-not-allowed");
    }

    let subtotalSinDescuento = 0;
    let totalDescuentos = 0;
    const descuentosAplicados = [];

    const rows = productos
      .map((p) => {
        const descuento = this.productosModule.obtenerDescuentoProducto(p);
        const montoDescuentoUnitario = descuento
          ? this.productosModule.calcularMontoDescuento(p.precio, descuento)
          : 0;
        const precioConDescuento = p.precio - montoDescuentoUnitario;
        const subtotal = precioConDescuento * p.cantidad;
        const descuentoTotal = montoDescuentoUnitario * p.cantidad;

        subtotalSinDescuento += p.precio * p.cantidad;
        totalDescuentos += descuentoTotal;

        if (descuento && descuentoTotal > 0) {
          descuentosAplicados.push({
            nombre: descuento.nombre,
            producto: p.nombre,
            monto: descuentoTotal,
          });
        }

        return `<div class="group flex items-center justify-between p-3 mb-2 rounded-xl bg-slate-800/50 hover:bg-slate-800 border border-slate-700/50 hover:border-slate-600 transition-all">
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2">
                <span class="font-medium text-white truncate">${p.nombre}</span>
                ${
                  descuento
                    ? `<span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center gap-1">
                        <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"></path></svg>
                        ${descuento.nombre}
                       </span>`
                    : ""
                }
            </div>
            <div class="text-sm text-slate-400 mt-0.5">
                ${p.cantidad} x $${precioConDescuento.toFixed(2)}
                ${descuento ? `<span class="line-through text-slate-600 ml-1 text-xs">$${p.precio.toFixed(2)}</span>` : ''}
            </div>
          </div>
          
          <div class="flex items-center gap-4">
            <span class="font-bold text-white">$${subtotal.toFixed(2)}</span>
            <button 
                class="p-2 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors" 
                onclick="window.ordenesModule.removeFromOrder(${p.id})"
                title="Eliminar producto"
            >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
            </button>
          </div>
        </div>`;
      })
      .join("");

    const total = subtotalSinDescuento - totalDescuentos;

    if (orderDiv) {
      orderDiv.innerHTML = `
        <div class="space-y-1 mb-4 max-h-[calc(100vh-450px)] overflow-y-auto custom-scrollbar pr-2">
            ${rows}
        </div>
        
        <div class="mt-auto space-y-3 bg-slate-800/50 p-4 rounded-xl border border-slate-700/50 backdrop-blur-sm">
            ${
              totalDescuentos > 0
                ? `
            <div class="flex justify-between text-sm text-slate-400">
                <span>Subtotal</span>
                <span>$${subtotalSinDescuento.toFixed(2)}</span>
            </div>
            <div class="flex justify-between text-sm text-amber-400">
                <span class="flex items-center gap-1">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"></path></svg>
                    Descuentos
                </span>
                <span>-$${totalDescuentos.toFixed(2)}</span>
            </div>
            <div class="h-px bg-slate-700/50 my-1"></div>
            `
                : ""
            }
            
            <div class="flex justify-between items-end">
                <span class="text-slate-300 font-medium">Total Estimado</span>
                <span class="text-2xl font-bold text-white">$${total.toFixed(2)}</span>
            </div>
            <p class="text-xs text-slate-500 text-right italic">
                * Impuestos calculados al guardar
            </p>
        </div>
      `;
    }
  }

  /**
   * Guarda la orden en el backend
   */
  async saveOrder() {
    const productos = Object.values(this.currentOrder).map((p) => {
      // Calcular precio con descuento
      const descuento = this.productosModule.obtenerDescuentoProducto(p);
      const montoDescuento = descuento
        ? this.productosModule.calcularMontoDescuento(p.precio, descuento)
        : 0;
      const precioConDescuento = p.precio - montoDescuento;

      console.log(`Producto ${p.nombre}: descuento =`, descuento);

      return {
        producto_id: p.id,
        cantidad: p.cantidad,
        precio_unitario: precioConDescuento, // Enviar precio con descuento aplicado
        precio_original: p.precio,
        descuento_id: descuento ? descuento.id : null, // Enviar ID del descuento aplicado
      };
    });

    console.log("Productos a enviar con descuentos:", productos);

    if (productos.length === 0) return;

    // Obtener cliente seleccionado si existe
    const cliente_id = window.clientesModule?.clienteSeleccionado?.id || null;
    console.log(
      "Cliente seleccionado al guardar orden:",
      window.clientesModule?.clienteSeleccionado
    );
    console.log("cliente_id a enviar:", cliente_id);

    try {
      const data = await this.api.createOrden(productos, cliente_id);
      if (data.success) {
        this.currentOrder = {};
        this.renderCurrentOrder();
        await this.loadOrders();
        // TODO: Use flash message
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
          '<div class="flex flex-col items-center justify-center h-40 text-slate-500"><svg class="w-12 h-12 mb-3 opacity-20" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"></path></svg><p class="text-sm">No hay órdenes guardadas</p></div>';
        return;
      }

      this.orders = data.ordenes;
      ordersDiv.innerHTML = this.orders
        .map((orden, idx) => this.renderOrdenCard(orden, idx))
        .join("");
    } catch (error) {
      console.error("Error loading orders:", error);
      ordersDiv.innerHTML =
        '<p class="text-red-400 text-center py-4">Error al cargar órdenes.</p>';
    }
  }

  renderOrdenCard(orden, idx) {
    let subtotal = 0;
    const productosHtml = orden.productos
      .map((p) => {
        // Buscar el producto por id para obtener el nombre
        const productoInfo = this.productosModule.getProductById
          ? this.productosModule.getProductById(p.producto_id)
          : null;
        const nombre = productoInfo ? productoInfo.nombre : "Producto";
        const precio = p.precio_unitario ?? p.precio ?? 0;
        const subtotalProducto = precio * p.cantidad;
        subtotal += subtotalProducto;
        return `<li class="flex justify-between text-slate-300 text-sm py-1">
          <span>${nombre} <span class="text-slate-500">x${p.cantidad}</span></span>
          <span class="font-medium">$${subtotalProducto.toFixed(2)}</span>
        </li>`;
      })
      .join("");

    // Obtener impuestos de la orden
    const impuestos = orden.impuestos_aplicados || [];
    const totalImpuestos = orden.total_impuestos || 0;
    const total = subtotal + totalImpuestos;

    // Renderizar desglose de impuestos si existen
    let impuestosHtml = "";
    if (impuestos.length > 0) {
      impuestosHtml = `
        <div class="border-t border-slate-700/50 pt-2 mt-2 space-y-1 bg-slate-800/30 -mx-3 px-3 pb-2 mb-[-0.75rem]">
          <div class="flex justify-between text-xs text-slate-400">
            <span>Subtotal:</span>
            <span>$${subtotal.toFixed(2)}</span>
          </div>
          ${impuestos.map(imp => `
            <div class="flex justify-between text-xs text-blue-400">
              <span>${imp.nombre} (${imp.porcentaje}%):</span>
              <span>+$${imp.monto.toFixed(2)}</span>
            </div>
          `).join('')}
        </div>
      `;
    }

    return `<div class="mb-4 p-4 glass-card hover:border-slate-600 transition-all group">
      <div class="flex justify-between items-center mb-3 pb-2 border-b border-slate-700/50">
        <div class="flex items-center gap-2">
            <div class="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                <span class="font-bold text-sm">#${idx + 1}</span>
            </div>
            <span class="text-xs text-slate-400">Orden Pendiente</span>
        </div>
        <button 
          class="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-all shadow-lg shadow-emerald-500/20 flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed" 
          onclick="window.ordenesModule.abrirModalPago(${idx})" 
          ${orden.pagada ? "disabled" : ""}
        >
            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"></path></svg>
            ${orden.pagada ? "Pagada" : "Pagar"}
        </button>
      </div>
      <ul class="space-y-1 mb-3">${productosHtml}</ul>
      
      <div class="flex justify-between items-end pt-2 border-t border-slate-700/50">
        <span class="text-xs text-slate-500">Total a pagar</span>
        <span class="text-lg font-bold text-white">$${total.toFixed(2)}</span>
      </div>
      
      ${impuestosHtml}
    </div>`;
  }

  /**
   * Abre el modal de pago
   */
  async abrirModalPago(idx) {
    const orden = this.orders[idx];
    this.ordenSeleccionadaIdx = idx;
    
    // Calcular subtotal de productos (con descuentos ya aplicados)
    const subtotal = orden.productos.reduce(
      (acc, p) => acc + (p.precio_unitario ?? p.precio ?? 0) * p.cantidad,
      0
    );
    
    // Obtener impuestos de la orden
    const totalImpuestos = orden.total_impuestos || 0;
    
    // Total a pagar = Subtotal + Impuestos
    this.totalPagar = subtotal + totalImpuestos;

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

    // Configurar sección de puntos si la orden tiene cliente_id
    const seccionPuntos = document.getElementById("seccionPuntos");
    const inputPuntosAUsar = document.getElementById("inputPuntosAUsar");
    const puntosDisponibles = document.getElementById("puntosDisponibles");
    const descuentoPuntos = document.getElementById("descuentoPuntos");

    let clienteInfo = null;

    // Si la orden tiene cliente_id, buscar la información del cliente
    if (orden.cliente_id && window.clientesModule) {
      try {
        const response = await this.api.get(`/clientes/${orden.cliente_id}`);
        if (response.success && response.cliente) {
          clienteInfo = response.cliente;
        }
      } catch (error) {
        console.error("Error al obtener información del cliente:", error);
      }
    }

    if (clienteInfo) {
      const puntosMax = Math.min(
        clienteInfo.puntos || 0,
        Math.floor(this.totalPagar)
      );

      if (seccionPuntos) seccionPuntos.classList.remove("hidden");
      if (puntosDisponibles)
        puntosDisponibles.textContent = clienteInfo.puntos || 0;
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

    // Obtener el cliente_id de la orden actual
    const orden = this.orders[this.ordenSeleccionadaIdx];
    const cliente_id = orden.cliente_id || null;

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
