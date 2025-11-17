let allProducts = [];
let currentCategory = "Todos";
let currentOrder = {};
let orders = [];
let ordenSeleccionadaIdx = null;
let totalPagar = 0;
let cierreCajaData = null;

// Load categories on page load
async function loadCategories() {
  try {
    const response = await fetch("/api/categorias");
    const data = await response.json();

    if (data.success) {
      const select = document.getElementById("categoriaFilter");
      // Clear existing options except "Todos"
      select.innerHTML = '<option value="Todos">Todos</option>';

      // Add categories
      data.categorias.forEach((categoria) => {
        const option = document.createElement("option");
        option.value = categoria;
        option.textContent = categoria;
        select.appendChild(option);
      });
    }
  } catch (error) {
    console.error("Error loading categories:", error);
  }
}

// Load products
async function loadProducts(categoria = "Todos") {
  const tbody = document.getElementById("productsTableBody");
  const loadingSpinner = document.getElementById("loadingSpinner");
  const emptyState = document.getElementById("emptyState");

  // Show loading
  tbody.innerHTML = "";
  loadingSpinner.classList.remove("hidden");
  emptyState.classList.add("hidden");

  try {
    const url =
      categoria === "Todos"
        ? "/api/productos"
        : `/api/productos?categoria=${encodeURIComponent(categoria)}`;
    const response = await fetch(url);
    const data = await response.json();

    if (data.success) {
      allProducts = data.productos;
      displayProducts(data.productos);
      document.getElementById(
        "productCount"
      ).textContent = `Total: ${data.total} productos`;
    } else {
      showError("Error al cargar productos");
    }
  } catch (error) {
    console.error("Error loading products:", error);
    showError("Error de conexión");
  } finally {
    loadingSpinner.classList.add("hidden");
  }
}

// Display products in grid and table
function displayProducts(productos) {
  const grid = document.getElementById("productsGrid");
  const tbody = document.getElementById("productsTableBody");
  const emptyState = document.getElementById("emptyState");

  if (productos.length === 0) {
    grid.innerHTML = "";
    tbody.innerHTML = "";
    emptyState.classList.remove("hidden");
    return;
  }

  emptyState.classList.add("hidden");

  // Display in grid
  grid.innerHTML = productos
    .map(
      (producto) => `
          <div class="bg-gray-900 border border-gray-700 rounded-lg shadow-sm hover:shadow-md transition-shadow overflow-hidden ${
            producto.status === "fuera de servicio" ? "opacity-60" : ""
          }">
            <div class="relative">
              <img
                src="${
                  producto.img ||
                  "https://ih1.redbubble.net/image.4905811472.8675/bg,f8f8f8-flat,750x,075,f-pad,750x1000,f8f8f8.jpg"
                }"
                alt="${producto.nombre}"
                class="w-full h-48 object-cover"
                onerror="this.src='https://ih1.redbubble.net/image.4905811472.8675/bg,f8f8f8-flat,750x,075,f-pad,750x1000,f8f8f8.jpg'"
              />
              <span class="absolute top-2 right-2 px-2 py-1 text-xs font-semibold rounded-full ${
                producto.status === "disponible"
                  ? "bg-green-900 text-green-300"
                  : "bg-red-900 text-red-300"
              }">
                ${
                  producto.status === "disponible"
                    ? "Disponible"
                    : "Fuera de servicio"
                }
              </span>
            </div>
            <div class="p-4">
              <h3 class="text-lg font-semibold text-gray-100 mb-2">${
                producto.nombre
              }</h3>
              <p class="text-sm text-gray-400 mb-2">${producto.categoria}</p>
              <p class="text-sm text-gray-300 mb-3 line-clamp-2">${
                producto.descripcion || "Sin descripción"
              }</p>
              <div class="flex justify-between items-center">
                <span class="text-xl font-bold text-gray-100">$${producto.precio.toFixed(
                  2
                )}</span>
                <button class="ml-2 bg-blue-700 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm font-semibold transition duration-200" onclick="addToOrder(${
                  producto.id
                })" ${
        producto.status !== "disponible" ? "disabled" : ""
      }>Agregar</button>
              </div>
            </div>
          </div>
        `
    )
    .join("");

  // Display in table
  tbody.innerHTML = productos
    .map(
      (producto) => `
          <tr class="hover:bg-gray-700 ${
            producto.status === "fuera de servicio" ? "opacity-60" : ""
          }">
            <td class="px-6 py-4 whitespace-nowrap">
              <img
                src="${
                  producto.img ||
                  "https://ih1.redbubble.net/image.4905811472.8675/bg,f8f8f8-flat,750x,075,f-pad,750x1000,f8f8f8.jpg"
                }"
                alt="${producto.nombre}"
                class="h-16 w-16 object-cover rounded-lg"
                onerror="this.src='https://ih1.redbubble.net/image.4905811472.8675/bg,f8f8f8-flat,750x,075,f-pad,750x1000,f8f8f8.jpg'"
              />
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="text-sm font-medium text-gray-100">${
                producto.nombre
              }</div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="text-sm text-gray-400">${producto.categoria}</div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <div class="text-sm font-semibold text-gray-100">$${producto.precio.toFixed(
                2
              )}</div>
            </td>
            <td class="px-6 py-4 whitespace-nowrap">
              <span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                producto.status === "disponible"
                  ? "bg-green-900 text-green-300"
                  : "bg-red-900 text-red-300"
              }">
                ${
                  producto.status === "disponible"
                    ? "Disponible"
                    : "Fuera de servicio"
                }
              </span>
            </td>
            <td class="px-6 py-4">
              <div class="text-sm text-gray-300 max-w-xs truncate">${
                producto.descripcion || "Sin descripción"
              }</div>
            </td>
          </tr>
        `
    )
    .join("");
}

// Agregar producto a la orden actual
function addToOrder(productId) {
  const producto = allProducts.find((p) => p.id === productId);
  if (!producto || producto.status !== "disponible") return;
  if (!currentOrder[productId]) {
    currentOrder[productId] = { ...producto, cantidad: 1 };
  } else {
    currentOrder[productId].cantidad += 1;
  }
  renderCurrentOrder();
}

// Renderizar la orden actual
function renderCurrentOrder() {
  const orderDiv = document.getElementById("currentOrderList");
  const saveBtn = document.getElementById("saveOrderBtn");
  const productos = Object.values(currentOrder);
  if (productos.length === 0) {
    orderDiv.innerHTML =
      '<p class="text-gray-400">No hay productos en la orden.</p>';
    saveBtn.disabled = true;
    return;
  }
  let total = 0;
  orderDiv.innerHTML = `
          <table class="min-w-full divide-y divide-gray-700 mb-2">
            <thead><tr>
              <th class="px-2 py-1 text-xs text-gray-400">Producto</th>
              <th class="px-2 py-1 text-xs text-gray-400">Cantidad</th>
              <th class="px-2 py-1 text-xs text-gray-400">Precio</th>
              <th class="px-2 py-1 text-xs text-gray-400">Subtotal</th>
              <th></th>
            </tr></thead>
            <tbody>
              ${productos
                .map((p) => {
                  const subtotal = p.precio * p.cantidad;
                  total += subtotal;
                  return `<tr>
                      <td class="px-2 py-1 text-gray-100">${p.nombre}</td>
                      <td class="px-2 py-1 text-gray-100">${p.cantidad}</td>
                      <td class="px-2 py-1 text-gray-100">$${p.precio.toFixed(
                        2
                      )}</td>
                      <td class="px-2 py-1 text-gray-100">$${subtotal.toFixed(
                        2
                      )}</td>
                      <td><button class="text-red-400 hover:text-red-600 text-xs" onclick="removeFromOrder(${
                        p.id
                      })">Eliminar</button></td>
                    </tr>`;
                })
                .join("")}
            </tbody>
          </table>
          <div class="text-right text-gray-200 font-semibold">Total: $${total.toFixed(
            2
          )}</div>
        `;
  saveBtn.disabled = false;
}

// Eliminar producto de la orden
function removeFromOrder(productId) {
  delete currentOrder[productId];
  renderCurrentOrder();
}

// Guardar la orden en el backend
async function saveOrder() {
  // Transforma los productos para que coincidan con el schema de Marshmallow
  const productos = Object.values(currentOrder).map((p) => ({
    producto_id: p.id,
    cantidad: p.cantidad,
    precio_unitario: p.precio,
  }));
  if (productos.length === 0) return;
  const res = await fetch("/api/ordenes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ productos }),
  });
  const data = await res.json();
  if (data.success) {
    currentOrder = {};
    renderCurrentOrder();
    loadOrders();
    alert("Orden guardada correctamente");
  } else {
    alert(data.message || "Error al guardar la orden");
  }
}

// Cargar órdenes guardadas
async function loadOrders() {
  const ordersDiv = document.getElementById("ordersList");
  const res = await fetch("/api/ordenes");
  const data = await res.json();
  if (!data.success || !data.ordenes || data.ordenes.length === 0) {
    ordersDiv.innerHTML =
      '<p class="text-gray-400">No hay órdenes guardadas.</p>';
    return;
  }
  orders = data.ordenes;
  ordersDiv.innerHTML = orders
    .map((orden, idx) => {
      let total = 0;
      const productosHtml = orden.productos
        .map((p) => {
          // Buscar el producto por id para obtener el nombre
          const productoInfo = allProducts.find(
            (prod) => prod.id === p.producto_id
          );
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
                <span class="font-semibold text-gray-200">Orden #${
                  idx + 1
                }</span>
                <button class="bg-green-700 hover:bg-green-600 text-white px-3 py-1 rounded text-xs font-semibold transition duration-200" onclick="pagarOrden(${idx})" ${
        orden.pagada ? "disabled" : ""
      }>${orden.pagada ? "Pagada" : "Pagar"}</button>
              </div>
              <ul>${productosHtml}</ul>
              <div class="text-right text-gray-300 font-semibold mt-2">Total: $${total.toFixed(
                2
              )}</div>
            </div>`;
    })
    .join("");
}

// Pagar una orden
async function pagarOrden(idx) {
  const res = await fetch(`/api/ordenes/${idx}/pagar`, {
    method: "POST",
  });
  const data = await res.json();
  if (data.success) {
    loadOrders();
  } else {
    alert(data.message || "Error al pagar la orden");
  }
}

// Filter products by category
function filterProducts() {
  const select = document.getElementById("categoriaFilter");
  currentCategory = select.value;
  loadProducts(currentCategory);
}

// Logout function
async function logout() {
  cierreCajaEsLogout = true;
  await abrirCierreCaja();
}

// Show error message
function showError(message) {
  const grid = document.getElementById("productsGrid");
  const tbody = document.getElementById("productsTableBody");
  grid.innerHTML = `<div class="col-span-full text-center text-red-400 p-8">${message}</div>`;
  tbody.innerHTML = `
          <tr>
            <td colspan="6" class="px-6 py-4 text-center text-red-400">
              ${message}
            </td>
          </tr>
        `;
}

function pagarOrden(idx) {
  ordenSeleccionadaIdx = idx;
  const orden = orders[idx];
  totalPagar = orden.productos.reduce(
    (acc, p) => acc + p.precio * p.cantidad,
    0
  );
  document.getElementById("modalTotal").textContent = totalPagar.toFixed(2);
  document.getElementById("modalConCuanto").value = "";
  document.getElementById("modalCambio").textContent = "0.00";
  document.getElementById("modalPago").classList.remove("hidden");
}

window.addEventListener("DOMContentLoaded", async () => {
  await loadCategories();
  await loadProducts();
  await loadOrders();

  // Solo agrega el eventListener si el input existe
  const inputConCuanto = document.getElementById("modalConCuanto");
  if (inputConCuanto) {
    inputConCuanto.addEventListener("input", function () {
      const pago = parseFloat(this.value) || 0;
      const cambio = pago - totalPagar;
      document.getElementById("modalCambio").textContent =
        cambio >= 0 ? cambio.toFixed(2) : "0.00";
    });
  }
});

function cerrarModalPago() {
  document.getElementById("modalPago").classList.add("hidden");
  ordenSeleccionadaIdx = null;
}

async function confirmarPago() {
  const pago = parseFloat(document.getElementById("modalConCuanto").value) || 0;
  if (pago < totalPagar) {
    alert("El pago es insuficiente.");
    return;
  }
  // Llama al backend para marcar como pagada, actualizar caja y guardar en Postgres
  const res = await fetch(`/api/ordenes/${ordenSeleccionadaIdx}/pagar`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pago }),
  });
  const data = await res.json();
  if (data.success) {
    cerrarModalPago();
    loadOrders();
    alert(
      "Pago realizado correctamente. Cambio: $" + (pago - totalPagar).toFixed(2)
    );
  } else {
    alert(data.message || "Error al procesar el pago");
  }
}

async function abrirCierreCaja() {
  // Llama al backend para obtener datos de caja y órdenes del día
  const res = await fetch("/api/cierre-caja");
  const data = await res.json();
  if (!data.success) {
    alert(data.message || "Error al obtener datos de cierre de caja");
    return;
  }
  cierreCajaData = data;
  document.getElementById("cajaInicio").textContent =
    data.monto_inicial.toFixed(2);
  document.getElementById("cajaFinal").textContent =
    data.monto_final.toFixed(2);

  // Llena la tabla de órdenes
  const tbody = document.getElementById("tablaOrdenesCaja");
  tbody.innerHTML = data.ordenes
    .map(
      (o, idx) => `
    <tr>
      <td class="px-2 py-1">${idx + 1}</td>
      <td class="px-2 py-1">$${o.total.toFixed(2)}</td>
      <td class="px-2 py-1">${
        o.fecha
          ? o.fecha.split("T")[0] + " " + (o.fecha.split("T")[1] || "")
          : ""
      }</td>
    </tr>
  `
    )
    .join("");
  document.getElementById("modalCierreCaja").classList.remove("hidden");

  // Cambia el texto y la acción del botón de confirmar cierre si es logout
  const btn = document.querySelector(
    "#modalCierreCaja button[onclick='confirmarCierreCaja()']"
  );
  if (btn) {
    if (cierreCajaEsLogout) {
      btn.textContent = "Confirmar cierre y salir";
      btn.onclick = async function () {
        await confirmarCierreCaja();
        // Ahora sí, cerrar sesión
        fetch("/api/logout", { method: "POST" })
          .then(() => (window.location.href = "/"))
          .catch(() => (window.location.href = "/"));
      };
    } else {
      btn.textContent = "Confirmar cierre";
      btn.onclick = confirmarCierreCaja;
    }
  }
}

function cerrarModalCierreCaja() {
  document.getElementById("modalCierreCaja").classList.add("hidden");
  cierreCajaData = null;
  cierreCajaEsLogout = false;
}

async function confirmarCierreCaja() {
  if (!cierreCajaData) return;
  const res = await fetch("/api/cierre-caja", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      monto_inicial: cierreCajaData.monto_inicial,
      monto_final: cierreCajaData.monto_final,
      ordenes: cierreCajaData.ordenes,
    }),
  });
  const data = await res.json();
  if (data.success) {
    alert("Cierre de caja guardado correctamente");
    cerrarModalCierreCaja();
    if (!cierreCajaEsLogout) {
      window.location.reload();
    }
    // Si es logout, el cierre de sesión se hace en abrirCierreCaja
  } else {
    alert(data.message || "Error al guardar cierre de caja");
  }
}

// Initialize page
window.addEventListener("DOMContentLoaded", () => {
  loadCategories();
  loadProducts();
  loadOrders();

  // Solo agrega el eventListener si el input existe
  const inputConCuanto = document.getElementById("modalConCuanto");
  if (inputConCuanto) {
    inputConCuanto.addEventListener("input", function () {
      const pago = parseFloat(this.value) || 0;
      const cambio = pago - totalPagar;
      document.getElementById("modalCambio").textContent =
        cambio >= 0 ? cambio.toFixed(2) : "0.00";
    });
  }
});
