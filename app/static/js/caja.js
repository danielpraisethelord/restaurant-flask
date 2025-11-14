/**
 * Módulo de Caja
 * Maneja la inicialización y cierre de caja
 */
class CajaModule {
  constructor(apiClient) {
    this.api = apiClient;
    this.cierreCajaData = null;
    this.cierreCajaEsLogout = false;
  }

  /**
   * Abre el modal de cierre de caja
   */
  async abrirCierreCaja(esLogout = false) {
    this.cierreCajaEsLogout = esLogout;

    try {
      const data = await this.api.getCierreCaja();
      if (!data.success) {
        alert(data.message || "Error al obtener datos de cierre de caja");
        return;
      }

      this.cierreCajaData = data;
      this.renderCierreCaja(data);
      this.mostrarModal();

      // Configurar botón según el contexto
      this.configurarBotonCierre();
    } catch (error) {
      alert(error.message || "Error al obtener datos de cierre de caja");
    }
  }

  /**
   * Renderiza los datos del cierre de caja
   */
  renderCierreCaja(data) {
    const cajaInicio = document.getElementById("cajaInicio");
    const cajaFinal = document.getElementById("cajaFinal");
    const tbody = document.getElementById("tablaOrdenesCaja");

    if (cajaInicio) cajaInicio.textContent = data.monto_inicial.toFixed(2);
    if (cajaFinal) cajaFinal.textContent = data.monto_final.toFixed(2);

    if (tbody) {
      tbody.innerHTML = data.ordenes
        .map(
          (o, idx) => `
        <tr>
          <td class="px-2 py-1">${idx + 1}</td>
          <td class="px-2 py-1">$${(o.total || 0).toFixed(2)}</td>
          <td class="px-2 py-1">${this.formatFecha(o.fecha)}</td>
        </tr>
      `
        )
        .join("");
    }
  }

  /**
   * Formatea la fecha para mostrar
   */
  formatFecha(fecha) {
    if (!fecha) return "";
    const parts = fecha.split("T");
    return parts[0] + " " + (parts[1] || "");
  }

  /**
   * Muestra el modal de cierre de caja
   */
  mostrarModal() {
    const modal = document.getElementById("modalCierreCaja");
    if (modal) modal.classList.remove("hidden");
  }

  /**
   * Cierra el modal de cierre de caja
   */
  cerrarModalCierreCaja() {
    const modal = document.getElementById("modalCierreCaja");
    if (modal) modal.classList.add("hidden");
    this.cierreCajaData = null;
    this.cierreCajaEsLogout = false;
  }

  /**
   * Configura el botón de confirmar según el contexto
   */
  configurarBotonCierre() {
    const btn = document.querySelector(
      "#modalCierreCaja button[onclick*='confirmarCierreCaja']"
    );
    if (!btn) return;

    // Remover el atributo onclick para evitar conflictos
    btn.removeAttribute("onclick");

    if (this.cierreCajaEsLogout) {
      btn.textContent = "Confirmar cierre y salir";
      btn.onclick = async (e) => {
        e.preventDefault();
        await this.confirmarCierreCajaYSalir();
      };
    } else {
      btn.textContent = "Confirmar cierre";
      btn.onclick = async (e) => {
        e.preventDefault();
        await this.confirmarCierreCaja();
      };
    }
  }

  /**
   * Confirma el cierre de caja
   */
  async confirmarCierreCaja() {
    if (!this.cierreCajaData) return;

    try {
      const data = await this.api.createCierreCaja(
        this.cierreCajaData.monto_inicial,
        this.cierreCajaData.monto_final,
        this.cierreCajaData.ordenes
      );

      if (data.success) {
        alert("Cierre de caja guardado correctamente");
        this.cerrarModalCierreCaja();
        window.location.reload();
      } else {
        alert(data.message || "Error al guardar cierre de caja");
      }
    } catch (error) {
      alert(error.message || "Error al guardar cierre de caja");
    }
  }

  /**
   * Confirma el cierre de caja y cierra sesión
   */
  async confirmarCierreCajaYSalir() {
    if (!this.cierreCajaData) return;

    try {
      // Primero hacer el cierre de caja
      const data = await this.api.createCierreCaja(
        this.cierreCajaData.monto_inicial,
        this.cierreCajaData.monto_final,
        this.cierreCajaData.ordenes
      );

      if (data.success) {
        alert("Cierre de caja guardado correctamente. Cerrando sesión...");
        this.cerrarModalCierreCaja();

        // Luego cerrar sesión
        try {
          await this.api.logout();
        } catch (error) {
          console.error("Error al cerrar sesión:", error);
        }

        // Redirigir al login
        window.location.href = "/";
      } else {
        alert(data.message || "Error al guardar cierre de caja");
      }
    } catch (error) {
      alert(error.message || "Error al guardar cierre de caja");
    }
  }

  /**
   * Logout con cierre de caja
   */
  async logout() {
    await this.abrirCierreCaja(true);
  }
}
