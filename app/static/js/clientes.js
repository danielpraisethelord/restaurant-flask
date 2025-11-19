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
      alert("Error al cargar clientes");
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
            <tr class="hover:bg-gray-700 cursor-pointer transition" onclick="window.clientesModule.selectCliente(${
              cliente.id
            })">
                <td class="px-4 py-3">
                    <div>
                        <p class="font-semibold text-white">${this.escapeHtml(
                          cliente.nombre
                        )}</p>
                        <p class="text-xs text-gray-400">${this.escapeHtml(
                          cliente.telefono || "Sin teléfono"
                        )}</p>
                    </div>
                </td>
                <td class="px-4 py-3 text-gray-300 text-sm">${this.escapeHtml(
                  cliente.correo
                )}</td>
                <td class="px-4 py-3 text-center">
                    <span class="inline-flex items-center px-2 py-1 rounded-full text-xs font-semibold bg-yellow-900 text-yellow-200">
                        ${cliente.puntos} pts
                    </span>
                </td>
                <td class="px-4 py-3 text-center">
                    <button onclick="event.stopPropagation(); window.clientesModule.selectCliente(${
                      cliente.id
                    })" 
                            class="bg-blue-600 hover:bg-blue-500 text-white px-3 py-1 rounded text-xs transition">
                        Ver Detalles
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
    document.getElementById("clienteCorreo").textContent = cliente.correo;
    document.getElementById("clienteTelefono").textContent =
      cliente.telefono || "Sin teléfono";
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
                <div class="bg-gray-800 rounded-lg p-4 hover:bg-gray-750 transition">
                    <div class="flex justify-between items-start mb-2">
                        <div>
                            <p class="font-semibold text-white">Orden #${
                              orden.id
                            }</p>
                            <p class="text-xs text-gray-400">${fecha}</p>
                        </div>
                        <div class="text-right">
                            <p class="font-bold text-green-400">$${orden.total.toFixed(
                              2
                            )}</p>
                            ${
                              totalDescuentos > 0
                                ? `<p class="text-xs text-red-400">-$${totalDescuentos.toFixed(
                                    2
                                  )} desc.</p>`
                                : ""
                            }
                        </div>
                    </div>
                    <div class="text-sm text-gray-300 mb-2">
                        <p>${orden.productos.length} producto(s)</p>
                        ${
                          orden.puntos_utilizados > 0
                            ? `<p class="text-purple-400">Puntos usados: ${orden.puntos_utilizados}</p>`
                            : ""
                        }
                    </div>
                    <button onclick="window.clientesModule.verTicket(${
                      orden.id
                    })" 
                            class="w-full bg-blue-600 hover:bg-blue-500 text-white px-3 py-2 rounded text-sm transition">
                        Ver Ticket
                    </button>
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
              borderColor: "rgb(59, 130, 246)",
              backgroundColor: "rgba(59, 130, 246, 0.1)",
              tension: 0.4,
              fill: true,
              pointRadius: 4,
              pointHoverRadius: 6,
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
              backgroundColor: "rgba(0, 0, 0, 0.8)",
              padding: 12,
              titleFont: {
                size: 14,
              },
              bodyFont: {
                size: 13,
              },
              callbacks: {
                label: (context) => `Total: $${context.parsed.y.toFixed(2)}`,
              },
            },
          },
          scales: {
            x: {
              grid: {
                color: "rgba(255, 255, 255, 0.1)",
              },
              ticks: {
                color: "rgba(255, 255, 255, 0.7)",
                maxRotation: 45,
                minRotation: 0,
              },
            },
            y: {
              beginAtZero: true,
              grid: {
                color: "rgba(255, 255, 255, 0.1)",
              },
              ticks: {
                color: "rgba(255, 255, 255, 0.7)",
                callback: (value) => `$${value.toFixed(0)}`,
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
      document.getElementById("ticketCorreo").textContent = cliente.correo;
      document.getElementById("ticketTelefono").textContent =
        cliente.telefono || "N/A";
    }

    // Productos
    const tbody = document.getElementById("ticketProductos");
    let subtotal = 0;
    tbody.innerHTML = orden.productos
      .map((prod) => {
        const subtotalProd = prod.cantidad * prod.precio_unitario;
        subtotal += subtotalProd;
        return `
                <tr class="border-b border-gray-200">
                    <td class="py-2 text-gray-800">
                        ${this.escapeHtml(
                          prod.producto_nombre ||
                            `Producto #${prod.producto_id}`
                        )}
                        ${
                          prod.producto_categoria
                            ? `<br><span class="text-xs text-gray-500">${this.escapeHtml(
                                prod.producto_categoria
                              )}</span>`
                            : ""
                        }
                    </td>
                    <td class="py-2 text-center text-gray-800">${
                      prod.cantidad || 0
                    }</td>
                    <td class="py-2 text-right text-gray-800">$${(
                      prod.precio_unitario || 0
                    ).toFixed(2)}</td>
                    <td class="py-2 text-right font-semibold text-gray-800">$${(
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
                <div class="flex justify-between text-red-600">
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
      ).textContent = `+${puntosGanados} puntos`;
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
    modal.classList.add("flex");
  }

  /**
   * Cierra modal de ticket
   */
  cerrarModalTicket() {
    const modal = document.getElementById("modalTicket");
    modal.classList.add("hidden");
    modal.classList.remove("flex");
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
    doc.text("P.Unit", 150, y);
    doc.text("Subtotal", pageWidth - 20, y, { align: "right" });
    y += 5;
    doc.line(20, y, pageWidth - 20, y);
    y += 7;

    doc.setFont("helvetica", "normal");
    const productosRows = document.querySelectorAll("#ticketProductos tr");
    productosRows.forEach((row) => {
      const cells = row.querySelectorAll("td");
      if (cells.length >= 4) {
        const nombre = cells[0].textContent.trim().split("\n")[0];
        const cantidad = cells[1].textContent.trim();
        const precioUnit = cells[2].textContent.trim();
        const subtotal = cells[3].textContent.trim();

        doc.text(nombre.substring(0, 40), 20, y);
        doc.text(cantidad, 120, y);
        doc.text(precioUnit, 150, y);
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
