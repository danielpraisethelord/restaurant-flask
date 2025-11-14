/**
 * APIClient - Cliente centralizado para comunicación con el backend
 * Maneja todas las llamadas HTTP, errores y parseo de respuestas
 */
class APIClient {
  constructor(baseURL = "/api") {
    this.baseURL = baseURL;
  }

  /**
   * Método privado para realizar peticiones HTTP
   */
  async _request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const config = {
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || `Error ${response.status}: ${response.statusText}`
        );
      }

      return data;
    } catch (error) {
      console.error(`API Error [${endpoint}]:`, error);
      throw error;
    }
  }

  /**
   * Petición GET
   */
  async get(endpoint, params = {}) {
    const queryString = new URLSearchParams(params).toString();
    const fullEndpoint = queryString ? `${endpoint}?${queryString}` : endpoint;
    return this._request(fullEndpoint, { method: "GET" });
  }

  /**
   * Petición POST
   */
  async post(endpoint, body = {}) {
    return this._request(endpoint, {
      method: "POST",
      body: JSON.stringify(body),
    });
  }

  /**
   * Petición PUT
   */
  async put(endpoint, body = {}) {
    return this._request(endpoint, {
      method: "PUT",
      body: JSON.stringify(body),
    });
  }

  /**
   * Petición DELETE
   */
  async delete(endpoint) {
    return this._request(endpoint, { method: "DELETE" });
  }

  // ===== Métodos específicos para el API del restaurant =====

  // --- Empleados ---
  async validateCode(codigo) {
    return this.post("/validate-code", { codigo });
  }

  async getCurrentUser() {
    return this.get("/current-user");
  }

  async logout() {
    return this.post("/logout");
  }

  // --- Productos ---
  async getProductos(categoria = null) {
    const params = categoria && categoria !== "Todos" ? { categoria } : {};
    return this.get("/productos", params);
  }

  async getCategorias() {
    return this.get("/categorias");
  }

  async createProducto(productoData) {
    return this.post("/productos", productoData);
  }

  // --- Caja ---
  async initCaja(amount) {
    return this.post("/init-caja", { amount });
  }

  // --- Órdenes ---
  async createOrden(productos) {
    return this.post("/ordenes", { productos });
  }

  async getOrdenes() {
    return this.get("/ordenes");
  }

  async pagarOrden(idx, pago) {
    return this.post(`/ordenes/${idx}/pagar`, { pago });
  }

  // --- Cierre de caja ---
  async getCierreCaja() {
    return this.get("/cierre-caja");
  }

  async createCierreCaja(montoInicial, montoFinal, ordenes) {
    return this.post("/cierre-caja", {
      monto_inicial: montoInicial,
      monto_final: montoFinal,
      ordenes: ordenes,
    });
  }
}

// Exportar instancia única
const apiClient = new APIClient();
