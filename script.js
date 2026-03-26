const hasDOM = typeof document !== "undefined";
const display = hasDOM ? document.querySelector("[data-display]") : null;
const numberButtons = hasDOM ? document.querySelectorAll("[data-number]") : [];
const operatorButtons = hasDOM ? document.querySelectorAll("[data-operator]") : [];
const actionButtons = hasDOM ? document.querySelectorAll("[data-action]") : [];

const operators = new Set(["+", "-", "*", "/"]);

let expression = "0";
let resetOnNextEntry = false;

function updateDisplay() {
  if (!display) {
    return;
  }

  display.value = expression;
}

function setExpression(nextExpression) {
  expression = nextExpression;
  updateDisplay();
}

function isLastCharOperator(value) {
  return operators.has(value.slice(-1));
}

function clearAll() {
  resetOnNextEntry = false;
  setExpression("0");
}

function backspace() {
  if (expression === "Error" || resetOnNextEntry) {
    clearAll();
    return;
  }

  const shortened = expression.slice(0, -1);
  if (!shortened || shortened === "-") {
    setExpression("0");
    return;
  }

  setExpression(shortened);
}

function appendNumber(value) {
  if (expression === "Error") {
    expression = "0";
  }

  if (resetOnNextEntry) {
    expression = "0";
    resetOnNextEntry = false;
  }

  if (value === ".") {
    const lastChunk = expression.split(/[+\-*/]/).pop() || "";

    if (lastChunk.includes(".")) {
      return;
    }

    if (isLastCharOperator(expression)) {
      setExpression(`${expression}0.`);
      return;
    }

    if (expression === "0") {
      setExpression("0.");
      return;
    }
  }

  setExpression(expression === "0" ? value : `${expression}${value}`);
}

function appendOperator(operator) {
  if (expression === "Error") {
    expression = "0";
  }

  if (expression === "0" && operator === "-") {
    setExpression("-");
    return;
  }

  if (isLastCharOperator(expression)) {
    setExpression(`${expression.slice(0, -1)}${operator}`);
    resetOnNextEntry = false;
    return;
  }

  setExpression(`${expression}${operator}`);
  resetOnNextEntry = false;
}

function evaluateExpression(rawExpression) {
  const sanitized = rawExpression.replace(/\s+/g, "");

  if (!sanitized || !/^[0-9+\-*/.]+$/.test(sanitized)) {
    throw new Error("Invalid expression");
  }

  const value = Function(`"use strict"; return (${sanitized});`)();

  if (!Number.isFinite(value)) {
    throw new Error("Invalid result");
  }

  return Number(value.toFixed(12));
}

function calculate() {
  if (expression === "Error") {
    clearAll();
    return;
  }

  let input = expression;

  if (isLastCharOperator(input)) {
    input = input.slice(0, -1);
  }

  if (!input || input === "-") {
    clearAll();
    return;
  }

  try {
    const result = evaluateExpression(input);
    setExpression(String(result));
  } catch (error) {
    setExpression("Error");
  }

  resetOnNextEntry = true;
}

function handleAction(action) {
  if (action === "clear") {
    clearAll();
    return;
  }

  if (action === "backspace") {
    backspace();
    return;
  }

  if (action === "equals") {
    calculate();
  }
}

if (hasDOM) {
  numberButtons.forEach((button) => {
    button.addEventListener("click", () => appendNumber(button.dataset.number));
  });

  operatorButtons.forEach((button) => {
    button.addEventListener("click", () => appendOperator(button.dataset.operator));
  });

  actionButtons.forEach((button) => {
    button.addEventListener("click", () => handleAction(button.dataset.action));
  });

  document.addEventListener("keydown", (event) => {
    const { key } = event;

    if (/^[0-9]$/.test(key)) {
      appendNumber(key);
      return;
    }

    if (key === ".") {
      appendNumber(key);
      return;
    }

    if (operators.has(key)) {
      appendOperator(key);
      return;
    }

    if (key === "Enter" || key === "=") {
      event.preventDefault();
      calculate();
      return;
    }

    if (key === "Backspace") {
      event.preventDefault();
      backspace();
      return;
    }

    if (key === "Escape" || key.toLowerCase() === "c") {
      clearAll();
    }
  });

  updateDisplay();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { evaluateExpression };
}
