// apiClient is already declared in apiClient.js
// const apiClient = new APIClient();
let currentAmount = "0";

document.addEventListener("DOMContentLoaded", () => {
  updateDisplay();
});

function formatAmountForDisplay(value) {
  const num = parseFloat(value) || 0;
  return num.toFixed(2);
}

window.addDigit = (digit) => {
  let rawValue = currentAmount.toString().replace(/[^\d.]/g, "");

  if ((rawValue === "0" || rawValue === "") && digit !== ".") {
    currentAmount = digit;
  } else {
    if (digit === "." && rawValue.includes(".")) return;

    if (rawValue.includes(".")) {
      const parts = rawValue.split(".");
      if (parts[1] && parts[1].length >= 2) return;
    }
    currentAmount = rawValue + digit;
  }
  updateDisplay();
};

window.deleteDigit = () => {
  let rawValue = currentAmount.toString().replace(/[^\d.]/g, "");
  currentAmount = rawValue.length > 1 ? rawValue.slice(0, -1) : "0";
  updateDisplay();
};

window.clearAmount = () => {
  currentAmount = "0";
  updateDisplay();
  hideMessages();
};

function updateDisplay() {
  const displayValue = formatAmountForDisplay(currentAmount);
  const inputElement = document.getElementById("amountDisplay");
  if (inputElement) {
    inputElement.value = displayValue;
  }
}

function hideMessages() {
  document.getElementById("errorMessage").classList.add("hidden");
  document.getElementById("successMessage").classList.add("hidden");
}

function showError(message) {
  const errorDiv = document.getElementById("errorMessage");
  const errorText = document.getElementById("errorText");
  errorText.textContent = message;
  errorDiv.classList.remove("hidden");
  document.getElementById("successMessage").classList.add("hidden");
}

function showSuccess(message) {
  const successDiv = document.getElementById("successMessage");
  const successText = document.getElementById("successText");
  successText.textContent = message;
  successDiv.classList.remove("hidden");
  document.getElementById("errorMessage").classList.add("hidden");
}

window.cancel = () => {
  if (confirm("¿Desea cancelar el inicio de caja?")) {
    window.location.href = "/dashboard";
  }
};

window.confirmAmount = async () => {
  const amount = parseFloat(currentAmount);

  if (amount < 0) {
    showError("El monto debe ser mayor o igual a 0");
    return;
  }

  document.getElementById("loadingSpinner").classList.remove("hidden");
  document.getElementById("confirmBtn").disabled = true;
  hideMessages();

  try {
    const response = await apiClient.post("/init-caja", { amount: amount });

    if (response.success) {
      showSuccess(`Caja inicializada con $${amount.toFixed(2)}`);
      setTimeout(() => {
        window.location.href = "/dashboard"; // Redirigir al dashboard principal (que carga el POS para cajeros)
      }, 1500);
    } else {
      showError(response.message || "Error al inicializar la caja");
    }
  } catch (error) {
    console.error("Error:", error);
    showError(error.message || "Error de conexión. Intente nuevamente.");
  } finally {
    // Solo ocultar si hubo error, si fue éxito se redirige
    if (document.getElementById("successMessage").classList.contains("hidden")) {
        document.getElementById("loadingSpinner").classList.add("hidden");
        document.getElementById("confirmBtn").disabled = false;
    }
  }
};
