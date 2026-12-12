// A small dense simplex solver for the linear programs on the Speculate page (see credences.js):
// a few dozen variables and constraints, so a full tableau is fine. Two phases, with Bland's
// rule so it can't cycle.

const EPSILON = 1e-9;

// Maximises objective · x subject to x ≥ 0 and `constraints`, each
// {coefficients, relation: "<=" | ">=" | "=", rhs}. Returns {status: "optimal", value, x},
// {status: "infeasible"} or {status: "unbounded"}.
export function solveLP(objective, constraints) {
  const tableau = initialTableau(objective.length, constraints);
  const { columns, artificial } = tableau;

  // phase 1: maximise minus the sum of the artificial variables, which is 0 iff the constraints can hold
  const phase1 = columns.map((_, j) => (artificial[j] ? -1 : 0));
  if (optimise(tableau, phase1, () => true) === "unbounded" || objectiveValue(tableau, phase1) < -EPSILON) {
    return { status: "infeasible" };
  }
  driveOutArtificials(tableau);

  const phase2 = columns.map((_, j) => (j < objective.length ? objective[j] : 0));
  if (optimise(tableau, phase2, (j) => !artificial[j]) === "unbounded") return { status: "unbounded" };
  const x = objective.map((_, j) => valueOf(tableau, j));
  return { status: "optimal", value: objectiveValue(tableau, phase2), x };
}

// The tableau of `constraints` over `variableCount` variables, with each rhs made non-negative,
// a slack for each ≤, a surplus and an artificial for each ≥, and an artificial for each =.
// rows[i] is a row's coefficients followed by its rhs; basis[i] the column basic in it.
function initialTableau(variableCount, constraints) {
  const normalised = constraints.map(({ coefficients, relation, rhs }) =>
    rhs >= 0 ? { coefficients, relation, rhs } : { coefficients: coefficients.map((a) => -a), relation: flipped(relation), rhs: -rhs },
  );
  const extras = normalised.flatMap(({ relation }, i) =>
    relation === "<=" ? [{ row: i, sign: 1, isBasic: true }]
    : relation === ">=" ? [{ row: i, sign: -1 }, { row: i, sign: 1, isBasic: true, isArtificial: true }]
    : [{ row: i, sign: 1, isBasic: true, isArtificial: true }],
  );
  const columnCount = variableCount + extras.length;
  const basis = [];
  const rows = normalised.map(({ coefficients, rhs }) => [...coefficients, ...new Array(extras.length).fill(0), rhs]);
  extras.forEach(({ row, sign, isBasic }, k) => {
    rows[row][variableCount + k] = sign;
    if (isBasic) basis[row] = variableCount + k;
  });
  return {
    rows,
    basis,
    columns: [...new Array(columnCount).keys()],
    artificial: [...new Array(variableCount).fill(false), ...extras.map(({ isArtificial }) => Boolean(isArtificial))],
  };
}

const flipped = (relation) => ({ "<=": ">=", ">=": "<=", "=": "=" })[relation];

const rhsOf = (row) => row[row.length - 1];

// how much the objective `costs` would rise per unit of column j entering the basis
const reducedCost = ({ rows, basis }, costs, j) => costs[j] - rows.reduce((sum, row, i) => sum + costs[basis[i]] * row[j], 0);

const objectiveValue = ({ rows, basis }, costs) => rows.reduce((sum, row, i) => sum + costs[basis[i]] * rhsOf(row), 0);

const valueOf = ({ rows, basis }, j) => {
  const i = basis.indexOf(j);
  return i === -1 ? 0 : rhsOf(rows[i]);
};

// Pivots until no column allowed to enter improves `costs`; returns "optimal" or "unbounded".
// Bland's rule: the lowest improving column enters, and of the rows tied in the ratio test,
// the one whose basic column is lowest leaves.
function optimise(tableau, costs, mayEnter) {
  const { rows, basis, columns } = tableau;
  for (;;) {
    const entering = columns.find((j) => mayEnter(j) && reducedCost(tableau, costs, j) > EPSILON);
    if (entering === undefined) return "optimal";
    let leaving = -1;
    rows.forEach((row, i) => {
      if (row[entering] <= EPSILON) return;
      if (leaving === -1) {
        leaving = i;
        return;
      }
      const ratio = rhsOf(row) / row[entering];
      const best = rhsOf(rows[leaving]) / rows[leaving][entering];
      if (ratio < best - EPSILON || (ratio <= best + EPSILON && basis[i] < basis[leaving])) leaving = i;
    });
    if (leaving === -1) return "unbounded";
    pivot(tableau, leaving, entering);
  }
}

function pivot({ rows, basis }, r, c) {
  const pivotRow = rows[r];
  const scale = pivotRow[c];
  for (let j = 0; j < pivotRow.length; j++) pivotRow[j] /= scale;
  rows.forEach((row, i) => {
    const factor = row[c];
    if (i === r || factor === 0) return;
    for (let j = 0; j < row.length; j++) row[j] -= factor * pivotRow[j];
  });
  basis[r] = c;
}

// After phase 1, artificial variables still basic are 0: swaps each for a non-artificial column,
// or drops its row if it has none, as the row is then redundant.
function driveOutArtificials(tableau) {
  const { rows, basis, columns, artificial } = tableau;
  for (let i = rows.length - 1; i >= 0; i--) {
    if (!artificial[basis[i]]) continue;
    const replacement = columns.find((j) => !artificial[j] && Math.abs(rows[i][j]) > EPSILON);
    if (replacement === undefined) {
      rows.splice(i, 1);
      basis.splice(i, 1);
    } else {
      pivot(tableau, i, replacement);
    }
  }
}
