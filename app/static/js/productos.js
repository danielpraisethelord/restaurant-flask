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
      <div class="glass-card group overflow-hidden hover:scale-[1.02] transition-all duration-300 ${
        !isDisponible ? "opacity-60 grayscale" : ""
      }">
        <div class="relative h-48 overflow-hidden">
          <img
            src="${producto.img || defaultImg}"
            alt="${producto.nombre}"
            class="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
            onerror="this.src='${defaultImg}'"
          />
          <div class="absolute inset-0 bg-gradient-to-t from-slate-900/80 to-transparent opacity-60"></div>
          
          <span class="absolute top-3 right-3 px-2.5 py-1 text-xs font-bold rounded-lg backdrop-blur-md border ${
            isDisponible
              ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/30"
              : "bg-red-500/20 text-red-300 border-red-500/30"
          }">
            ${isDisponible ? "Disponible" : "Agotado"}
          </span>
          
          ${
            descuento
              ? `
          <span class="absolute top-3 left-3 px-2.5 py-1 text-xs font-bold rounded-lg backdrop-blur-md bg-amber-500/20 text-amber-300 border border-amber-500/30 flex items-center gap-1 shadow-lg">
            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"></path></svg>
            ${
              descuento.tipo === "porcentaje"
                ? `-${descuento.valor}%`
                : `-$${descuento.valor.toFixed(2)}`
            }
          </span>
          `
              : ""
          }
        </div>
        
        <div class="p-4 relative">
          <div class="mb-3">
            <div class="flex justify-between items-start gap-2 mb-1">
                <h3 class="text-lg font-bold text-white leading-tight group-hover:text-indigo-400 transition-colors">${
                    producto.nombre
                }</h3>
            </div>
            <p class="text-xs text-slate-400 font-medium uppercase tracking-wider">${producto.categoria}</p>
          </div>
          
          <p class="text-sm text-slate-400 mb-4 line-clamp-2 min-h-[2.5em]">${
            producto.descripcion || "Sin descripción disponible"
          }</p>
          
          <div class="flex justify-between items-end pt-3 border-t border-white/5">
            <div class="flex flex-col">
              ${
                descuento
                  ? `
              <span class="text-xs text-slate-500 line-through mb-0.5">$${producto.precio.toFixed(
                2
              )}</span>
              <span class="text-xl font-bold text-emerald-400">$${precioConDescuento.toFixed(
                2
              )}</span>
              `
                  : `
              <span class="text-xs text-slate-500 mb-0.5">Precio</span>
              <span class="text-xl font-bold text-white">$${producto.precio.toFixed(
                2
              )}</span>
              `
              }
            </div>
            
            <button 
              class="w-10 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center transition-all duration-200 shadow-lg shadow-indigo-500/20 hover:scale-110 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100" 
              onclick="window.ordenesModule.addToOrder(${producto.id})" 
              ${!isDisponible ? "disabled" : ""}
              title="Agregar a la orden"
            >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"></path></svg>
            </button>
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
      <tr class="hover:bg-slate-800/30 transition-colors ${!isDisponible ? "opacity-60" : ""}">
        <td class="px-6 py-4 whitespace-nowrap">
          <div class="h-12 w-12 rounded-lg overflow-hidden border border-slate-700/50">
            <img
                src="${producto.img || defaultImg}"
                alt="${producto.nombre}"
                class="h-full w-full object-cover"
                onerror="this.src='${defaultImg}'"
            />
          </div>
        </td>
        <td class="px-6 py-4 whitespace-nowrap">
          <div class="text-sm font-bold text-white">${
            producto.nombre
          }</div>
          ${
            descuento
              ? `<span class="inline-flex items-center gap-1 text-xs text-amber-400 mt-1">
                  <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"></path></svg>
                  ${
                  descuento.tipo === "porcentaje"
                    ? `-${descuento.valor}%`
                    : `-$${descuento.valor.toFixed(2)}`
                }</span>`
              : ""
          }
        </td>
        <td class="px-6 py-4 whitespace-nowrap">
          <span class="px-2 py-1 text-xs font-medium rounded-lg bg-slate-800 text-slate-300 border border-slate-700">${producto.categoria}</span>
        </td>
        <td class="px-6 py-4 whitespace-nowrap">
          ${
            descuento
              ? `
          <div class="flex flex-col">
            <span class="text-xs text-slate-500 line-through">$${producto.precio.toFixed(
                2
            )}</span>
            <span class="text-sm font-bold text-emerald-400">$${precioConDescuento.toFixed(
                2
            )}</span>
          </div>
          `
              : `
          <div class="text-sm font-bold text-white">$${producto.precio.toFixed(
            2
          )}</div>
          `
          }
        </td>
        <td class="px-6 py-4 whitespace-nowrap">
          <span class="px-2 py-1 inline-flex text-xs leading-5 font-semibold rounded-lg border ${
            isDisponible
              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
              : "bg-red-500/10 text-red-400 border-red-500/20"
          }">
            ${isDisponible ? "Disponible" : "Agotado"}
          </span>
        </td>
        <td class="px-6 py-4">
          <div class="text-sm text-slate-400 max-w-xs truncate">${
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
