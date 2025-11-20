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
      if (data.ordenes.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="3" class="px-4 py-8 text-center text-slate-500">
                    <p>No hay órdenes registradas en este turno</p>
                </td>
            </tr>
        `;
      } else {
        tbody.innerHTML = data.ordenes
          .map(
            (o, idx) => `
          <tr class="hover:bg-slate-800/30 transition-colors">
            <td class="px-4 py-3 text-slate-300">#${idx + 1}</td>
            <td class="px-4 py-3 font-medium text-emerald-400">$${(
              o.total || 0
            ).toFixed(2)}</td>
            <td class="px-4 py-3 text-slate-400 text-xs">${this.formatFecha(
              o.fecha
            )}</td>
          </tr>
        `
          )
          .join("");
      }
    }
  }

  /**
   * Formatea la fecha para mostrar
   */
  formatFecha(fecha) {
    if (!fecha) return "";
    const date = new Date(fecha);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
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

    // Reset classes
    btn.className =
      "px-4 py-2 rounded-xl text-white transition-colors shadow-lg font-bold flex items-center gap-2";

    if (this.cierreCajaEsLogout) {
      btn.innerHTML = `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg> Confirmar y Salir`;
      btn.classList.add("bg-red-600", "hover:bg-red-500", "shadow-red-500/20");
      btn.onclick = async (e) => {
        e.preventDefault();
        await this.confirmarCierreCajaYSalir();
      };
    } else {
      btn.innerHTML = `<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7"></path></svg> Confirmar Cierre`;
      btn.classList.add(
        "bg-purple-600",
        "hover:bg-purple-500",
        "shadow-purple-500/20"
      );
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
    // Solo abre el modal, el cierre de sesión se hace después de confirmar
    await this.abrirCierreCaja(true);
  }
}
