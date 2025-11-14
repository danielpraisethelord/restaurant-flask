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

// Exponer módulos globalmente para acceso desde HTML
window.productosModule = productosModule;
window.ordenesModule = ordenesModule;
window.cajaModule = cajaModule;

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
  await productosModule.loadProductos();
  await ordenesModule.loadOrders();

  // Configurar listener para el input de pago
  const inputConCuanto = document.getElementById("modalConCuanto");
  if (inputConCuanto) {
    inputConCuanto.addEventListener("input", () => {
      ordenesModule.calcularCambio();
    });
  }
});
