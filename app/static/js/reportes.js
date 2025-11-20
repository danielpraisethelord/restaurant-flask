/**
 * Módulo de Reportes
 * Gestiona la generación, visualización y exportación de reportes
 */

// Variables globales
let chartVentasDia = null;
let chartGanancias = null;
let chartProductos = null;
let chartEmpleados = null;
let datosReporteActual = null;
let datosEmpleadosActual = null;
let tabActual = "general";

// ===== Inicialización =====

window.addEventListener("DOMContentLoaded", async () => {
  // Configurar fechas por defecto (último mes)
  configurarFechasDefecto();

  // Cargar empleados para el selector
  await cargarEmpleados();
});

/**
 * Configura fechas por defecto (último mes)
 */
function configurarFechasDefecto() {
  const hoy = new Date();
  const hace30Dias = new Date();
  hace30Dias.setDate(hoy.getDate() - 30);

  document.getElementById("fechaFin").valueAsDate = hoy;
  document.getElementById("fechaInicio").valueAsDate = hace30Dias;
}

/**
 * Carga la lista de empleados para el selector
 */
async function cargarEmpleados() {
  try {
    const response = await fetch("/api/empleados");
    const data = await response.json();

    const select = document.getElementById("empleadoSelect");

    if (data.success && data.empleados) {
      data.empleados.forEach((empleado) => {
        const option = document.createElement("option");
        option.value = empleado.id;
        option.textContent = `${empleado.nombre} (${empleado.rol})`;
        select.appendChild(option);
      });
    }
  } catch (error) {
    console.error("Error al cargar empleados:", error);
  }
}

// ===== Generación de Reportes =====

/**
 * Genera el reporte completo
 */
async function generarReporte() {
  const fechaInicio = document.getElementById("fechaInicio").value;
  const fechaFin = document.getElementById("fechaFin").value;
  const empleadoId = document.getElementById("empleadoSelect").value;

  // Validaciones
  if (!fechaInicio || !fechaFin) {
    alert("⚠️ Por favor seleccione fecha de inicio y fin");
    return;
  }

  if (new Date(fechaInicio) > new Date(fechaFin)) {
    alert("⚠️ La fecha de inicio no puede ser mayor a la fecha de fin");
    return;
  }

  // Mostrar loader
  mostrarLoader(true);

  try {
    // Construir query params
    let params = `fecha_inicio=${fechaInicio}&fecha_fin=${fechaFin}`;
    if (empleadoId) {
      params += `&empleado_id=${empleadoId}`;
    }

    // Petición al endpoint general
    const response = await fetch(`/api/reportes/general?${params}`);
    const data = await response.json();

    if (data.success) {
      datosReporteActual = data;
      renderizarReporte(data);
      document.getElementById("btnExportarPDF").disabled = false;
    } else {
      alert(`❌ Error: ${data.message}`);
    }
  } catch (error) {
    console.error("Error al generar reporte:", error);
    alert("❌ Error al generar el reporte. Intente nuevamente.");
  } finally {
    mostrarLoader(false);
  }
}

/**
 * Renderiza el reporte completo
 */
function renderizarReporte(data) {
  // Mostrar indicadores
  renderizarIndicadores(data.ganancias);

  // Renderizar gráficas
  renderizarGraficaVentas(data.ventas);
  renderizarGraficaGanancias(data.ganancias);
  renderizarGraficaProductos(data.productos_mas_vendidos);

  // Renderizar tabla de productos
  renderizarTablaProductos(data.productos_mas_vendidos);

  // Mostrar secciones
  document.getElementById("resumenIndicadores").classList.remove("hidden");
  document.getElementById("seccionGraficas").classList.remove("hidden");
  document.getElementById("seccionProductos").classList.remove("hidden");
  document.getElementById("seccionTablaProductos").classList.remove("hidden");
}

/**
 * Renderiza los indicadores principales
 */
function renderizarIndicadores(ganancias) {
  const resumen = ganancias.resumen;

  document.getElementById("totalIngresos").textContent =
    resumen.total_ingresos.toFixed(2);
  document.getElementById("totalCostos").textContent =
    resumen.total_costos.toFixed(2);
  document.getElementById("gananciaNeta").textContent =
    resumen.total_ganancias.toFixed(2);
  document.getElementById("margenGanancia").textContent =
    resumen.margen_ganancia.toFixed(1);
}

/**
 * Renderiza gráfica de ventas por día
 */
function renderizarGraficaVentas(ventas) {
  const ctx = document.getElementById("chartVentasDia");

  // Destruir gráfica anterior si existe
  if (chartVentasDia) {
    chartVentasDia.destroy();
  }

  const labels = ventas.ventas_por_dia.map((v) => v.fecha);
  const data = ventas.ventas_por_dia.map((v) => v.ingresos);

  chartVentasDia = new Chart(ctx, {
    type: "line",
    data: {
      labels: labels,
      datasets: [
        {
          label: "Ingresos Diarios",
          data: data,
          borderColor: "rgb(59, 130, 246)",
          backgroundColor: "rgba(59, 130, 246, 0.1)",
          borderWidth: 2,
          fill: true,
          tension: 0.4,
          pointBackgroundColor: "rgb(59, 130, 246)",
          pointBorderColor: "#fff",
          pointHoverBackgroundColor: "#fff",
          pointHoverBorderColor: "rgb(59, 130, 246)",
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: {
            color: "#94a3b8",
            font: {
              family: "'Inter', sans-serif",
            },
          },
        },
        tooltip: {
          backgroundColor: "rgba(15, 23, 42, 0.9)",
          titleColor: "#f8fafc",
          bodyColor: "#cbd5e1",
          borderColor: "rgba(148, 163, 184, 0.2)",
          borderWidth: 1,
          padding: 10,
          callbacks: {
            label: function (context) {
              return `Ingresos: $${context.parsed.y.toFixed(2)}`;
            },
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            color: "#94a3b8",
            font: {
              family: "'Inter', sans-serif",
            },
            callback: function (value) {
              return "$" + value.toFixed(0);
            },
          },
          grid: {
            color: "rgba(148, 163, 184, 0.1)",
          },
        },
        x: {
          ticks: {
            color: "#94a3b8",
            font: {
              family: "'Inter', sans-serif",
            },
          },
          grid: {
            color: "rgba(148, 163, 184, 0.1)",
          },
        },
      },
    },
  });
}

/**
 * Renderiza gráfica comparativa de ganancias vs costos
 */
function renderizarGraficaGanancias(ganancias) {
  const ctx = document.getElementById("chartGanancias");

  // Destruir gráfica anterior si existe
  if (chartGanancias) {
    chartGanancias.destroy();
  }

  const labels = ganancias.ganancias_por_dia.map((g) => g.fecha);
  const dataIngresos = ganancias.ganancias_por_dia.map((g) => g.ingresos);
  const dataCostos = ganancias.ganancias_por_dia.map((g) => g.costos);
  const dataGanancias = ganancias.ganancias_por_dia.map((g) => g.ganancia);

  chartGanancias = new Chart(ctx, {
    type: "bar",
    data: {
      labels: labels,
      datasets: [
        {
          label: "Ingresos",
          data: dataIngresos,
          backgroundColor: "rgba(16, 185, 129, 0.7)",
          borderColor: "rgb(16, 185, 129)",
          borderWidth: 1,
          borderRadius: 4,
        },
        {
          label: "Costos",
          data: dataCostos,
          backgroundColor: "rgba(239, 68, 68, 0.7)",
          borderColor: "rgb(239, 68, 68)",
          borderWidth: 1,
          borderRadius: 4,
        },
        {
          label: "Ganancia",
          data: dataGanancias,
          backgroundColor: "rgba(59, 130, 246, 0.7)",
          borderColor: "rgb(59, 130, 246)",
          borderWidth: 1,
          borderRadius: 4,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: {
            color: "#94a3b8",
            font: {
              family: "'Inter', sans-serif",
            },
          },
        },
        tooltip: {
          backgroundColor: "rgba(15, 23, 42, 0.9)",
          titleColor: "#f8fafc",
          bodyColor: "#cbd5e1",
          borderColor: "rgba(148, 163, 184, 0.2)",
          borderWidth: 1,
          padding: 10,
          callbacks: {
            label: function (context) {
              return `${context.dataset.label}: $${context.parsed.y.toFixed(
                2
              )}`;
            },
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          ticks: {
            color: "#94a3b8",
            font: {
              family: "'Inter', sans-serif",
            },
            callback: function (value) {
              return "$" + value.toFixed(0);
            },
          },
          grid: {
            color: "rgba(148, 163, 184, 0.1)",
          },
        },
        x: {
          ticks: {
            color: "#94a3b8",
            font: {
              family: "'Inter', sans-serif",
            },
          },
          grid: {
            color: "rgba(148, 163, 184, 0.1)",
          },
        },
      },
    },
  });
}

/**
 * Renderiza gráfica de productos más vendidos
 */
function renderizarGraficaProductos(productos) {
  const ctx = document.getElementById("chartProductos");

  // Destruir gráfica anterior si existe
  if (chartProductos) {
    chartProductos.destroy();
  }

  const labels = productos.productos.map((p) => p.nombre);
  const data = productos.productos.map((p) => p.unidades_vendidas);

  chartProductos = new Chart(ctx, {
    type: "bar",
    data: {
      labels: labels,
      datasets: [
        {
          label: "Unidades Vendidas",
          data: data,
          backgroundColor: [
            "rgba(59, 130, 246, 0.7)",
            "rgba(16, 185, 129, 0.7)",
            "rgba(245, 158, 11, 0.7)",
            "rgba(239, 68, 68, 0.7)",
            "rgba(139, 92, 246, 0.7)",
            "rgba(236, 72, 153, 0.7)",
            "rgba(14, 165, 233, 0.7)",
            "rgba(34, 197, 94, 0.7)",
            "rgba(251, 146, 60, 0.7)",
            "rgba(168, 85, 247, 0.7)",
          ],
          borderColor: [
            "rgb(59, 130, 246)",
            "rgb(16, 185, 129)",
            "rgb(245, 158, 11)",
            "rgb(239, 68, 68)",
            "rgb(139, 92, 246)",
            "rgb(236, 72, 153)",
            "rgb(14, 165, 233)",
            "rgb(34, 197, 94)",
            "rgb(251, 146, 60)",
            "rgb(168, 85, 247)",
          ],
          borderWidth: 1,
          borderRadius: 4,
        },
      ],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false,
        },
        tooltip: {
          backgroundColor: "rgba(15, 23, 42, 0.9)",
          titleColor: "#f8fafc",
          bodyColor: "#cbd5e1",
          borderColor: "rgba(148, 163, 184, 0.2)",
          borderWidth: 1,
          padding: 10,
          callbacks: {
            label: function (context) {
              return `Vendidos: ${context.parsed.x} unidades`;
            },
          },
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          ticks: {
            color: "#94a3b8",
            font: {
              family: "'Inter', sans-serif",
            },
            callback: function (value) {
              return value.toFixed(0);
            },
          },
          grid: {
            color: "rgba(148, 163, 184, 0.1)",
          },
        },
        y: {
          ticks: {
            color: "#94a3b8",
            font: {
              family: "'Inter', sans-serif",
            },
          },
          grid: {
            color: "rgba(148, 163, 184, 0.1)",
          },
        },
      },
    },
  });
}

/**
 * Renderiza tabla detallada de productos
 */
function renderizarTablaProductos(productos) {
  const tbody = document.getElementById("tablaProductosBody");
  tbody.innerHTML = "";

  productos.productos.forEach((producto) => {
    const row = document.createElement("tr");
    row.className =
      "hover:bg-slate-800/50 transition-colors border-b border-slate-700/50 last:border-0";

    row.innerHTML = `
      <td class="px-6 py-4 font-medium text-white">${producto.nombre}</td>
      <td class="px-6 py-4 text-slate-400">${producto.categoria}</td>
      <td class="px-6 py-4 text-right text-slate-300">${
        producto.unidades_vendidas
      }</td>
      <td class="px-6 py-4 text-right text-emerald-400 font-medium">$${producto.ingresos.toFixed(
        2
      )}</td>
      <td class="px-6 py-4 text-right text-red-400 font-medium">$${producto.costo.toFixed(
        2
      )}</td>
      <td class="px-6 py-4 text-right text-blue-400 font-bold">$${producto.ganancia.toFixed(
        2
      )}</td>
      <td class="px-6 py-4 text-right">
        <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
          producto.margen >= 50
            ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
            : "bg-yellow-500/10 text-yellow-400 border border-yellow-500/20"
        }">
          ${producto.margen.toFixed(1)}%
        </span>
      </td>
    `;

    tbody.appendChild(row);
  });
}

// ===== Exportación a PDF =====

/**
 * Exporta el reporte actual a PDF
 */
function exportarPDF() {
  if (!datosReporteActual) {
    alert("⚠️ No hay datos para exportar");
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  // Configuración
  const pageWidth = doc.internal.pageSize.getWidth();
  let yPos = 20;

  // Título
  doc.setFontSize(18);
  doc.setFont(undefined, "bold");
  doc.text("Reporte de Ventas y Ganancias", pageWidth / 2, yPos, {
    align: "center",
  });

  yPos += 10;
  doc.setFontSize(11);
  doc.setFont(undefined, "normal");
  doc.text(
    `Período: ${datosReporteActual.fecha_inicio} a ${datosReporteActual.fecha_fin}`,
    pageWidth / 2,
    yPos,
    { align: "center" }
  );

  yPos += 15;

  // Resumen de Indicadores
  doc.setFontSize(14);
  doc.setFont(undefined, "bold");
  doc.text("Resumen Financiero", 14, yPos);

  yPos += 8;
  doc.setFontSize(10);
  doc.setFont(undefined, "normal");

  const resumen = datosReporteActual.ganancias.resumen;
  doc.text(`Total Ingresos: $${resumen.total_ingresos.toFixed(2)}`, 14, yPos);
  yPos += 6;
  doc.text(`Total Costos: $${resumen.total_costos.toFixed(2)}`, 14, yPos);
  yPos += 6;
  doc.text(`Ganancia Neta: $${resumen.total_ganancias.toFixed(2)}`, 14, yPos);
  yPos += 6;
  doc.text(
    `Margen de Ganancia: ${resumen.margen_ganancia.toFixed(1)}%`,
    14,
    yPos
  );

  yPos += 12;

  // Tabla de Productos Más Vendidos
  doc.setFontSize(14);
  doc.setFont(undefined, "bold");
  doc.text("Top 10 Productos Más Vendidos", 14, yPos);

  yPos += 5;

  const productosData = datosReporteActual.productos_mas_vendidos.productos.map(
    (p) => [
      p.nombre,
      p.categoria,
      p.unidades_vendidas,
      `$${p.ingresos.toFixed(2)}`,
      `$${p.costo.toFixed(2)}`,
      `$${p.ganancia.toFixed(2)}`,
      `${p.margen.toFixed(1)}%`,
    ]
  );

  doc.autoTable({
    startY: yPos,
    head: [
      [
        "Producto",
        "Categoría",
        "Unidades",
        "Ingresos",
        "Costos",
        "Ganancia",
        "Margen %",
      ],
    ],
    body: productosData,
    theme: "grid",
    headStyles: {
      fillColor: [79, 70, 229], // Indigo-600
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    styles: {
      fontSize: 9,
      cellPadding: 3,
    },
    columnStyles: {
      2: { halign: "right" },
      3: { halign: "right" },
      4: { halign: "right" },
      5: { halign: "right" },
      6: { halign: "right" },
    },
  });

  // Guardar PDF
  const fechaActual = new Date().toISOString().split("T")[0];
  doc.save(`reporte_${fechaActual}.pdf`);
}

// ===== Utilidades =====

/**
 * Muestra/oculta el loader
 */
function mostrarLoader(mostrar) {
  const loader = document.getElementById("loaderReportes");
  if (mostrar) {
    loader.classList.remove("hidden");
  } else {
    loader.classList.add("hidden");
  }
}

/**
 * Limpia el reporte actual
 */
window.limpiarReporte = function () {
  // Ocultar secciones
  document.getElementById("resumenIndicadores").classList.add("hidden");
  document.getElementById("seccionGraficas").classList.add("hidden");
  document.getElementById("seccionProductos").classList.add("hidden");
  document.getElementById("seccionTablaProductos").classList.add("hidden");

  // Destruir gráficas
  if (chartVentasDia) chartVentasDia.destroy();
  if (chartGanancias) chartGanancias.destroy();
  if (chartProductos) chartProductos.destroy();

  // Resetear datos
  datosReporteActual = null;
  document.getElementById("btnExportarPDF").disabled = true;

  // Resetear filtros
  configurarFechasDefecto();
  document.getElementById("empleadoSelect").value = "";
};

/**
 * Logout
 */
function logout() {
  if (confirm("¿Está seguro que desea cerrar sesión?")) {
    window.location.href = "/logout";
  }
}

// ===== Estadísticas por Empleado =====

/**
 * Cambia entre tabs (general y empleados)
 */
window.cambiarTab = function (tab) {
  tabActual = tab;

  // Actualizar estilos de tabs
  const tabGeneral = document.getElementById("tabGeneral");
  const tabEmpleados = document.getElementById("tabEmpleados");

  if (tab === "general") {
    tabGeneral.className =
      "flex-1 px-6 py-3 rounded-lg text-sm font-medium transition-all duration-300 flex items-center justify-center gap-2 bg-indigo-600 text-white shadow-lg shadow-indigo-500/20";
    tabEmpleados.className =
      "flex-1 px-6 py-3 rounded-lg text-sm font-medium transition-all duration-300 flex items-center justify-center gap-2 text-slate-400 hover:text-white hover:bg-slate-800/50";

    // Mostrar secciones generales
    document.getElementById("resumenIndicadores").classList.remove("hidden");
    document.getElementById("seccionGraficas").classList.remove("hidden");
    document.getElementById("seccionProductos").classList.remove("hidden");
    document.getElementById("seccionTablaProductos").classList.remove("hidden");

    // Ocultar sección de empleados
    document.getElementById("seccionEmpleados").classList.add("hidden");
  } else {
    tabGeneral.className =
      "flex-1 px-6 py-3 rounded-lg text-sm font-medium transition-all duration-300 flex items-center justify-center gap-2 text-slate-400 hover:text-white hover:bg-slate-800/50";
    tabEmpleados.className =
      "flex-1 px-6 py-3 rounded-lg text-sm font-medium transition-all duration-300 flex items-center justify-center gap-2 bg-indigo-600 text-white shadow-lg shadow-indigo-500/20";

    // Ocultar secciones generales
    document.getElementById("resumenIndicadores").classList.add("hidden");
    document.getElementById("seccionGraficas").classList.add("hidden");
    document.getElementById("seccionProductos").classList.add("hidden");
    document.getElementById("seccionTablaProductos").classList.add("hidden");

    // Mostrar sección de empleados
    document.getElementById("seccionEmpleados").classList.remove("hidden");
  }
};

/**
 * Modifica generarReporte para detectar el tab actual
 */
const generarReporteOriginal = generarReporte;
window.generarReporte = async function () {
  if (tabActual === "empleados") {
    await generarReporteEmpleados();
  } else {
    await generarReporteOriginal();
  }
};

/**
 * Genera reporte de estadísticas por empleado
 */
async function generarReporteEmpleados() {
  const fechaInicio = document.getElementById("fechaInicio").value;
  const fechaFin = document.getElementById("fechaFin").value;

  // Validaciones
  if (!fechaInicio || !fechaFin) {
    alert("⚠️ Por favor seleccione fecha de inicio y fin");
    return;
  }

  if (new Date(fechaInicio) > new Date(fechaFin)) {
    alert("⚠️ La fecha de inicio no puede ser mayor a la fecha de fin");
    return;
  }

  // Mostrar loader
  mostrarLoader(true);

  try {
    // Construir query params
    const params = `fecha_inicio=${fechaInicio}&fecha_fin=${fechaFin}`;

    // Petición al endpoint de empleados
    const response = await fetch(
      `/api/reportes/estadisticas/empleados?${params}`
    );
    const data = await response.json();

    if (data.success) {
      datosEmpleadosActual = data;
      renderizarReporteEmpleados(data);
      document.getElementById("btnExportarPDFEmpleados").disabled = false;
    } else {
      alert(`❌ Error: ${data.message}`);
    }
  } catch (error) {
    console.error("Error al generar reporte de empleados:", error);
    alert("❌ Error al generar el reporte. Intente nuevamente.");
  } finally {
    mostrarLoader(false);
  }
}

/**
 * Renderiza el reporte completo de empleados
 */
function renderizarReporteEmpleados(data) {
  renderizarGraficaEmpleados(data.empleados);
  renderizarTablaEmpleados(data.empleados);
}

/**
 * Renderiza gráfica de barras horizontales de empleados
 */
function renderizarGraficaEmpleados(empleados) {
  const ctx = document.getElementById("chartEmpleados");

  // Destruir gráfica anterior si existe
  if (chartEmpleados) {
    chartEmpleados.destroy();
  }

  const labels = empleados.map((e) => e.nombre);
  const data = empleados.map((e) => e.total_ingresos);

  chartEmpleados = new Chart(ctx, {
    type: "bar",
    data: {
      labels: labels,
      datasets: [
        {
          label: "Ingresos Totales",
          data: data,
          backgroundColor: [
            "rgba(59, 130, 246, 0.7)",
            "rgba(16, 185, 129, 0.7)",
            "rgba(245, 158, 11, 0.7)",
            "rgba(239, 68, 68, 0.7)",
            "rgba(139, 92, 246, 0.7)",
            "rgba(236, 72, 153, 0.7)",
            "rgba(14, 165, 233, 0.7)",
            "rgba(34, 197, 94, 0.7)",
          ],
          borderColor: [
            "rgb(59, 130, 246)",
            "rgb(16, 185, 129)",
            "rgb(245, 158, 11)",
            "rgb(239, 68, 68)",
            "rgb(139, 92, 246)",
            "rgb(236, 72, 153)",
            "rgb(14, 165, 233)",
            "rgb(34, 197, 94)",
          ],
          borderWidth: 1,
          borderRadius: 4,
        },
      ],
    },
    options: {
      indexAxis: "y",
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          display: false,
        },
        tooltip: {
          backgroundColor: "rgba(15, 23, 42, 0.9)",
          titleColor: "#f8fafc",
          bodyColor: "#cbd5e1",
          borderColor: "rgba(148, 163, 184, 0.2)",
          borderWidth: 1,
          padding: 10,
          callbacks: {
            label: function (context) {
              return `Ingresos: $${context.parsed.x.toFixed(2)}`;
            },
          },
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          ticks: {
            color: "#94a3b8",
            font: {
              family: "'Inter', sans-serif",
            },
            callback: function (value) {
              return "$" + value.toFixed(0);
            },
          },
          grid: {
            color: "rgba(148, 163, 184, 0.1)",
          },
        },
        y: {
          ticks: {
            color: "#94a3b8",
            font: {
              family: "'Inter', sans-serif",
            },
          },
          grid: {
            color: "rgba(148, 163, 184, 0.1)",
          },
        },
      },
    },
  });
}

/**
 * Renderiza tabla detallada de empleados
 */
function renderizarTablaEmpleados(empleados) {
  const tbody = document.getElementById("tablaEmpleadosBody");
  tbody.innerHTML = "";

  empleados.forEach((empleado) => {
    const row = document.createElement("tr");
    row.className =
      "hover:bg-slate-800/50 transition-colors border-b border-slate-700/50 last:border-0";

    row.innerHTML = `
      <td class="px-6 py-4 font-medium text-white">${empleado.nombre}</td>
      <td class="px-6 py-4">
        <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getRolBadgeClass(
          empleado.rol
        )}">
          ${empleado.rol}
        </span>
      </td>
      <td class="px-6 py-4 text-right text-slate-300">${
        empleado.total_ordenes
      }</td>
      <td class="px-6 py-4 text-right text-emerald-400 font-bold">$${empleado.total_ingresos.toFixed(
        2
      )}</td>
    `;

    tbody.appendChild(row);
  });
}

/**
 * Obtiene la clase CSS para el badge de rol
 */
function getRolBadgeClass(rol) {
  const classes = {
    administrador:
      "bg-purple-500/10 text-purple-400 border border-purple-500/20",
    gerente: "bg-blue-500/10 text-blue-400 border border-blue-500/20",
    cajero: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
    cocinero: "bg-orange-500/10 text-orange-400 border border-orange-500/20",
  };
  return (
    classes[rol] || "bg-slate-500/10 text-slate-400 border border-slate-500/20"
  );
}

/**
 * Exporta estadísticas de empleados a PDF
 */
window.exportarPDFEmpleados = function () {
  if (!datosEmpleadosActual) {
    alert("⚠️ No hay datos para exportar");
    return;
  }

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  // Configuración
  const pageWidth = doc.internal.pageSize.getWidth();
  let yPos = 20;

  // Título
  doc.setFontSize(18);
  doc.setFont(undefined, "bold");
  doc.text("Estadísticas de Ventas por Empleado", pageWidth / 2, yPos, {
    align: "center",
  });

  yPos += 10;
  doc.setFontSize(11);
  doc.setFont(undefined, "normal");
  doc.text(
    `Período: ${datosEmpleadosActual.fecha_inicio} a ${datosEmpleadosActual.fecha_fin}`,
    pageWidth / 2,
    yPos,
    { align: "center" }
  );

  yPos += 15;

  // Resumen
  doc.setFontSize(14);
  doc.setFont(undefined, "bold");
  doc.text("Resumen", 14, yPos);

  yPos += 8;
  doc.setFontSize(10);
  doc.setFont(undefined, "normal");

  const resumen = datosEmpleadosActual.resumen;
  doc.text(`Total Empleados: ${resumen.total_empleados}`, 14, yPos);
  yPos += 6;
  doc.text(`Total Órdenes: ${resumen.total_ordenes}`, 14, yPos);
  yPos += 6;
  doc.text(`Total Ingresos: $${resumen.total_ingresos.toFixed(2)}`, 14, yPos);

  yPos += 12;

  // Tabla de Empleados
  doc.setFontSize(14);
  doc.setFont(undefined, "bold");
  doc.text("Detalle por Empleado", 14, yPos);

  yPos += 5;

  const empleadosData = datosEmpleadosActual.empleados.map((e) => [
    e.nombre,
    e.rol,
    e.total_ordenes,
    `$${e.total_ingresos.toFixed(2)}`,
  ]);

  doc.autoTable({
    startY: yPos,
    head: [["Empleado", "Rol", "Órdenes", "Ingresos"]],
    body: empleadosData,
    theme: "grid",
    headStyles: {
      fillColor: [79, 70, 229], // Indigo-600
      textColor: [255, 255, 255],
      fontStyle: "bold",
    },
    styles: {
      fontSize: 10,
      cellPadding: 3,
    },
    columnStyles: {
      2: { halign: "right" },
      3: { halign: "right" },
    },
  });

  // Guardar PDF
  const fechaActual = new Date().toISOString().split("T")[0];
  doc.save(`reporte_empleados_${fechaActual}.pdf`);
};
