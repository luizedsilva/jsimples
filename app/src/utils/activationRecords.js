/**
 * Identifica o papel de cada posição da Pilha M: variáveis globais e, para cada
 * subprograma ativo, os valores que formam o seu registro de ativação.
 *
 * Layout gerado pelo compilador (D = base do registro):
 *   M[D+k]          variáveis locais (k = 0, 1, …)
 *   M[D−1]          D salvo (do chamador)            ← ENSP
 *   M[D−2]          endereço de retorno              ← SVCP
 *   M[D−3], M[D−4]… parâmetros (o último fica em D−3)
 *   M[D−3−n]        valor de retorno (só funções)    ← AMEM 1 antes dos argumentos
 *
 * A rotina de cada registro é descoberta pelo endereço de retorno: a instrução
 * anterior a ele é o "DSVS Lx" da chamada, e Lx é o rótulo da rotina.
 */

const isRoutine = (symbol) => symbol?.category === "PROCEDURE" || symbol?.category === "FUNCTION";

const routineByLabel = (routines, label) => routines.find((r) => label != null && `L${r.label}` === label);

const parameterCount = (routine) => routine?.parameter?.length ?? 0;

/** Posição mais baixa ocupada pelo registro (valor de retorno ou primeiro parâmetro) */
const frameBottom = (frame) =>
  frame.d - 2 - parameterCount(frame.routine) - (frame.routine?.category === "FUNCTION" ? 1 : 0);

/**
 * Lista os registros de ativação, do mais externo para o mais interno.
 * Se a próxima instrução é um ENSP, inclui o registro que está sendo criado.
 */
export const findActivationRecords = (state, program = [], symbolTable = []) => {
  const stack = state?.stack ?? [];
  const routines = symbolTable.filter(isRoutine);
  const frames = [];

  // Pilha de registros já criados, seguindo o encadeamento dos D salvos
  let d = state?.dPointer ?? -1;
  let guard = 0;
  while (typeof d === "number" && d >= 2 && d <= stack.length && guard++ < 10000) {
    const call = program[stack[d - 2] - 1];
    const routine = call?.instruction === "DSVS" ? routineByLabel(routines, call.parameter) : undefined;
    frames.push({ d, routine, pending: false });
    const savedD = stack[d - 1];
    if (typeof savedD !== "number" || savedD >= d) break;
    d = savedD;
  }
  frames.reverse();

  // Entrada no subprograma: o ENSP ainda vai executar, mas os argumentos e o
  // endereço de retorno já estão na pilha
  const next = program[state?.instructionPointer ?? -1];
  if (next?.instruction === "ENSP") {
    const routine = routineByLabel(routines, next.label);
    if (routine) frames.push({ d: stack.length + 1, routine, pending: true });
  }

  return frames;
};

/**
 * Descreve cada posição da Pilha M.
 * Retorna um vetor (por endereço) de { name, role, frame, routine }, em que
 * role ∈ global | local | param | ref-param | return-value | saved-d | return-address | temp
 * e frame é 0 para o programa principal e 1, 2, … para cada registro de ativação.
 */
export const describeStack = (state, program = [], symbolTable = []) => {
  const stack = state?.stack ?? [];
  const cells = stack.map(() => ({ role: "temp", frame: 0 }));
  const set = (address, info) => {
    if (address >= 0 && address < cells.length) cells[address] = { ...cells[address], ...info };
  };

  for (const symbol of symbolTable) {
    if (symbol?.scope === "GLOBAL" && symbol.category === "VARIABLE" && typeof symbol.address === "number") {
      set(symbol.address, { name: symbol.name, role: "global" });
    }
  }

  const frames = findActivationRecords(state, program, symbolTable);
  frames.forEach((frame, index) => {
    const number = index + 1;
    const routineName = frame.routine?.name;
    const bottom = frameBottom(frame);
    const top = index + 1 < frames.length ? frameBottom(frames[index + 1]) - 1 : cells.length - 1;

    for (let address = Math.max(0, bottom); address <= top && address < cells.length; address++) {
      cells[address] = { role: "temp", frame: number, routine: routineName };
    }

    set(frame.d - 1, { name: "D salvo", role: "saved-d" });
    set(frame.d - 2, { name: "end. de retorno", role: "return-address" });

    const routine = frame.routine;
    if (!routine) return;
    if (routine.category === "FUNCTION" && typeof routine.address === "number") {
      set(frame.d + routine.address, { name: routine.name, role: "return-value" });
    }
    for (const symbol of routine.subSymbolTree ?? []) {
      if (typeof symbol?.address !== "number") continue;
      let role = "local";
      if (symbol.address < 0) role = symbol.mechanism === "REFERENCE" ? "ref-param" : "param";
      set(frame.d + symbol.address, { name: symbol.name, role });
    }
  });

  return { cells, frames };
};
