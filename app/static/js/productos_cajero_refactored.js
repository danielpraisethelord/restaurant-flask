/**
 * Archivo principal refactorizado
 * Utiliza los módulos creados para una arquitectura más limpia y mantenible
 */

// Instancia del cliente API
const api = new APIClient();

// Instancias de módulos
const productosModule = new ProductosModule(api);
const ordenesModule = new OrdenesModule(api, productosModule);
const cajaModule = new CajaModule(api);
const clientesModule = new ClientesModule(api);

// Exponer módulos globalmente para acceso desde HTML
window.productosModule = productosModule;
window.ordenesModule = ordenesModule;
window.cajaModule = cajaModule;
window.clientesModule = clientesModule;

// ===== Funciones globales para compatibilidad con HTML =====

function filterProducts() {
  const select = document.getElementById("categoriaFilter");
  const categoria = select?.value || "Todos";
  productosModule.loadProductos(categoria);
}

function saveOrder() {
  ordenesModule.saveOrder();
}

function cerrarModalPago() {
  ordenesModule.cerrarModalPago();
}

function confirmarPago() {
  ordenesModule.confirmarPago();
}

function abrirCierreCaja() {
  cajaModule.abrirCierreCaja(false);
}

function cerrarModalCierreCaja() {
  cajaModule.cerrarModalCierreCaja();
}

function confirmarCierreCaja() {
  cajaModule.confirmarCierreCaja();
}

function logout() {
  cajaModule.logout();
}

// ===== Inicialización de la aplicación =====

window.addEventListener("DOMContentLoaded", async () => {
  // Cargar datos iniciales
  await productosModule.loadCategorias();
  await productosModule.loadDescuentos(); // Cargar descuentos activos
  await productosModule.loadProductos();
  await ordenesModule.loadOrders();

  // Cargar y actualizar el monto en caja
  await updateCajaDisplay();

  // Inicializar módulo de clientes
  clientesModule.inicializar();

  // Configurar listener para el input de pago
  const inputConCuanto = document.getElementById("modalConCuanto");
  if (inputConCuanto) {
    inputConCuanto.addEventListener("input", () => {
      // Calcular descuento actual de puntos si hay
      const inputPuntosAUsar = document.getElementById("inputPuntosAUsar");
      const puntosAUsar = parseInt(inputPuntosAUsar?.value || 0);
      const descuento = puntosAUsar * 1.0;
      const totalConDescuento = Math.max(
        0,
        ordenesModule.totalPagar - descuento
      );
      ordenesModule.calcularCambio(totalConDescuento);
    });
  }
});

// ===== Función para actualizar el display de caja =====

async function updateCajaDisplay() {
  try {
    const data = await api.getCajaActual();
    if (data.success) {
      const cajaDisplay = document.getElementById("cajaActualDisplay");
      if (cajaDisplay) {
        cajaDisplay.textContent = `$${data.caja_actual.toFixed(2)}`;
        // Cambiar color si el efectivo es bajo
        if (data.caja_actual < 100) {
          cajaDisplay.classList.remove("text-emerald-400");
          cajaDisplay.classList.add("text-red-400");
        } else {
          cajaDisplay.classList.remove("text-red-400");
          cajaDisplay.classList.add("text-emerald-400");
        }
      }
    }
  } catch (error) {
    console.error("Error al cargar caja actual:", error);
  }
}

// Exponer función globalmente para que pueda ser llamada después de pagos
window.updateCajaDisplay = updateCajaDisplay;
