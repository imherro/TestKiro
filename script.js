(function () {
  'use strict';

  const currentEl = document.getElementById('current');
  const historyEl = document.getElementById('history');
  const keys = document.querySelector('.keys');

  const opSymbols = { '+': '+', '-': '−', '*': '×', '/': '÷' };

  const state = {
    current: '0',     // 当前正在输入的数字（字符串）
    previous: null,   // 上一个操作数（number）
    operator: null,   // 当前运算符
    justEvaluated: false, // 刚按过 = 的标记
  };

  function updateDisplay() {
    currentEl.textContent = formatNumberForDisplay(state.current);

    if (state.operator && state.previous !== null) {
      historyEl.textContent =
        formatNumberForDisplay(String(state.previous)) + ' ' + opSymbols[state.operator];
    } else {
      historyEl.textContent = '';
    }

    // 高亮当前运算符按钮
    document.querySelectorAll('.key.op').forEach(btn => {
      btn.classList.toggle(
        'active-op',
        !state.justEvaluated && btn.dataset.op === state.operator && state.current === '0'
      );
    });
  }

  function formatNumberForDisplay(str) {
    if (str === '' || str === '-' || str === '.') return str || '0';
    // 保留用户输入的小数点状态，只给整数部分加千分位
    const negative = str.startsWith('-');
    const unsigned = negative ? str.slice(1) : str;
    const [intPart, decPart] = unsigned.split('.');
    const intFormatted = Number(intPart).toLocaleString('en-US', {
      maximumFractionDigits: 0,
    });
    let result = intFormatted;
    if (str.includes('.')) {
      result += '.' + (decPart || '');
    }
    return (negative ? '-' : '') + result;
  }

  function inputNumber(n) {
    if (state.justEvaluated) {
      state.current = n;
      state.previous = null;
      state.operator = null;
      state.justEvaluated = false;
      return;
    }
    if (state.current === '0') {
      state.current = n;
    } else {
      if (state.current.replace('.', '').replace('-', '').length >= 14) return; // 长度限制
      state.current += n;
    }
  }

  function inputDecimal() {
    if (state.justEvaluated) {
      state.current = '0.';
      state.previous = null;
      state.operator = null;
      state.justEvaluated = false;
      return;
    }
    if (!state.current.includes('.')) {
      state.current = (state.current || '0') + '.';
    }
  }

  function chooseOperator(op) {
    state.justEvaluated = false;

    if (state.operator && state.previous !== null && state.current !== '') {
      const result = compute(state.previous, parseFloat(state.current), state.operator);
      if (result === null) return;
      state.previous = result;
      state.current = '0';
      state.operator = op;
      return;
    }

    state.previous = parseFloat(state.current);
    state.current = '0';
    state.operator = op;
  }

  function equals() {
    if (state.operator === null || state.previous === null) return;
    const result = compute(state.previous, parseFloat(state.current), state.operator);
    if (result === null) return;
    historyEl.textContent =
      formatNumberForDisplay(String(state.previous)) +
      ' ' +
      opSymbols[state.operator] +
      ' ' +
      formatNumberForDisplay(state.current) +
      ' =';
    state.current = trimNumber(result);
    state.previous = null;
    state.operator = null;
    state.justEvaluated = true;
    currentEl.textContent = formatNumberForDisplay(state.current);
    document.querySelectorAll('.key.op').forEach(b => b.classList.remove('active-op'));
  }

  function compute(a, b, op) {
    let r;
    switch (op) {
      case '+': r = a + b; break;
      case '-': r = a - b; break;
      case '*': r = a * b; break;
      case '/':
        if (b === 0) {
          flashError('不能除以 0');
          clearAll();
          return null;
        }
        r = a / b;
        break;
      default: return null;
    }
    if (!isFinite(r)) {
      flashError('错误');
      clearAll();
      return null;
    }
    return r;
  }

  function trimNumber(n) {
    // 避免浮点误差，限制小数位数
    const rounded = Math.round(n * 1e10) / 1e10;
    return String(rounded);
  }

  function clearAll() {
    state.current = '0';
    state.previous = null;
    state.operator = null;
    state.justEvaluated = false;
  }

  function backspace() {
    if (state.justEvaluated) {
      clearAll();
      return;
    }
    if (state.current.length <= 1 || (state.current.length === 2 && state.current.startsWith('-'))) {
      state.current = '0';
    } else {
      state.current = state.current.slice(0, -1);
    }
  }

  function percent() {
    const val = parseFloat(state.current);
    state.current = trimNumber(val / 100);
  }

  function flashError(msg) {
    currentEl.textContent = msg;
    historyEl.textContent = '';
  }

  // 点击事件委托
  keys.addEventListener('click', (e) => {
    const btn = e.target.closest('button.key');
    if (!btn) return;
    const { action, value, op } = btn.dataset;

    switch (action) {
      case 'number': inputNumber(value); break;
      case 'decimal': inputDecimal(); break;
      case 'operator': chooseOperator(op); break;
      case 'equals': equals(); return updateDisplay();
      case 'clear': clearAll(); break;
      case 'delete': backspace(); break;
      case 'percent': percent(); break;
    }
    updateDisplay();
  });

  // 键盘支持
  document.addEventListener('keydown', (e) => {
    const k = e.key;
    if (/^[0-9]$/.test(k)) { inputNumber(k); }
    else if (k === '.') { inputDecimal(); }
    else if (k === '+' || k === '-' || k === '*' || k === '/') { chooseOperator(k); }
    else if (k === 'Enter' || k === '=') { e.preventDefault(); equals(); return updateDisplay(); }
    else if (k === 'Backspace') { backspace(); }
    else if (k === 'Escape') { clearAll(); }
    else if (k === '%') { percent(); }
    else { return; }
    updateDisplay();
  });

  updateDisplay();
})();
