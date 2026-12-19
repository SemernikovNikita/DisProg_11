const sizeInput = document.getElementById('size');
const matrixContainer = document.getElementById('matrix-container');
const outputDiv = document.getElementById('output');
const showStepsCheckbox = document.getElementById('show-steps');

sizeInput.addEventListener('keydown', (e) => {
    if (e.key === '-' || e.key === '+' || e.key === 'e' || e.key === 'E') {
        e.preventDefault();
    }
});

document.getElementById('btn-create').addEventListener('click', () => {
    const n = parseInt(sizeInput.value, 10);
    if (isNaN(n) || n < 2 || n > 15) {
        alert('Введите размер матрицы от 2 до 15.');
        return;
    }
    renderInputMatrix(n);
    outputDiv.innerHTML = '';
});

document.getElementById('btn-solve').addEventListener('click', () => {
    const orig = readInputMatrix();
    if (!orig) return;
    solveMack(orig);
});

function renderInputMatrix(n, data = null) {
    const table = document.createElement('table');
    table.className = 'input-table';

    for (let i = 0; i < n; i++) {
        const tr = document.createElement('tr');
        for (let j = 0; j < n; j++) {
            const td = document.createElement('td');
            const input = document.createElement('input');
            input.type = 'number';
            input.min = '0';
            input.step = 'any';
            input.dataset.row = i;
            input.dataset.col = j;
            input.value = data ? data[i][j] : 0;

            input.addEventListener('keydown', (e) => {
                if (e.key === '-' || e.key === 'e' || e.key === 'E') {
                    e.preventDefault();
                }
            });

            input.addEventListener('input', () => {
                const v = parseFloat(input.value);
                if (!isNaN(v) && v < 0) {
                    input.value = Math.abs(v);
                }
            });

            input.addEventListener('paste', () => {
                setTimeout(() => {
                    const v = parseFloat(input.value);
                    if (!isNaN(v) && v < 0) {
                        input.value = Math.abs(v);
                    }
                }, 0);
            });

            td.appendChild(input);
            tr.appendChild(td);
        }
        table.appendChild(tr);
    }

    matrixContainer.innerHTML = '';
    matrixContainer.appendChild(table);
}

function readInputMatrix() {
    const n = parseInt(sizeInput.value, 10);
    const inputs = matrixContainer.querySelectorAll('input');
    if (inputs.length !== n * n) {
        alert('Сначала создайте таблицу нужного размера.');
        return null;
    }

    const matrix = Array.from({ length: n }, () => Array(n).fill(0));
    for (const input of inputs) {
        const raw = input.value.trim();
        const val = Number(raw);
        if (raw === '' || !Number.isFinite(val) || val < 0) {
            alert('Все ячейки должны содержать неотрицательные числа.');
            input.value = '0';
            input.focus();
            return null;
        }
        matrix[input.dataset.row][input.dataset.col] = val;
    }
    return matrix;
}

function formatNum(x) {
    return Number.isInteger(x) ? String(x) : x.toFixed(2).replace(/\.?0+$/, '');
}

function renderStepTable(title, mat, underlinedCol, primed, plusCols, sideInfo = null) {
    const n = mat.length;
    const block = document.createElement('div');
    block.className = 'step-block';

    const titleEl = document.createElement('div');
    titleEl.className = 'step-title';
    titleEl.textContent = title;
    block.appendChild(titleEl);

    const table = document.createElement('table');
    table.className = 'step-table';

    const headerRow = document.createElement('tr');
    for (let j = 0; j < n; j++) {
        const th = document.createElement('th');
        th.className = 'plus-cell';
        th.textContent = plusCols.has(j) ? '+' : '';
        headerRow.appendChild(th);
    }
    if (sideInfo) {
        const thA = document.createElement('th');
        thA.className = 'plus-cell side-header';
        thA.textContent = 'aᵢ';
        headerRow.appendChild(thA);

        const thD = document.createElement('th');
        thD.className = 'plus-cell';
        thD.textContent = 'aᵢ − bᵢ';
        headerRow.appendChild(thD);
    }
    table.appendChild(headerRow);

    for (let i = 0; i < n; i++) {
        const tr = document.createElement('tr');
        for (let j = 0; j < n; j++) {
            const td = document.createElement('td');
            const isPrimed = primed[i][j];
            const isUnder = underlinedCol[i] === j;

            let text = formatNum(mat[i][j]);
            if (isPrimed) text += "'";
            td.textContent = text;
            if (isUnder) td.classList.add('underlined');

            tr.appendChild(td);
        }

        if (sideInfo) {
            const tdA = document.createElement('td');
            tdA.className = 'side-cell';
            tdA.textContent = sideInfo[i] !== null ? formatNum(sideInfo[i].a) : '';
            tr.appendChild(tdA);

            const tdD = document.createElement('td');
            tdD.textContent = sideInfo[i] !== null ? formatNum(sideInfo[i].diff) : '';
            tr.appendChild(tdD);
        }

        table.appendChild(tr);
    }

    block.appendChild(table);
    outputDiv.appendChild(block);
}

function initialUnderline(mat) {
    const n = mat.length;
    const underlinedCol = Array(n).fill(-1);
    const colCount = Array(n).fill(0);
    const rowMins = [];

    for (let i = 0; i < n; i++) {
        const minVal = Math.min(...mat[i]);
        const cols = [];
        for (let j = 0; j < n; j++) {
            if (Math.abs(mat[i][j] - minVal) < 1e-9) cols.push(j);
        }
        rowMins.push(cols);
    }

    for (let i = 0; i < n; i++) {
        if (rowMins[i].length === 1) {
            const c = rowMins[i][0];
            underlinedCol[i] = c;
            colCount[c]++;
        }
    }
    
    for (let i = 0; i < n; i++) {
        if (underlinedCol[i] === -1) {
            let bestCol = rowMins[i][0];
            for (const c of rowMins[i]) {
                if (colCount[c] < colCount[bestCol]) {
                    bestCol = c;
                }
            }
            underlinedCol[i] = bestCol;
            colCount[bestCol]++;
        }
    }

    return underlinedCol;
}

function getColumnCounts(underlinedCol, n) {
    const counts = Array(n).fill(0);
    for (let i = 0; i < n; i++) {
        if (underlinedCol[i] !== -1) counts[underlinedCol[i]]++;
    }
    return counts;
}

function isSolved(underlinedCol, n) {
    const counts = getColumnCounts(underlinedCol, n);
    return counts.every(c => c === 1);
}

function solveMack(orig) {
    if (orig.some(row => row.some(v => typeof v !== 'number' || !Number.isFinite(v) || v < 0))) {
        alert('Отрицательные числа не допускаются.');
        return;
    }

    outputDiv.innerHTML = '';
    const n = orig.length;
    const mat = orig.map(row => [...row]);
    const showSteps = showStepsCheckbox.checked;

    const underlinedCol = initialUnderline(mat);
    let primed = Array.from({ length: n }, () => Array(n).fill(false));
    let plusCols = new Set();

    if (showSteps) {
        renderStepTable('Предварительный этап (поиск минимумов в строках)', mat, underlinedCol, primed, plusCols);
    }

    let maxIter = 500;
    while (!isSolved(underlinedCol, n) && maxIter-- > 0) {
        plusCols = new Set();
        const colCounts = getColumnCounts(underlinedCol, n);
        for (let j = 0; j < n; j++) {
            if (colCounts[j] > 1) plusCols.add(j);
        }

        let targetCol = -1;

        while (targetCol === -1 && maxIter-- > 0) {let theta = Infinity;
            const sideInfo = Array(n).fill(null);
            const candidates = [];

            for (let i = 0; i < n; i++) {
                const uCol = underlinedCol[i];
                if (plusCols.has(uCol)) {
                    const b = mat[i][uCol];
                    let a = Infinity;
                    for (let j = 0; j < n; j++) {
                        if (!plusCols.has(j) && mat[i][j] < a) {
                            a = mat[i][j];
                        }
                    }
                    const diff = a - b;
                    sideInfo[i] = { a, diff };
                    if (diff < theta - 1e-9) {
                        theta = diff;
                    }
                    candidates.push({ row: i, a, diff });
                }
            }

            if (showSteps) {
                renderStepTable(`Шаги 1–2 (θ = ${formatNum(theta)})`, mat, underlinedCol, primed, plusCols, sideInfo);
            }

            for (const j of plusCols) {
                for (let i = 0; i < n; i++) {
                    mat[i][j] += theta;
                }
            }

            for (const cand of candidates) {
                if (Math.abs(cand.diff - theta) < 1e-9) {
                    const r = cand.row;
                    for (let j = 0; j < n; j++) {
                        if (!plusCols.has(j) && Math.abs(mat[r][j] - cand.a) < 1e-9) {
                            primed[r][j] = true;
                        }
                    }
                }
            }

            if (showSteps) {
                renderStepTable('Шаг 3 (прибавление θ и расстановка штрихов)', mat, underlinedCol, primed, plusCols);
            }

            const currentColCounts = getColumnCounts(underlinedCol, n);
            for (let j = 0; j < n; j++) {
                let hasPrime = false;
                for (let i = 0; i < n; i++) {
                    if (primed[i][j]) {
                        hasPrime = true;
                        break;
                    }
                }
                if (hasPrime) {
                    if (currentColCounts[j] === 0) {
                        targetCol = j;
                        break;
                    } else {
                        plusCols.add(j);
                    }
                }
            }
        }

        let D = targetCol;
        while (D !== -1 && maxIter-- > 0) {
            let primeRow = -1;
            for (let i = 0; i < n; i++) {
                if (primed[i][D]) {
                    primeRow = i;
                    break;
                }
            }
            if (primeRow === -1) break;

            const oldCol = underlinedCol[primeRow];
            underlinedCol[primeRow] = D;
            primed[primeRow][D] = false;

            const countsAfter = getColumnCounts(underlinedCol, n);
            if (oldCol !== -1 && countsAfter[oldCol] === 0) {
                D = oldCol;
            } else {
                D = -1;
            }
        }

        primed = Array.from({ length: n }, () => Array(n).fill(false));
        plusCols = new Set();

        if (showSteps) {
            renderStepTable('Шаги 5–7 (обновление подчёркиваний)', mat, underlinedCol, primed, plusCols);
        }
    }

    let totalCost = 0;
    const assignments = [];
    for (let i = 0; i < n; i++) {
        const j = underlinedCol[i];
        const cost = orig[i][j];
        totalCost += cost;
        assignments.push(`${i + 1} → ${j + 1} (${formatNum(cost)})`);
    }

    const resBox = document.createElement('div');
    resBox.className = 'result-box';
    resBox.innerHTML =
        `<strong>Оптимальный план назначения:</strong><br>` +
        assignments.join(', ') +
        `<br><strong>Суммарное время f = ${formatNum(totalCost)}</strong>`;
    outputDiv.appendChild(resBox);
}

renderInputMatrix(parseInt(sizeInput.value, 10));
