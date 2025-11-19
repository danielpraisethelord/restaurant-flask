/**
 * Módulo de Productos
 * Maneja toda la lógica relacionada con productos y categorías
 */
class ProductosModule {
  constructor(apiClient) {
    this.api = apiClient;
    this.allProducts = [];
    this.currentCategory = "Todos";
    this.descuentosActivos = [];
  }

  /**
   * Carga los descuentos activos
   */
  async loadDescuentos() {
    try {
      const response = await fetch("/api/descuentos/activos");
      const data = await response.json();
      if (data.success) {
        this.descuentosActivos = data.descuentos;
        console.log(
          `✅ ${this.descuentosActivos.length} descuentos activos cargados`
        );
      }
    } catch (error) {
      console.error("Error loading descuentos:", error);
      this.descuentosActivos = [];
    }
  }

  /**
   * Obtiene el descuento aplicable a un producto (prioridad: producto > categoria > global)
   */
  obtenerDescuentoProducto(producto) {
    if (!this.descuentosActivos || this.descuentosActivos.length === 0)
      return null;

    // 1. Descuento específico del producto
    const descuentoProducto = this.descuentosActivos.find(
      (d) => d.aplicable_a === "producto" && d.producto_id === producto.id
    );
    if (descuentoProducto) return descuentoProducto;

    // 2. Descuento por categoría
    const descuentoCategoria = this.descuentosActivos.find(
      (d) => d.aplicable_a === "categoria" && d.categoria === producto.categoria
    );
    if (descuentoCategoria) return descuentoCategoria;

    // 3. Descuento global
    const descuentoGlobal = this.descuentosActivos.find(
      (d) => d.aplicable_a === "global"
    );
    if (descuentoGlobal) return descuentoGlobal;

    return null;
  }

  /**
   * Calcula el monto de descuento para un precio dado
   */
  calcularMontoDescuento(precio, descuento) {
    if (!descuento) return 0;

    if (descuento.tipo === "porcentaje") {
      return (precio * descuento.valor) / 100;
    } else {
      return Math.min(descuento.valor, precio); // No puede ser mayor al precio
    }
  }

  /**
   * Carga las categorías disponibles
   */
  async loadCategorias() {
    try {
      const data = await this.api.getCategorias();
      if (data.success) {
        this.renderCategorias(data.categorias);
      }
    } catch (error) {
      console.error("Error loading categories:", error);
    }
  }

  /**
   * Renderiza las categorías en el select
   */
  renderCategorias(categorias) {
    const select = document.getElementById("categoriaFilter");
    if (!select) return;

    select.innerHTML = '<option value="Todos">Todos</option>';
    categorias.forEach((categoria) => {
      const option = document.createElement("option");
      option.value = categoria;
      option.textContent = categoria;
      select.appendChild(option);
    });
  }

  /**
   * Carga los productos, opcionalmente filtrados por categoría
   */
  async loadProductos(categoria = "Todos") {
    const tbody = document.getElementById("productsTableBody");
    const loadingSpinner = document.getElementById("loadingSpinner");
    const emptyState = document.getElementById("emptyState");

    if (tbody) tbody.innerHTML = "";
    if (loadingSpinner) loadingSpinner.classList.remove("hidden");
    if (emptyState) emptyState.classList.add("hidden");

    try {
      const data = await this.api.getProductos(categoria);
      if (data.success) {
        this.allProducts = data.productos;
        this.currentCategory = categoria;
        this.displayProducts(data.productos);
        this.updateProductCount(data.total);
      }
    } catch (error) {
      console.error("Error loading products:", error);
      this.showError("Error al cargar productos");
    } finally {
      if (loadingSpinner) loadingSpinner.classList.add("hidden");
    }
  }

  /**
   * Actualiza el contador de productos
   */
  updateProductCount(total) {
    const countElement = document.getElementById("productCount");
    if (countElement) {
      countElement.textContent = `Total: ${total} productos`;
    }
  }

  /**
   * Muestra los productos en grid y tabla
   */
  displayProducts(productos) {
    const grid = document.getElementById("productsGrid");
    const tbody = document.getElementById("productsTableBody");
    const emptyState = document.getElementById("emptyState");

    if (productos.length === 0) {
      if (grid) grid.innerHTML = "";
      if (tbody) tbody.innerHTML = "";
      if (emptyState) emptyState.classList.remove("hidden");
      return;
    }

    if (emptyState) emptyState.classList.add("hidden");

    // Renderizar en grid
    if (grid) {
      grid.innerHTML = productos.map((p) => this.renderProductCard(p)).join("");
    }

    // Renderizar en tabla
    if (tbody) {
      tbody.innerHTML = productos.map((p) => this.renderProductRow(p)).join("");
    }
  }

  /**
   * Renderiza una tarjeta de producto para el grid
   */
  renderProductCard(producto) {
    const isDisponible = producto.status === "disponible";
    const defaultImg =
      "https://ih1.redbubble.net/image.4905811472.8675/bg,f8f8f8-flat,750x,075,f-pad,750x1000,f8f8f8.jpg";

    const descuento = this.obtenerDescuentoProducto(producto);
    const montoDescuento = descuento
      ? this.calcularMontoDescuento(producto.precio, descuento)
      : 0;
    const precioConDescuento = producto.precio - montoDescuento;

    return `
      <div class="bg-gray-900 border border-gray-700 rounded-lg shadow-sm hover:shadow-md transition-shadow overflow-hidden ${
        !isDisponible ? "opacity-60" : ""
      }">
        <div class="relative">
          <img
            src="${producto.img || defaultImg}"
            alt="${producto.nombre}"
            class="w-full h-48 object-cover"
            onerror="this.src='${defaultImg}'"
          />
          <span class="absolute top-2 right-2 px-2 py-1 text-xs font-semibold rounded-full ${
            isDisponible
              ? "bg-green-900 text-green-300"
              : "bg-red-900 text-red-300"
          }">
            ${isDisponible ? "Disponible" : "Fuera de servicio"}
          </span>
          ${
            descuento
              ? `
          <span class="absolute top-2 left-2 px-2 py-1 text-xs font-bold rounded-full bg-yellow-500 text-yellow-900 flex items-center gap-1 shadow-lg">
            🏷️ ${
              descuento.tipo === "porcentaje"
                ? `-${descuento.valor}%`
                : `-$${descuento.valor.toFixed(2)}`
            }
          </span>
          `
              : ""
          }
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
            ${
              descuento
                ? `
            <div class="flex flex-col">
              <span class="text-sm text-gray-500 line-through">$${producto.precio.toFixed(
                2
              )}</span>
              <span class="text-xl font-bold text-green-400">$${precioConDescuento.toFixed(
                2
              )}</span>
            </div>
            `
                : `
            <span class="text-xl font-bold text-gray-100">$${producto.precio.toFixed(
              2
            )}</span>
            `
            }
            <button 
              class="ml-2 bg-blue-700 hover:bg-blue-600 text-white px-3 py-1 rounded text-sm font-semibold transition duration-200" 
              onclick="window.ordenesModule.addToOrder(${producto.id})" 
              ${!isDisponible ? "disabled" : ""}
            >Agregar</button>
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Renderiza una fila de producto para la tabla
   */
  renderProductRow(producto) {
    const isDisponible = producto.status === "disponible";
    const defaultImg =
      "https://ih1.redbubble.net/image.4905811472.8675/bg,f8f8f8-flat,750x,075,f-pad,750x1000,f8f8f8.jpg";

    const descuento = this.obtenerDescuentoProducto(producto);
    const montoDescuento = descuento
      ? this.calcularMontoDescuento(producto.precio, descuento)
      : 0;
    const precioConDescuento = producto.precio - montoDescuento;

    return `
      <tr class="hover:bg-gray-700 ${!isDisponible ? "opacity-60" : ""}">
        <td class="px-6 py-4 whitespace-nowrap">
          <img
            src="${producto.img || defaultImg}"
            alt="${producto.nombre}"
            class="h-16 w-16 object-cover rounded-lg"
            onerror="this.src='${defaultImg}'"
          />
        </td>
        <td class="px-6 py-4 whitespace-nowrap">
          <div class="text-sm font-medium text-gray-100">${
            producto.nombre
          }</div>
          ${
            descuento
              ? `<span class="text-xs text-yellow-400">🏷️ ${
                  descuento.tipo === "porcentaje"
                    ? `-${descuento.valor}%`
                    : `-$${descuento.valor.toFixed(2)}`
                }</span>`
              : ""
          }
        </td>
        <td class="px-6 py-4 whitespace-nowrap">
          <div class="text-sm text-gray-400">${producto.categoria}</div>
        </td>
        <td class="px-6 py-4 whitespace-nowrap">
          ${
            descuento
              ? `
          <div class="text-sm text-gray-500 line-through">$${producto.precio.toFixed(
            2
          )}</div>
          <div class="text-sm font-semibold text-green-400">$${precioConDescuento.toFixed(
            2
          )}</div>
          `
              : `
          <div class="text-sm font-semibold text-gray-100">$${producto.precio.toFixed(
            2
          )}</div>
          `
          }
        </td>
        <td class="px-6 py-4 whitespace-nowrap">
          <span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
            isDisponible
              ? "bg-green-900 text-green-300"
              : "bg-red-900 text-red-300"
          }">
            ${isDisponible ? "Disponible" : "Fuera de servicio"}
          </span>
        </td>
        <td class="px-6 py-4">
          <div class="text-sm text-gray-300 max-w-xs truncate">${
            producto.descripcion || "Sin descripción"
          }</div>
        </td>
      </tr>
    `;
  }

  /**
   * Muestra un mensaje de error
   */
  showError(message) {
    const grid = document.getElementById("productsGrid");
    const tbody = document.getElementById("productsTableBody");

    if (grid) {
      grid.innerHTML = `<div class="col-span-full text-center text-red-400 p-8">${message}</div>`;
    }
    if (tbody) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="px-6 py-4 text-center text-red-400">
            ${message}
          </td>
        </tr>
      `;
    }
  }

  /**
   * Busca un producto por ID
   */
  getProductById(productId) {
    return this.allProducts.find((p) => p.id === productId);
  }
}
