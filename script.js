const hasDOM = typeof document !== "undefined";

const DEFAULT_HISTORY = "Nova operacao";
const DEFAULT_STATUS = "Use os botoes ou o teclado";
const MAX_INPUT_LENGTH = 16;
const THEME_STORAGE_KEY = "smart-calculator-theme";
const THEME_COLOR_MAP = {
  dark: "#07111f",
  light: "#f6f9ff",
};
const OPERATOR_SYMBOLS = {
  "/": "/",
  "*": "x",
  "-": "-",
  "+": "+",
};

function formatOperator(operator) {
  return OPERATOR_SYMBOLS[operator] || operator;
}

class CalculatorCore {
  constructor() {
    this.reset();
  }

  reset() {
    this.displayValue = "0";
    this.historyValue = DEFAULT_HISTORY;
    this.statusMessage = DEFAULT_STATUS;
    this.statusTone = "idle";
    this.storedValue = null;
    this.operator = null;
    this.waitingForOperand = false;
    this.lastOperator = null;
    this.lastOperand = null;
    this.justEvaluated = false;
  }

  getState() {
    return {
      displayValue: this.displayValue,
      historyValue: this.historyValue,
      statusMessage: this.statusMessage,
      statusTone: this.statusTone,
      displaySize: this.getDisplaySize(),
    };
  }

  getDisplaySize() {
    const length = this.displayValue.length;

    if (length <= 7) {
      return "xl";
    }

    if (length <= 10) {
      return "lg";
    }

    if (length <= 13) {
      return "md";
    }

    return "sm";
  }

  setStatus(message = DEFAULT_STATUS, tone = "idle") {
    this.statusMessage = message;
    this.statusTone = tone;
  }

  setError(message, historyValue = this.historyValue) {
    this.displayValue = "Error";
    this.historyValue = historyValue;
    this.statusMessage = message;
    this.statusTone = "error";
    this.operator = null;
    this.storedValue = null;
    this.lastOperator = null;
    this.lastOperand = null;
    this.justEvaluated = false;
    this.waitingForOperand = false;
  }

  clearErrorIfNeeded() {
    if (this.statusTone !== "error" || this.displayValue !== "Error") {
      return;
    }

    this.reset();
  }

  startFreshEntryIfNeeded() {
    if (!this.justEvaluated || this.operator) {
      return;
    }

    this.displayValue = "0";
    this.historyValue = DEFAULT_HISTORY;
    this.statusMessage = DEFAULT_STATUS;
    this.statusTone = "idle";
    this.storedValue = null;
    this.lastOperator = null;
    this.lastOperand = null;
    this.justEvaluated = false;
  }

  formatNumber(value) {
    if (!Number.isFinite(value)) {
      throw new Error("Invalid result");
    }

    const rounded = Number(value.toFixed(12));
    let text = Object.is(rounded, -0) ? "0" : String(rounded);

    if (!text.includes("e") && text.length > MAX_INPUT_LENGTH) {
      text = rounded.toPrecision(10);
    }

    return text
      .replace(/(\.\d*?[1-9])0+$/u, "$1")
      .replace(/\.0+$/u, "")
      .replace(/(\.\d*?[1-9])0+e/u, "$1e")
      .replace(/\.0+e/u, "e");
  }

  performCalculation(left, right, operator) {
    if (operator === "/" && right === 0) {
      return { error: "Nao e possivel dividir por zero" };
    }

    switch (operator) {
      case "+":
        return { value: left + right };
      case "-":
        return { value: left - right };
      case "*":
        return { value: left * right };
      case "/":
        return { value: left / right };
      default:
        return { value: right };
    }
  }

  updatePendingHistory() {
    if (this.operator && this.storedValue !== null) {
      const rightSide = this.waitingForOperand ? "" : ` ${this.displayValue}`;
      this.historyValue = `${this.formatNumber(this.storedValue)} ${formatOperator(this.operator)}${rightSide}`.trim();
      return;
    }

    if (!this.justEvaluated) {
      this.historyValue = DEFAULT_HISTORY;
    }
  }

  inputDigit(digit) {
    this.clearErrorIfNeeded();
    this.startFreshEntryIfNeeded();

    if (this.waitingForOperand) {
      this.displayValue = digit;
      this.waitingForOperand = false;
    } else if (this.displayValue === "0") {
      this.displayValue = digit;
    } else if (this.displayValue === "-0") {
      this.displayValue = `-${digit}`;
    } else if (this.displayValue.length >= MAX_INPUT_LENGTH) {
      this.setStatus("Limite de digitos atingido", "warning");
      return;
    } else {
      this.displayValue += digit;
    }

    this.justEvaluated = false;
    this.setStatus();
    this.updatePendingHistory();
  }

  inputDecimal() {
    this.clearErrorIfNeeded();
    this.startFreshEntryIfNeeded();

    if (this.waitingForOperand) {
      this.displayValue = "0.";
      this.waitingForOperand = false;
    } else if (this.displayValue.includes(".")) {
      return;
    } else if (this.displayValue.length >= MAX_INPUT_LENGTH - 1) {
      this.setStatus("Limite de digitos atingido", "warning");
      return;
    } else {
      this.displayValue += ".";
    }

    this.justEvaluated = false;
    this.setStatus();
    this.updatePendingHistory();
  }

  backspace() {
    if (this.statusTone === "error") {
      this.reset();
      return;
    }

    if (this.waitingForOperand) {
      return;
    }

    const shortenedValue = this.displayValue.slice(0, -1);

    if (!shortenedValue || shortenedValue === "-") {
      this.displayValue = "0";
    } else {
      this.displayValue = shortenedValue;
    }

    this.justEvaluated = false;
    this.setStatus();
    this.updatePendingHistory();
  }

  clearAll() {
    this.reset();
  }

  toggleSign() {
    this.clearErrorIfNeeded();

    if (this.waitingForOperand) {
      this.displayValue = "-0";
      this.waitingForOperand = false;
    } else if (this.displayValue === "0") {
      return;
    } else if (this.displayValue === "-0") {
      this.displayValue = "0";
    } else if (this.displayValue.startsWith("-")) {
      this.displayValue = this.displayValue.slice(1);
    } else {
      this.displayValue = `-${this.displayValue}`;
    }

    this.justEvaluated = false;
    this.setStatus();
    this.updatePendingHistory();
  }

  inputPercent() {
    this.clearErrorIfNeeded();

    const currentValue = Number(this.displayValue);
    let percentValue = currentValue / 100;

    if (
      this.operator &&
      this.storedValue !== null &&
      !this.waitingForOperand &&
      (this.operator === "+" || this.operator === "-")
    ) {
      percentValue = (this.storedValue * currentValue) / 100;
    }

    this.displayValue = this.formatNumber(percentValue);
    this.waitingForOperand = false;
    this.justEvaluated = false;

    if (this.operator && this.storedValue !== null) {
      this.updatePendingHistory();
    } else {
      this.historyValue = `${this.formatNumber(currentValue)}%`;
    }

    this.setStatus("Porcentagem aplicada", "success");
  }

  handleOperator(nextOperator) {
    this.clearErrorIfNeeded();

    const inputValue = Number(this.displayValue);

    if (this.operator && this.waitingForOperand) {
      this.operator = nextOperator;
      this.historyValue = `${this.formatNumber(this.storedValue)} ${formatOperator(nextOperator)}`;
      this.setStatus("Operacao atualizada", "success");
      return;
    }

    if (this.operator && this.storedValue !== null) {
      const result = this.performCalculation(this.storedValue, inputValue, this.operator);

      if (result.error) {
        this.setError(
          result.error,
          `${this.formatNumber(this.storedValue)} ${formatOperator(this.operator)} ${this.formatNumber(inputValue)}`
        );
        return;
      }

      this.storedValue = result.value;
      this.displayValue = this.formatNumber(result.value);
    } else {
      this.storedValue = inputValue;
    }

    this.operator = nextOperator;
    this.waitingForOperand = true;
    this.lastOperator = null;
    this.lastOperand = null;
    this.justEvaluated = false;
    this.historyValue = `${this.formatNumber(this.storedValue)} ${formatOperator(nextOperator)}`;
    this.setStatus("Escolha o proximo numero");
  }

  calculate() {
    if (this.statusTone === "error") {
      this.reset();
      return;
    }

    if (this.operator && this.storedValue !== null) {
      const leftValue = this.storedValue;
      const rightValue = this.waitingForOperand ? (this.lastOperand ?? leftValue) : Number(this.displayValue);
      const result = this.performCalculation(leftValue, rightValue, this.operator);

      if (result.error) {
        this.setError(
          result.error,
          `${this.formatNumber(leftValue)} ${formatOperator(this.operator)} ${this.formatNumber(rightValue)}`
        );
        return;
      }

      this.historyValue = `${this.formatNumber(leftValue)} ${formatOperator(this.operator)} ${this.formatNumber(rightValue)} =`;
      this.displayValue = this.formatNumber(result.value);
      this.storedValue = result.value;
      this.lastOperator = this.operator;
      this.lastOperand = rightValue;
      this.operator = null;
      this.waitingForOperand = false;
      this.justEvaluated = true;
      this.setStatus("Resultado atualizado", "success");
      return;
    }

    if (this.lastOperator && this.lastOperand !== null) {
      const leftValue = Number(this.displayValue);
      const result = this.performCalculation(leftValue, this.lastOperand, this.lastOperator);

      if (result.error) {
        this.setError(
          result.error,
          `${this.formatNumber(leftValue)} ${formatOperator(this.lastOperator)} ${this.formatNumber(this.lastOperand)}`
        );
        return;
      }

      this.historyValue = `${this.formatNumber(leftValue)} ${formatOperator(this.lastOperator)} ${this.formatNumber(this.lastOperand)} =`;
      this.displayValue = this.formatNumber(result.value);
      this.storedValue = result.value;
      this.justEvaluated = true;
      this.setStatus("Resultado atualizado", "success");
      return;
    }

    this.historyValue = `${this.displayValue} =`;
    this.storedValue = Number(this.displayValue);
    this.justEvaluated = true;
    this.setStatus("Nada novo para calcular");
  }
}

async function copyTextToClipboard(text) {
  if (!hasDOM) {
    return false;
  }

  if (navigator.clipboard && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return true;
  }

  const helper = document.createElement("textarea");
  helper.value = text;
  helper.setAttribute("readonly", "");
  helper.style.position = "fixed";
  helper.style.opacity = "0";
  helper.style.pointerEvents = "none";
  document.body.appendChild(helper);
  helper.select();

  const copied = document.execCommand("copy");
  document.body.removeChild(helper);
  return copied;
}

if (hasDOM) {
  const calculatorElement = document.querySelector("[data-calculator]");
  const displayElement = document.querySelector("[data-display]");
  const historyElement = document.querySelector("[data-history]");
  const statusElement = document.querySelector("[data-status]");
  const keyContainer = document.querySelector(".keys");
  const copyButton = document.querySelector('[data-action="copy-result"]');
  const copyLabelElement = document.querySelector("[data-copy-label]");
  const themeToggleButton = document.querySelector('[data-action="toggle-theme"]');
  const themeLabelElement = document.querySelector("[data-theme-label]");
  const themeColorMeta = document.querySelector("[data-theme-color]");
  const calculator = new CalculatorCore();

  let errorPulseTimer = null;
  let transientStatus = null;
  let transientStatusTimer = null;
  let copyFeedbackTimer = null;
  let previousWasError = false;

  function getActiveTheme() {
    return document.documentElement.dataset.theme === "light" ? "light" : "dark";
  }

  function syncThemeColorMeta(theme) {
    if (themeColorMeta) {
      themeColorMeta.setAttribute("content", THEME_COLOR_MAP[theme] || THEME_COLOR_MAP.dark);
    }
  }

  function applyTheme(theme, persist = true) {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    syncThemeColorMeta(theme);

    if (persist) {
      try {
        localStorage.setItem(THEME_STORAGE_KEY, theme);
      } catch (error) {
        // Ignore storage issues and keep the theme in-memory.
      }
    }
  }

  function setTransientStatus(message, tone = "success", duration = 1400) {
    transientStatus = { message, tone };
    render();
    clearTimeout(transientStatusTimer);
    transientStatusTimer = window.setTimeout(() => {
      transientStatus = null;
      render();
    }, duration);
  }

  function setCopyFeedback(active) {
    copyButton.classList.toggle("is-copied", active);
    copyLabelElement.textContent = active ? "Copied" : "Copy";
    copyButton.setAttribute("aria-label", active ? "Resultado copiado" : "Copiar resultado atual");
  }

  function pulseError() {
    calculatorElement.classList.remove("is-error");
    void calculatorElement.offsetWidth;
    calculatorElement.classList.add("is-error");

    clearTimeout(errorPulseTimer);
    errorPulseTimer = window.setTimeout(() => {
      calculatorElement.classList.remove("is-error");
    }, 320);
  }

  function render() {
    const state = calculator.getState();
    const activeTone = transientStatus ? transientStatus.tone : state.statusTone;
    const activeStatus = transientStatus ? transientStatus.message : state.statusMessage;
    const currentTheme = getActiveTheme();

    displayElement.textContent = state.displayValue;
    displayElement.dataset.size = state.displaySize;
    historyElement.textContent = state.historyValue;
    statusElement.textContent = activeStatus;
    calculatorElement.dataset.tone = activeTone;
    themeLabelElement.textContent = currentTheme === "light" ? "Light" : "Dark";
    themeToggleButton.classList.toggle("is-active", currentTheme === "light");
    themeToggleButton.setAttribute("aria-pressed", currentTheme === "light" ? "true" : "false");

    if (state.statusTone === "error" && !previousWasError) {
      pulseError();
    }

    previousWasError = state.statusTone === "error";
  }

  function flashButton(button) {
    if (!button) {
      return;
    }

    button.classList.add("is-pressed");
    window.setTimeout(() => button.classList.remove("is-pressed"), 120);
  }

  function getButtonForKey(key) {
    if (/^[0-9]$/u.test(key)) {
      return document.querySelector(`[data-number="${key}"]`);
    }

    if (key === "." || key === ",") {
      return document.querySelector('[data-number="."]');
    }

    if (["+", "-", "*", "/"].includes(key)) {
      return document.querySelector(`[data-operator="${key}"]`);
    }

    if (key === "Enter" || key === "=") {
      return document.querySelector('[data-action="equals"]');
    }

    if (key === "Backspace") {
      return document.querySelector('[data-action="backspace"]');
    }

    if (key === "Escape" || key === "Delete" || key.toLowerCase() === "c") {
      return document.querySelector('[data-action="clear"]');
    }

    if (key === "%") {
      return document.querySelector('[data-action="percent"]');
    }

    if (key === "F9") {
      return document.querySelector('[data-action="toggle-sign"]');
    }

    return null;
  }

  async function handleCopyResult() {
    const { displayValue } = calculator.getState();

    if (displayValue === "Error") {
      setTransientStatus("Nada valido para copiar", "warning");
      return;
    }

    try {
      const copied = await copyTextToClipboard(displayValue);

      if (!copied) {
        setTransientStatus("Nao foi possivel copiar", "warning");
        return;
      }

      setCopyFeedback(true);
      clearTimeout(copyFeedbackTimer);
      copyFeedbackTimer = window.setTimeout(() => setCopyFeedback(false), 1200);
      setTransientStatus("Resultado copiado", "success");
    } catch (error) {
      setTransientStatus("Nao foi possivel copiar", "warning");
    }
  }

  function handleThemeToggle() {
    const nextTheme = getActiveTheme() === "dark" ? "light" : "dark";
    applyTheme(nextTheme, true);
    setTransientStatus(nextTheme === "light" ? "Tema claro ativado" : "Tema escuro ativado", "success");
  }

  function handleAction(action) {
    switch (action) {
      case "clear":
        calculator.clearAll();
        break;
      case "backspace":
        calculator.backspace();
        break;
      case "percent":
        calculator.inputPercent();
        break;
      case "toggle-sign":
        calculator.toggleSign();
        break;
      case "equals":
        calculator.calculate();
        break;
      default:
        break;
    }

    render();
  }

  applyTheme(getActiveTheme(), false);
  setCopyFeedback(false);

  keyContainer.addEventListener("click", (event) => {
    const button = event.target.closest(".key");

    if (!button) {
      return;
    }

    if (button.dataset.number) {
      if (button.dataset.number === ".") {
        calculator.inputDecimal();
      } else {
        calculator.inputDigit(button.dataset.number);
      }
      render();
      return;
    }

    if (button.dataset.operator) {
      calculator.handleOperator(button.dataset.operator);
      render();
      return;
    }

    handleAction(button.dataset.action);
  });

  copyButton.addEventListener("click", () => {
    handleCopyResult();
  });

  themeToggleButton.addEventListener("click", () => {
    handleThemeToggle();
  });

  document.addEventListener("keydown", (event) => {
    const { key } = event;

    if ((event.ctrlKey || event.metaKey) && key.toLowerCase() === "c") {
      event.preventDefault();
      handleCopyResult();
      return;
    }

    const button = getButtonForKey(key);

    if (!button) {
      return;
    }

    if (key === "Enter" || key === "=" || key === "Backspace") {
      event.preventDefault();
    }

    if (key === "Escape" || key === "Delete") {
      event.preventDefault();
    }

    flashButton(button);

    if (/^[0-9]$/u.test(key)) {
      calculator.inputDigit(key);
      render();
      return;
    }

    if (key === "." || key === ",") {
      calculator.inputDecimal();
      render();
      return;
    }

    if (["+", "-", "*", "/"].includes(key)) {
      calculator.handleOperator(key);
      render();
      return;
    }

    if (key === "Enter" || key === "=") {
      calculator.calculate();
      render();
      return;
    }

    if (key === "Backspace") {
      calculator.backspace();
      render();
      return;
    }

    if (key === "Escape" || key === "Delete" || key.toLowerCase() === "c") {
      calculator.clearAll();
      render();
      return;
    }

    if (key === "%") {
      calculator.inputPercent();
      render();
      return;
    }

    if (key === "F9") {
      calculator.toggleSign();
      render();
    }
  });

  render();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    CalculatorCore,
    copyTextToClipboard,
    formatOperator,
  };
}
