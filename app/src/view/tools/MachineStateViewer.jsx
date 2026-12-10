import { Button, Tooltip, message } from "antd";
import { useAppData } from "@/contexts/AppContext";
import styled, { css, keyframes } from "styled-components";
import { useEffect, useMemo, useRef, useState } from "react";
import { IoWarning } from "react-icons/io5";
import { AiFillCaretRight } from "react-icons/ai";
import { VscDebugRestart } from "react-icons/vsc";
import { MdContentCopy } from "react-icons/md";
import { Terminal } from "./Terminal";
import { MVS_INSTRUCTIONS } from "@/constants/mvsInstructions";

/**
 * Paleta do painel da MVS (destaques da próxima instrução, valores alterados etc.)
 */
const MVS_COLORS = {
  primary: "#b03a0e",
  execLine: "#fde9c2",
  highlight: "#fbe7a8",
  lastLine: "rgba(236, 230, 217, 0.85)",
  paper: "#fffdf8",
  border: "#d5ccba",
  rule: "#e3dccd",
  muted: "#574f41",
  keyword: "#a6330a",
  label: "#6b2f86",
  info: "#1d4f91",
  global: "#1f6f78",
  success: "#16653f",
};

const MONO = `"IBM Plex Mono", ui-monospace, "Cascadia Mono", "Courier New", monospace`;

const cellFlash = keyframes`
  from { background-color: ${MVS_COLORS.highlight}; }
  to { background-color: transparent; }
`;

const Container = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex: 1;
  min-height: 0;
`;

const Toolbar = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
`;

const ToolbarButtons = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
`;

const Eyebrow = styled.span`
  font-family: ${MONO};
  font-size: 0.7rem;
  font-weight: 500;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: ${MVS_COLORS.muted};
`;

const Panel = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 0;
  min-width: 0;
  border: 1px solid ${MVS_COLORS.border};
  border-radius: 8px;
  padding: 8px;
  background: #fff;
`;

const PanelHeader = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 6px;
`;

const Status = styled.span`
  font-family: ${MONO};
  font-size: 0.78rem;
  color: ${({ $tone }) => MVS_COLORS[$tone] || MVS_COLORS.muted};
  font-weight: 600;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

/* ---------- Cartão da próxima instrução ---------- */

const NextCard = styled.div`
  border: 1px solid ${({ $tone }) => ($tone === "success" ? "rgba(22, 101, 63, 0.4)" : MVS_COLORS.border)};
  background: ${({ $tone }) => ($tone === "success" ? "#e3f3ea" : "#fff")};
  border-radius: 8px;
  padding: 6px 10px 8px;
  /* altura estável: a tabela não "pula" quando a descrição muda de tamanho */
  min-height: 116px;
  box-sizing: border-box;
`;

const NextHeader = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
`;

const NextBody = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  column-gap: 10px;
  row-gap: 2px;
  margin-top: 2px;
`;

const NextOpcode = styled.span`
  font-family: ${MONO};
  font-size: 1.35rem;
  font-weight: 600;
  color: ${MVS_COLORS.keyword};

  .param {
    margin-left: 8px;
    color: #17150f;
  }
`;

const NextName = styled.span`
  font-weight: 600;
  font-size: 0.85rem;
`;

const NextDescription = styled.p`
  margin: 2px 0 0;
  font-size: 0.8rem;
  line-height: 1.35;
  color: #3d372c;
`;

const EffectChip = styled.code`
  display: inline-block;
  margin-top: 4px;
  padding: 1px 8px;
  border-radius: 4px;
  background: #ece6d9;
  font-family: ${MONO};
  font-size: 0.78rem;
`;

/* ---------- Registradores ---------- */

const RegisterGrid = styled.dl`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
  margin: 0;
`;

const RegisterCard = styled.div`
  border: 1px solid ${({ $changed }) => ($changed ? "rgba(176, 58, 14, 0.6)" : MVS_COLORS.border)};
  background: ${({ $changed }) => ($changed ? "rgba(251, 231, 168, 0.5)" : MVS_COLORS.paper)};
  border-radius: 8px;
  padding: 4px 10px 6px;
  transition: background-color 0.2s, border-color 0.2s;
  cursor: help;

  dt {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 6px;
  }

  dd {
    margin: 2px 0 0;
    font-family: ${MONO};
    font-size: 1.5rem;
    font-weight: 600;
    line-height: 1;
    font-variant-numeric: tabular-nums;
    color: ${({ $changed }) => ($changed ? MVS_COLORS.primary : "inherit")};
  }
`;

const RegisterKey = styled.span`
  font-family: Georgia, "Times New Roman", serif;
  font-style: italic;
  font-size: 1.35rem;
  line-height: 1;
`;

/* ---------- Área principal: Vetor P + Pilha M ---------- */

const MainArea = styled.div`
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(170px, 0.75fr);
  gap: 10px;

  @media (max-width: 768px) {
    grid-template-columns: minmax(0, 1fr);
    grid-auto-rows: 320px;
  }
`;

const ScrollBox = styled.div`
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: auto;
  border: 1px solid ${MVS_COLORS.border};
  border-radius: 6px;
  background: ${MVS_COLORS.paper};
`;

const MonoTable = styled.table`
  width: 100%;
  border-collapse: collapse;
  font-family: ${MONO};
  font-size: 0.85rem;

  thead th {
    position: sticky;
    top: 0;
    z-index: 1;
    background: ${MVS_COLORS.paper};
    border-bottom: 1px solid ${MVS_COLORS.border};
    padding: 4px 6px;
    font-size: 0.65rem;
    font-weight: 500;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    text-align: left;
    color: ${MVS_COLORS.muted};
  }

  td {
    padding: 2px 6px;
    border-bottom: 1px solid ${MVS_COLORS.rule};
    white-space: nowrap;
  }

  tbody tr:last-child td {
    border-bottom: none;
  }
`;

const InstructionRow = styled.tr`
  ${({ $next }) =>
    $next &&
    css`
      background: ${MVS_COLORS.execLine};
      box-shadow: inset 3px 0 0 ${MVS_COLORS.primary};
    `}
  ${({ $last }) =>
    $last &&
    css`
      background: ${MVS_COLORS.lastLine};
    `}
`;

const AddressCell = styled.td`
  width: 2.5rem;
  font-size: 0.72rem;
  color: ${MVS_COLORS.muted};
  font-variant-numeric: tabular-nums;
`;

const NextMarker = styled.span`
  font-weight: 700;
  color: ${MVS_COLORS.primary};
`;

const LabelCell = styled.td`
  color: ${MVS_COLORS.label};
`;

const OpcodeCell = styled.td`
  font-weight: 600;
  color: ${MVS_COLORS.keyword};

  span {
    cursor: help;
    text-decoration: underline dotted;
    text-decoration-thickness: 1px;
    text-underline-offset: 4px;
  }
`;

/**
 * Conteúdo do tooltip de uma instrução na tabela
 */
const InstructionHelp = ({ info }) => (
  <>
    <strong>{info.name}</strong>
    <div style={{ marginTop: 4, opacity: 0.9 }}>{info.description}</div>
    <div style={{ marginTop: 6, fontFamily: MONO, fontSize: "0.8em", opacity: 0.85 }}>
      {info.effect}
    </div>
  </>
);

const NumberCell = styled.td`
  text-align: right;
  font-variant-numeric: tabular-nums;
`;

const StackValue = styled.span`
  display: inline-block;
  min-width: 2.5rem;
  padding: 0 4px;
  border-radius: 3px;
  font-size: 1rem;
  font-weight: 600;
  text-align: right;
  animation: ${({ $changed }) => ($changed ? css`${cellFlash} 1.2s ease-out` : "none")};
`;

const StackNote = styled.td`
  font-family: system-ui, sans-serif;
  font-size: 0.72rem;
  color: ${MVS_COLORS.global};
  max-width: 6rem;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const StackPointerCell = styled.td`
  text-align: right;
  font-size: 0.72rem;
  font-weight: 700;

  .s {
    color: ${MVS_COLORS.primary};
  }

  .d {
    color: ${MVS_COLORS.info};
    margin-left: 4px;
  }
`;

const EmptyStack = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  height: 100%;
  min-height: 80px;
  border: 1px dashed ${MVS_COLORS.border};
  border-radius: 6px;
  background: ${MVS_COLORS.paper};
  color: ${MVS_COLORS.muted};
  font-family: ${MONO};
  font-size: 0.8rem;

  small {
    font-size: 0.7rem;
  }
`;

/* ---------- Terminal embutido ---------- */

const TerminalArea = styled.div`
  flex: 0 0 150px;
  min-height: 0;

  @media (max-width: 768px) {
    flex-basis: 200px;
  }
`;

const WarningWrapper = styled.div`
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 15px;
  background-color: oklch(95.4% 0.038 75.164);
  color: oklch(55.3% 0.195 38.402);
  border-radius: 10px;
  border: 1px solid oklch(55.3% 0.195 38.402);
`;

const REGISTERS = [
  { key: "I", title: "Instrução", help: "Índice da próxima instrução no Vetor P." },
  { key: "S", title: "Topo", help: "Posição do topo da Pilha M (−1 = pilha vazia)." },
  {
    key: "D",
    title: "Base",
    help: "Base do registro de ativação da rotina atual (−1 no programa principal).",
  },
];

/**
 * Lê o valor de um registrador a partir de um estado da MVS
 */
const registerValue = (state, key) => {
  if (!state) return null;
  if (key === "I") return state.instructionPointer;
  if (key === "S") return (state.stack?.length ?? 0) - 1;
  return state.dPointer ?? -1;
};

/**
 * Formata um valor da Pilha M (lógicos aparecem como V/F)
 */
const formatStackValue = (value) => {
  if (typeof value === "number") return value;
  if (typeof value === "boolean") return value ? "V" : "F";
  return String(value);
};

/**
 * Converte o código MVS em texto (rótulo, instrução e operando separados por tabulação)
 */
const formatMvsCode = (mvs = []) =>
  mvs
    .map(({ label, instruction, parameter }) =>
      `${label ?? ""}\t${instruction}\t${parameter ?? ""}`.trimEnd()
    )
    .join("\n");

/**
 * Copia um texto para a área de transferência (com alternativa para contextos não seguros)
 */
const copyToClipboard = async (text) => {
  if (navigator.clipboard?.writeText && window.isSecureContext) {
    await navigator.clipboard.writeText(text);
    return;
  }
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  const ok = document.execCommand("copy");
  document.body.removeChild(textarea);
  if (!ok) throw new Error("Falha ao copiar");
};

/**
 * Registradores I, S e D; destaca os que mudaram no último passo
 */
const Registers = ({ state, previous }) => (
  <RegisterGrid aria-label="Registradores">
    {REGISTERS.map(({ key, title, help }) => {
      const value = registerValue(state, key);
      const changed = previous != null && value !== registerValue(previous, key);
      return (
        <Tooltip key={key} title={help} placement="bottom">
          <RegisterCard $changed={changed} tabIndex={0}>
            <dt>
              <RegisterKey>{key}</RegisterKey>
              <Eyebrow style={{ fontSize: "0.6rem" }}>{title}</Eyebrow>
            </dt>
            <dd aria-live="polite">{value ?? "—"}</dd>
          </RegisterCard>
        </Tooltip>
      );
    })}
  </RegisterGrid>
);

/**
 * Pilha M com o topo em cima; marca S e D e pisca as posições alteradas
 */
const MemoryStack = ({ state, previous, names }) => {
  const stack = state?.stack ?? [];
  if (stack.length === 0) {
    return (
      <EmptyStack>
        <span>Pilha M vazia</span>
        <small>S = −1</small>
      </EmptyStack>
    );
  }

  const top = stack.length - 1;
  const d = state.dPointer ?? -1;
  const rows = stack.map((value, address) => ({ value, address })).reverse();

  return (
    <ScrollBox>
      <MonoTable aria-label="Pilha M">
        <tbody>
          {rows.map(({ value, address }) => {
            const changed =
              previous != null &&
              (address >= (previous.stack?.length ?? 0) || previous.stack[address] !== value);
            return (
              <tr key={address}>
                <AddressCell style={{ width: "3rem" }}>M[{address}]</AddressCell>
                <NumberCell>
                  <StackValue key={`${address}:${value}`} $changed={changed}>
                    {formatStackValue(value)}
                  </StackValue>
                </NumberCell>
                <StackNote title={names[address]}>{names[address] ?? ""}</StackNote>
                <StackPointerCell>
                  {address === top && <span className="s">← S</span>}
                  {address === d && <span className="d">← D</span>}
                </StackPointerCell>
              </tr>
            );
          })}
        </tbody>
      </MonoTable>
    </ScrollBox>
  );
};

/**
 * Cartão com a próxima instrução: mnemônico, descrição e efeito na máquina
 */
const NextInstructionCard = ({ instruction, finished, waiting }) => {
  if (finished) {
    return (
      <NextCard $tone="success" aria-live="polite">
        <NextHeader>
          <Eyebrow style={{ color: MVS_COLORS.success }}>Programa finalizado</Eyebrow>
        </NextHeader>
        <NextDescription>
          A instrução FIMP foi alcançada. Use <strong>Reiniciar</strong> para executar novamente.
        </NextDescription>
      </NextCard>
    );
  }
  if (!instruction) return null;

  const info = MVS_INSTRUCTIONS[instruction.instruction];
  return (
    <NextCard aria-live="polite">
      <NextHeader>
        <Eyebrow style={waiting ? { color: MVS_COLORS.info } : undefined}>
          {waiting ? "Esperando entrada" : "Próxima instrução"}
        </Eyebrow>
        {info && <Eyebrow>{info.group}</Eyebrow>}
      </NextHeader>
      <NextBody>
        <NextOpcode>
          {instruction.instruction}
          {instruction.parameter != null && <span className="param">{instruction.parameter}</span>}
        </NextOpcode>
        {info && <NextName>{info.name}</NextName>}
      </NextBody>
      {info && <NextDescription>{info.description}</NextDescription>}
      {info && <EffectChip>{info.effect}</EffectChip>}
      {waiting && (
        <NextDescription style={{ color: MVS_COLORS.info, fontWeight: 600 }}>
          Digite um número no terminal abaixo e tecle Enter para continuar.
        </NextDescription>
      )}
    </NextCard>
  );
};

/**
 * Componente para visualização do estado da máquina MVS (passo a passo)
 */
export const MachineStateViewer = () => {
  const programBoxRef = useRef(null);
  const nextRowRef = useRef(null);
  const [previous, setPrevious] = useState(null);
  const { mvsState, parserResponse, vmRef, resetVm, setMvsState, waitingInput } = useAppData();

  const program = useMemo(() => parserResponse?.mvs ?? [], [parserResponse?.mvs]);
  const hasMvsCode = program.length > 0;
  const current = mvsState?.instructionPointer ?? 0;
  const nextInstruction = program[current];
  const finished = nextInstruction?.instruction === "FIMP" || (hasMvsCode && !nextInstruction);
  const waiting = waitingInput || mvsState?.waitingInput;

  // Nomes das variáveis globais, por endereço na Pilha M
  const names = useMemo(() => {
    const map = {};
    for (const symbol of parserResponse?.symbolTable ?? []) {
      if (symbol?.scope === "GLOBAL" && symbol.category === "VARIABLE" && typeof symbol.address === "number") {
        map[symbol.address] = symbol.name;
      }
    }
    return map;
  }, [parserResponse?.symbolTable]);

  // Nova compilação: não há passo anterior para comparar
  useEffect(() => {
    setPrevious(null);
  }, [parserResponse?.mvs]);

  // Depois que o valor do "leia" é digitado, a MVS avança sozinha: atualiza o painel
  useEffect(() => {
    if (waitingInput) return;
    const id = setTimeout(() => {
      const state = vmRef.current?.getState?.();
      if (state && state.instructionPointer !== mvsState?.instructionPointer) {
        setPrevious(mvsState);
        setMvsState(state);
      }
    }, 0);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waitingInput]);

  // Mantém a próxima instrução visível quando a execução avança
  useEffect(() => {
    const box = programBoxRef.current;
    const row = nextRowRef.current;
    if (!box || !row) return;
    const header = 28;
    const rowTop = row.offsetTop;
    const rowBottom = rowTop + row.offsetHeight;
    if (rowTop - header < box.scrollTop || rowBottom > box.scrollTop + box.clientHeight) {
      box.scrollTo({
        top: Math.max(0, rowTop - box.clientHeight / 2 + row.offsetHeight / 2),
        behavior: "smooth",
      });
    }
  }, [current, program]);

  /**
   * Executa a próxima instrução
   */
  const handleExecuteNext = () => {
    const vm = vmRef.current;
    if (!vm) return;
    const before = vm.getState ? vm.getState() : mvsState;
    const after = vm.next();
    // Num LEIA a máquina para sem avançar: mantém o passo anterior para comparação
    if (after?.instructionPointer !== before?.instructionPointer) {
      setPrevious(before);
    }
    setMvsState(after);
  };

  /**
   * Reinicia a máquina virtual
   */
  const handleReset = () => {
    setPrevious(null);
    resetVm();
  };

  /**
   * Copia o código MVS gerado para a área de transferência
   */
  const handleCopyCode = async () => {
    try {
      await copyToClipboard(formatMvsCode(program));
      message.success("Código MVS copiado para a área de transferência.");
    } catch {
      message.error("Não foi possível copiar o código MVS.");
    }
  };

  return (
    <Container>
      <Toolbar>
        <ToolbarButtons>
          <Button size="small" onClick={handleReset} disabled={!hasMvsCode}>
            <VscDebugRestart />
            Reiniciar
          </Button>
          <Button
            size="small"
            type="primary"
            onClick={handleExecuteNext}
            disabled={!hasMvsCode || finished || waiting}
          >
            Executar instrução
            <AiFillCaretRight />
          </Button>
        </ToolbarButtons>
        <Button
          size="small"
          onClick={handleCopyCode}
          disabled={!hasMvsCode}
          title="Copiar o código MVS gerado pelo compilador"
        >
          <MdContentCopy />
          Copiar código MVS
        </Button>
      </Toolbar>

      {!hasMvsCode ? (
        <WarningWrapper>
          <IoWarning size={30} />
          <span>
            <strong>Atenção: </strong>Não existe nenhum código MVS para ser executado. É necessário
            compilar o algoritmo primeiro.
          </span>
        </WarningWrapper>
      ) : (
        <>
          <Panel>
            <PanelHeader>
              <Eyebrow>Registradores</Eyebrow>
            </PanelHeader>
            <Registers state={mvsState} previous={previous} />
          </Panel>

          <NextInstructionCard instruction={nextInstruction} finished={finished} waiting={waiting} />

          <MainArea>
            <Panel>
              <PanelHeader>
                <Eyebrow>Vetor P · código MVS</Eyebrow>
                <Status>{program.length} instruções</Status>
              </PanelHeader>
              <ScrollBox ref={programBoxRef}>
                <MonoTable aria-label="Vetor P: código MVS">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>Rót.</th>
                      <th>Instrução</th>
                      <th style={{ textAlign: "right" }}>Arg.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {program.map((row, index) => {
                      const isNext = index === current && !finished;
                      const isLast =
                        !isNext && previous != null && index === previous.instructionPointer;
                      return (
                        <InstructionRow
                          key={index}
                          ref={index === current ? nextRowRef : undefined}
                          $next={isNext}
                          $last={isLast}
                          aria-current={isNext ? "step" : undefined}
                        >
                          <AddressCell>{isNext ? <NextMarker>I→</NextMarker> : index}</AddressCell>
                          <LabelCell>{row.label ?? ""}</LabelCell>
                          <OpcodeCell>
                            {MVS_INSTRUCTIONS[row.instruction] ? (
                              <Tooltip
                                placement="right"
                                title={<InstructionHelp info={MVS_INSTRUCTIONS[row.instruction]} />}
                              >
                                <span>{row.instruction}</span>
                              </Tooltip>
                            ) : (
                              row.instruction
                            )}
                          </OpcodeCell>
                          <NumberCell>{row.parameter ?? ""}</NumberCell>
                        </InstructionRow>
                      );
                    })}
                  </tbody>
                </MonoTable>
              </ScrollBox>
            </Panel>

            <Panel>
              <PanelHeader>
                <Eyebrow>Pilha M</Eyebrow>
                <Eyebrow style={{ letterSpacing: 0, textTransform: "none" }}>topo em cima</Eyebrow>
              </PanelHeader>
              <MemoryStack state={mvsState} previous={previous} names={names} />
            </Panel>
          </MainArea>

          <TerminalArea>
            <Terminal compact />
          </TerminalArea>
        </>
      )}
    </Container>
  );
};
