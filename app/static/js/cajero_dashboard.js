const apiClient = new APIClient();

document.addEventListener("DOMContentLoaded", async () => {
  await cargarDatosEmpleado();
  await cargarEstadoCaja();
});

/**
 * Carga los datos del empleado actual
 */
async function cargarDatosEmpleado() {
  try {
    const response = await apiClient.get("/current-user");
    if (response.success) {
      document.getElementById("empleadoNombre").textContent =
        response.empleado.nombre;
    }
  } catch (error) {
    console.error("Error al cargar datos del empleado:", error);
  }
}

/**
 * Carga el estado actual de la caja (simulado o real si existe endpoint)
 */
async function cargarEstadoCaja() {
  // TODO: Implementar endpoint real para obtener estado de caja
  // Por ahora simulamos o dejamos placeholders
  
  // Ejemplo de cómo sería con endpoint real:
  /*
  try {
      const response = await apiClient.get('/caja/estado');
      if (response.success) {
          document.getElementById('ventasRealizadas').textContent = response.ventas_count;
          document.getElementById('totalEfectivo').textContent = `$${response.total_efectivo.toFixed(2)}`;
          document.getElementById('horaInicio').textContent = new Date(response.hora_inicio).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'});
      }
  } catch (error) {
      console.error('Error al cargar estado de caja:', error);
  }
  */
}
