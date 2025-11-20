/**
 * Módulo de Gestión de Clientes - Admin
 * Maneja la consulta integral de clientes, historial y estadísticas
 */
class ClientesModule {
  constructor(apiClient) {
    this.apiClient = apiClient;
    this.clientes = [];
    this.clienteSeleccionado = null;
    this.historialCompleto = [];
    this.estadisticas = null;
    this.chartCompras = null;
  }

  /**
   * Inicializa el módulo
   */
  init() {
    this.setupEventListeners();
    this.loadClientes();
  }

  /**
   * Configura listeners de eventos
   */
  setupEventListeners() {
    const searchInput = document.getElementById("searchCliente");
    if (searchInput) {
      searchInput.addEventListener("input", (e) => {
        this.searchClientes(e.target.value);
      });
    }
  }

  /**
   * Carga todos los clientes
   */
  async loadClientes() {
    const loading = document.getElementById("clientesLoading");
    const tbody = document.getElementById("clientesTableBody");
    const empty = document.getElementById("clientesEmpty");

    loading.classList.remove("hidden");
    tbody.innerHTML = "";
    empty.classList.add("hidden");

    try {
      const response = await this.apiClient.get("/clientes");

      if (response.success && response.clientes) {
        this.clientes = response.clientes;
        this.renderClientes(this.clientes);
      } else {
        empty.classList.remove("hidden");
      }
    } catch (error) {
      console.error("Error al cargar clientes:", error);
      // alert("Error al cargar clientes");
      empty.classList.remove("hidden");
    } finally {
      loading.classList.add("hidden");
    }
  }

  /**
   * Renderiza lista de clientes
   */
  renderClientes(clientes) {
    const tbody = document.getElementById("clientesTableBody");
    const empty = document.getElementById("clientesEmpty");

    if (clientes.length === 0) {
      tbody.innerHTML = "";
      empty.classList.remove("hidden");
      return;
    }

    empty.classList.add("hidden");
    tbody.innerHTML = clientes
      .map(
        (cliente) => `
              <tr class="hover:bg-slate-800/50 cursor-pointer transition-colors group border-b border-slate-700/50" onclick="window.clientesModule.selectCliente(${
                cliente.id
              })">
                  <td class="px-4 py-4">
                      <div class="flex items-center gap-3">
                          <div class="h-10 w-10 rounded-full bg-indigo-500/20 flex items-center justify-center text-indigo-400 font-bold text-lg">
                              ${cliente.nombre.charAt(0).toUpperCase()}
                          </div>
                          <div>
                              <p class="font-semibold text-white group-hover:text-indigo-400 transition-colors">${this.escapeHtml(
                                cliente.nombre
                              )}</p>
                              <p class="text-xs text-slate-400">${this.escapeHtml(
                                cliente.correo || "Sin correo"
                              )}</p>
                          </div>
                      </div>
                  </td>
                  <td class="px-4 py-4 text-center">
                      <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-500/10 text-yellow-400 border border-yellow-500/20">
                          ${cliente.puntos} pts
                      </span>
                  </td>
                  <td class="px-4 py-4 text-right">
                      <button onclick="event.stopPropagation(); window.clientesModule.selectCliente(${
                        cliente.id
                      })" 
                              class="text-slate-400 hover:text-white p-2 rounded-lg hover:bg-slate-700/50 transition-all">
                          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7"></path></svg>
                      </button>
                  </td>
              </tr>
          `
      )
      .join("");
  }

  /**
   * Busca clientes por nombre, correo o teléfono
   */
  searchClientes(query) {
    if (!query.trim()) {
      this.renderClientes(this.clientes);
      return;
    }

    const lowerQuery = query.toLowerCase();
    const filtered = this.clientes.filter(
      (cliente) =>
        cliente.nombre.toLowerCase().includes(lowerQuery) ||
        cliente.correo.toLowerCase().includes(lowerQuery) ||
        (cliente.telefono && cliente.telefono.includes(lowerQuery))
    );

    this.renderClientes(filtered);
  }

  /**
   * Selecciona un cliente y carga su información
   */
  async selectCliente(clienteId) {
    const cliente = this.clientes.find((c) => c.id === clienteId);
    if (!cliente) return;

    this.clienteSeleccionado = cliente;

    // Mostrar panel de detalles
    document.getElementById("panelEmpty").classList.add("hidden");
    document.getElementById("panelDetalles").classList.remove("hidden");

    // Actualizar información básica
    document.getElementById("clienteNombre").textContent = cliente.nombre;

    const correoEl = document.getElementById("clienteCorreo");
    correoEl.innerHTML = `<svg class="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path></svg> ${this.escapeHtml(
      cliente.correo
    )}`;

    const telEl = document.getElementById("clienteTelefono");
    telEl.innerHTML = `<svg class="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z"></path></svg> ${this.escapeHtml(
      cliente.telefono || "Sin teléfono"
    )}`;

    document.getElementById("clientePuntos").textContent = cliente.puntos;

    // Cargar estadísticas y historial
    await Promise.all([
      this.loadEstadisticas(clienteId),
      this.loadHistorial(clienteId),
    ]);
  }

  /**
   * Carga estadísticas del cliente
   */
  async loadEstadisticas(clienteId) {
    try {
      const response = await this.apiClient.get(
        `/clientes/${clienteId}/estadisticas`
      );

      if (response.success && response.estadisticas) {
        this.estadisticas = response.estadisticas;
        this.renderEstadisticas(response.estadisticas);
      }
    } catch (error) {
      console.error("Error al cargar estadísticas:", error);
    }
  }

  /**
   * Renderiza estadísticas en cards
   */
  renderEstadisticas(stats) {
    document.getElementById(
      "statTotalGastado"
    ).textContent = `$${stats.total_gastado.toFixed(2)}`;
    document.getElementById("statTotalOrdenes").textContent =
      stats.total_ordenes;
    document.getElementById("statPuntosGanados").textContent =
      stats.total_puntos_ganados;
    document.getElementById("statPuntosCanjeados").textContent =
      stats.total_puntos_canjeados;
  }

  /**
   * Carga historial de órdenes
   */
  async loadHistorial(clienteId, fechaInicio = null, fechaFin = null) {
    try {
      let url = `/clientes/${clienteId}/historial`;
      const params = new URLSearchParams();

      if (fechaInicio) params.append("fecha_inicio", fechaInicio);
      if (fechaFin) params.append("fecha_fin", fechaFin);

      if (params.toString()) {
        url += "?" + params.toString();
      }

      const response = await this.apiClient.get(url);

      if (response.success && response.ordenes) {
        this.historialCompleto = response.ordenes;
        this.renderHistorial(response.ordenes);
        this.updateChartCompras(response.ordenes);
      }
    } catch (error) {
      console.error("Error al cargar historial:", error);
    }
  }

  /**
   * Renderiza historial de órdenes
   */
  renderHistorial(ordenes) {
    const container = document.getElementById("historialOrdenes");
    const empty = document.getElementById("historialEmpty");

    if (ordenes.length === 0) {
      container.innerHTML = "";
      empty.classList.remove("hidden");
      return;
    }

    empty.classList.add("hidden");
    container.innerHTML = ordenes
      .map((orden) => {
        const fecha = new Date(orden.fecha).toLocaleString("es-MX");
        const descuentos = orden.descuentos_aplicados || [];
        const totalDescuentos = descuentos.reduce(
          (sum, d) => sum + (d.monto_descontado || 0),
          0
        );

        return `
                  <div class="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50 hover:border-indigo-500/30 transition-all group">
                      <div class="flex justify-between items-start mb-3">
                          <div>
                              <div class="flex items-center gap-2">
                                  <span class="bg-indigo-500/10 text-indigo-400 text-xs font-bold px-2 py-1 rounded-lg border border-indigo-500/20">#${
                                    orden.id
                                  }</span>
                                  <p class="text-xs text-slate-400">${fecha}</p>
                              </div>
                          </div>
                          <div class="text-right">
                              <p class="font-bold text-emerald-400 text-lg">$${orden.total.toFixed(
                                2
                              )}</p>
                              ${
                                totalDescuentos > 0
                                  ? `<p class="text-xs text-red-400 flex items-center justify-end gap-1"><svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"></path></svg> -$${totalDescuentos.toFixed(
                                      2
                                    )}</p>`
                                  : ""
                              }
                          </div>
                      </div>
                      <div class="flex justify-between items-end">
                          <div class="text-sm text-slate-300 space-y-1">
                              <p class="flex items-center gap-2">
                                  <svg class="w-4 h-4 text-slate-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z"></path></svg>
                                  ${orden.productos.length} producto(s)
                              </p>
                              ${
                                orden.puntos_utilizados > 0
                                  ? `<p class="text-purple-400 text-xs flex items-center gap-1"><svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"></path></svg> ${orden.puntos_utilizados} pts usados</p>`
                                  : ""
                              }
                          </div>
                          <button onclick="window.clientesModule.verTicket(${
                            orden.id
                          })" 
                                  class="bg-slate-700 hover:bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm transition-all shadow-lg hover:shadow-indigo-500/20 flex items-center gap-2">
                              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path></svg>
                              Ver Ticket
                          </button>
                      </div>
                  </div>
              `;
      })
      .join("");
  }

  /**
   * Actualiza gráfica de compras
   */
  updateChartCompras(ordenes) {
    // Agrupar por mes
    const mesesMap = {};
    ordenes.forEach((orden) => {
      const fecha = new Date(orden.fecha);
      const mesKey = `${fecha.getFullYear()}-${String(
        fecha.getMonth() + 1
      ).padStart(2, "0")}`;

      if (!mesesMap[mesKey]) {
        mesesMap[mesKey] = { total: 0, count: 0 };
      }
      mesesMap[mesKey].total += orden.total;
      mesesMap[mesKey].count += 1;
    });

    // Ordenar por fecha
    const mesesOrdenados = Object.keys(mesesMap).sort();
    const labels = mesesOrdenados.map((key) => {
      const [year, month] = key.split("-");
      return new Date(year, month - 1).toLocaleDateString("es-MX", {
        month: "short",
        year: "numeric",
      });
    });
    const data = mesesOrdenados.map((key) => mesesMap[key].total);

    // Destruir gráfica anterior si existe
    if (this.chartCompras) {
      this.chartCompras.destroy();
    }

    // Crear nueva gráfica
    const ctx = document.getElementById("chartCompras");
    if (ctx) {
      this.chartCompras = new Chart(ctx, {
        type: "line",
        data: {
          labels: labels,
          datasets: [
            {
              label: "Gasto Total",
              data: data,
              borderColor: "#6366f1", // indigo-500
              backgroundColor: "rgba(99, 102, 241, 0.1)",
              borderWidth: 3,
              tension: 0.4,
              fill: true,
              pointRadius: 4,
              pointHoverRadius: 6,
              pointBackgroundColor: "#6366f1",
              pointBorderColor: "#fff",
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: {
            intersect: false,
            mode: "index",
          },
          plugins: {
            legend: {
              display: false,
            },
            tooltip: {
              backgroundColor: "rgba(15, 23, 42, 0.9)", // slate-900
              padding: 12,
              titleColor: "#fff",
              bodyColor: "#cbd5e1", // slate-300
              borderColor: "rgba(255, 255, 255, 0.1)",
              borderWidth: 1,
              titleFont: {
                size: 14,
                family: "'Inter', sans-serif",
              },
              bodyFont: {
                size: 13,
                family: "'Inter', sans-serif",
              },
              callbacks: {
                label: (context) => `Total: $${context.parsed.y.toFixed(2)}`,
              },
            },
          },
          scales: {
            x: {
              grid: {
                color: "rgba(255, 255, 255, 0.05)",
              },
              ticks: {
                color: "#94a3b8", // slate-400
                maxRotation: 0,
                minRotation: 0,
                font: {
                  family: "'Inter', sans-serif",
                },
              },
            },
            y: {
              beginAtZero: true,
              grid: {
                color: "rgba(255, 255, 255, 0.05)",
              },
              ticks: {
                color: "#94a3b8", // slate-400
                callback: (value) => `$${value.toFixed(0)}`,
                font: {
                  family: "'Inter', sans-serif",
                },
              },
            },
          },
        },
      });
    }
  }

  /**
   * Filtra historial por fechas
   */
  filtrarHistorial() {
    const fechaInicio = document.getElementById("filtroFechaInicio").value;
    const fechaFin = document.getElementById("filtroFechaFin").value;

    if (this.clienteSeleccionado) {
      this.loadHistorial(this.clienteSeleccionado.id, fechaInicio, fechaFin);
    }
  }

  /**
   * Limpia filtros de historial
   */
  limpiarFiltros() {
    document.getElementById("filtroFechaInicio").value = "";
    document.getElementById("filtroFechaFin").value = "";

    if (this.clienteSeleccionado) {
      this.loadHistorial(this.clienteSeleccionado.id);
    }
  }

  /**
   * Muestra ticket de una orden
   */
  async verTicket(ordenId) {
    try {
      const response = await this.apiClient.get(`/ordenes/${ordenId}/detalle`);

      if (response.success && response.orden) {
        this.mostrarModalTicket(response.orden);
      } else {
        alert("Error al cargar detalle de la orden");
      }
    } catch (error) {
      console.error("Error al cargar ticket:", error);
      alert("Error al cargar ticket");
    }
  }

  /**
   * Muestra modal con ticket
   */
  mostrarModalTicket(orden) {
    // Información básica
    document.getElementById("ticketOrdenId").textContent = orden.id;
    document.getElementById("ticketFecha").textContent = new Date(
      orden.fecha
    ).toLocaleString("es-MX");
    document.getElementById("ticketEmpleado").textContent =
      orden.empleado || "N/A";

    // Información del cliente
    const cliente = orden.cliente;
    if (cliente) {
      document.getElementById("ticketCliente").textContent = cliente.nombre;
    }

    // Productos
    const tbody = document.getElementById("ticketProductos");
    let subtotal = 0;
    tbody.innerHTML = orden.productos
      .map((prod) => {
        const subtotalProd = prod.cantidad * prod.precio_unitario;
        subtotal += subtotalProd;
        return `
                  <tr class="border-b border-slate-100 last:border-0">
                      <td class="py-3 text-slate-700">
                          <div class="font-medium text-slate-900">${this.escapeHtml(
                            prod.producto_nombre ||
                              `Producto #${prod.producto_id}`
                          )}</div>
                          ${
                            prod.producto_categoria
                              ? `<div class="text-xs text-slate-500">${this.escapeHtml(
                                  prod.producto_categoria
                                )}</div>`
                              : ""
                          }
                      </td>
                      <td class="py-3 text-center text-slate-600">${
                        prod.cantidad || 0
                      }</td>
                      <td class="py-3 text-right font-medium text-slate-900">$${(
                        subtotalProd || 0
                      ).toFixed(2)}</td>
                  </tr>
              `;
      })
      .join("");

    // Subtotal
    document.getElementById(
      "ticketSubtotal"
    ).textContent = `$${subtotal.toFixed(2)}`;

    // Descuentos
    const descuentos = orden.descuentos_aplicados || [];
    if (descuentos.length > 0) {
      const descuentosDiv = document.getElementById("ticketDescuentos");
      descuentosDiv.innerHTML = descuentos
        .map(
          (desc) => `
                  <div class="flex justify-between text-red-500 text-sm">
                      <span>${desc.nombre || "Descuento"}:</span>
                      <span>-$${(
                        desc.monto_descontado ||
                        desc.monto_total_aplicado ||
                        0
                      ).toFixed(2)}</span>
                  </div>
              `
        )
        .join("");
      document
        .getElementById("ticketDescuentosWrapper")
        .classList.remove("hidden");
    } else {
      document
        .getElementById("ticketDescuentosWrapper")
        .classList.add("hidden");
    }

    // Puntos usados
    if (orden.puntos_utilizados && orden.puntos_utilizados > 0) {
      document.getElementById("ticketPuntosUsados").textContent = `-$${(
        orden.puntos_utilizados || 0
      ).toFixed(2)}`;
      document
        .getElementById("ticketPuntosUsadosWrapper")
        .classList.remove("hidden");
    } else {
      document
        .getElementById("ticketPuntosUsadosWrapper")
        .classList.add("hidden");
    }

    // Total
    document.getElementById("ticketTotal").textContent = `$${(
      orden.total || 0
    ).toFixed(2)}`;

    // Puntos ganados (5% del total)
    const puntosGanados = Math.floor(orden.total * 0.05);
    if (puntosGanados > 0) {
      document.getElementById(
        "ticketPuntosGanados"
      ).textContent = `${puntosGanados} pts`;
      document
        .getElementById("ticketPuntosGanadosWrapper")
        .classList.remove("hidden");
    } else {
      document
        .getElementById("ticketPuntosGanadosWrapper")
        .classList.add("hidden");
    }

    // Mostrar modal
    const modal = document.getElementById("modalTicket");
    modal.classList.remove("hidden");
    // modal.classList.add("flex");
  }

  /**
   * Cierra modal de ticket
   */
  cerrarModalTicket() {
    const modal = document.getElementById("modalTicket");
    modal.classList.add("hidden");
    // modal.classList.remove("flex");
  }

  /**
   * Imprime ticket
   */
  imprimirTicket() {
    window.print();
  }

  /**
   * Descarga ticket como PDF
   */
  async descargarPDF() {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    // Configuración
    const pageWidth = doc.internal.pageSize.width;
    let y = 20;

    // Header
    doc.setFontSize(18);
    doc.setFont("helvetica", "bold");
    doc.text("Restaurant La Salle", pageWidth / 2, y, { align: "center" });
    y += 7;
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text("Calle Universidad 123, Ciudad", pageWidth / 2, y, {
      align: "center",
    });
    y += 5;
    doc.text("Tel: (555) 123-4567", pageWidth / 2, y, { align: "center" });
    y += 10;

    // Línea separadora
    doc.line(20, y, pageWidth - 20, y);
    y += 10;

    // Información de orden
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    const ordenId = document.getElementById("ticketOrdenId").textContent;
    const fecha = document.getElementById("ticketFecha").textContent;
    doc.text(`Orden #${ordenId}`, 20, y);
    doc.text(`Fecha: ${fecha}`, pageWidth - 20, y, { align: "right" });
    y += 7;

    // Cliente
    const cliente = document.getElementById("ticketCliente").textContent;
    doc.text(`Cliente: ${cliente}`, 20, y);
    y += 10;

    // Productos
    doc.setFont("helvetica", "bold");
    doc.text("Producto", 20, y);
    doc.text("Cant.", 120, y);
    doc.text("Total", pageWidth - 20, y, { align: "right" });
    y += 5;
    doc.line(20, y, pageWidth - 20, y);
    y += 7;

    doc.setFont("helvetica", "normal");
    const productosRows = document.querySelectorAll("#ticketProductos tr");
    productosRows.forEach((row) => {
      const cells = row.querySelectorAll("td");
      if (cells.length >= 3) {
        const nombre = cells[0].textContent.trim().split("\n")[0];
        const cantidad = cells[1].textContent.trim();
        const subtotal = cells[2].textContent.trim();

        doc.text(nombre.substring(0, 40), 20, y);
        doc.text(cantidad, 120, y);
        doc.text(subtotal, pageWidth - 20, y, { align: "right" });
        y += 7;
      }
    });

    y += 5;
    doc.line(20, y, pageWidth - 20, y);
    y += 7;

    // Totales
    doc.setFont("helvetica", "bold");
    const total = document.getElementById("ticketTotal").textContent;
    doc.text("TOTAL:", 150, y);
    doc.text(total, pageWidth - 20, y, { align: "right" });

    // Guardar PDF
    doc.save(`ticket-orden-${ordenId}.pdf`);
  }

  /**
   * Escapa HTML para prevenir XSS
   */
  escapeHtml(text) {
    const map = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return String(text).replace(/[&<>"']/g, (m) => map[m]);
  }
}

// Exportar para uso global
window.ClientesModule = ClientesModule;
