import { memo, useRef, useState } from "react";
import { Terminal } from "./tools/Terminal";
import { useAppData } from "@/contexts/AppContext";
import { ViewsTab } from "@/components/ViewsTab";
import { SyntaxTree } from "./tools/SyntaxTree";
import { CodeEditor } from "./tools/CodeEditor";
import styled from "styled-components";
import { MVSViewer } from "./tools/MVSViewer";
import { MachineStateViewer } from "./tools/MachineStateViewer";
import { SymbolTable } from "./SymbolTable";
import { LexicalSymbols } from "./tools/LexicalSymbols";

const WorkspaceRoot = styled.div`
  display: flex;
  flex: 1;
  height: 100%;
  min-height: 0;
  flex-direction: column;
  gap: 12px;

  @media (max-width: 768px) {
    height: auto;
  }
`;

const SplitLayout = styled.div`
  display: grid;
  flex: 0 0 ${({ $height }) => $height}px;
  height: ${({ $height }) => $height}px;
  min-height: 0;
  /* As larguras vêm de variáveis CSS: durante o arraste do divisor elas são alteradas
     direto no DOM, sem renderizar o React a cada movimento do ponteiro */
  grid-template-columns: minmax(0, var(--split-left, 50fr)) 12px minmax(0, var(--split-right, 50fr));

  @media (max-width: 768px) {
    flex: none;
    /* No celular a MVS passo a passo cresce com o conteúdo, para os blocos não se sobreporem */
    height: ${({ $autoHeight }) => ($autoHeight ? "auto" : "1120px")};
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: ${({ $autoHeight }) =>
      $autoHeight ? "554px 12px auto" : "minmax(0, 1fr) 12px minmax(0, 1fr)"};
  }
`;

const StyledCard = styled.div`
  padding: 14px;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
  border-radius: 16px;
  background: #fff;
  height: 100%;
  min-height: 0;
  min-width: 0;
  width: 100%;
  z-index: 1;

  @media (max-width: 768px) {
    padding: 10px;
  }
`;

const ContentWrapper = styled.div`
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
`;

const SplitHandle = styled.div`
  position: relative;
  z-index: 2;
  cursor: col-resize;
  touch-action: none;
  outline: none;

  &::after {
    content: "";
    position: absolute;
    width: 4px;
    top: 24px;
    bottom: 24px;
    left: 4px;
    border-radius: 4px;
    background: #c6cbd3;
    transition: background 0.15s ease, width 0.15s ease;
  }

  &:hover::after,
  &:focus-visible::after {
    width: 6px;
    left: 3px;
    background: #1677ff;
  }

  @media (max-width: 768px) {
    cursor: row-resize;

    &::after {
      width: auto;
      height: 4px;
      top: 4px;
      bottom: auto;
      left: 24px;
      right: 24px;
    }

    &:hover::after,
    &:focus-visible::after {
      width: auto;
      height: 6px;
      left: 24px;
      top: 3px;
    }
  }
`;

/*
 * Conteúdo dos dois painéis. Ficam em componentes memorizados para que arrastar o
 * divisor (que muda só a largura das colunas) não redesenhe o editor, as tabelas e
 * os tooltips a cada movimento do mouse. Sem isso, os muitos Tooltips do antd na
 * MVS passo a passo entravam em laço de atualizações e a página ficava em branco.
 */
const SourcePane = memo(({ tab }) => (
  <>
    {(tab === "terminal" || tab === "lexicalSymbols" || tab === "syntaxTree" || tab === "derivationTree" || tab === "symbols") && <CodeEditor />}
    {tab === "mvs" && <MVSViewer />}
  </>
));
SourcePane.displayName = "SourcePane";

const ToolsPane = memo(({ tab }) => (
  <>
    <ViewsTab />
    <ContentWrapper>
      {(tab === "syntaxTree" || tab === "derivationTree") && <SyntaxTree />}
      {tab === "lexicalSymbols" && <LexicalSymbols />}
      {tab === "terminal" && <Terminal />}
      {tab === "mvs" && <MachineStateViewer />}
      {tab === "symbols" && <SymbolTable />}
    </ContentWrapper>
  </>
));
ToolsPane.displayName = "ToolsPane";

export const Workspace = () => {
  const { tab } = useAppData();
  const [split, setSplit] = useState(50);
  const layoutRef = useRef(null);
  // Arraste do divisor: posição provisória aplicada no CSS (uma vez por quadro);
  // o estado do React só é atualizado quando o arraste termina
  const dragRef = useRef({ value: null, frame: null });

  const applySplitStyle = (value) => {
    const layout = layoutRef.current;
    if (!layout) return;
    layout.style.setProperty("--split-left", `${value}fr`);
    layout.style.setProperty("--split-right", `${100 - value}fr`);
  };

  const resizeSplit = (event) => {
    const bounds = layoutRef.current?.getBoundingClientRect();
    if (!bounds) return;

    const vertical = window.matchMedia("(max-width: 768px)").matches;
    const extent = vertical ? bounds.height : bounds.width;
    const origin = vertical ? bounds.top : bounds.left;
    const position = vertical ? event.clientY : event.clientX;
    const usableExtent = extent - 12;
    if (!Number.isFinite(usableExtent) || usableExtent <= 0) return;

    const handleOffset = vertical ? event.currentTarget.getBoundingClientRect().height / 2 : event.currentTarget.getBoundingClientRect().width / 2;
    const nextSplit = ((position - origin - handleOffset) / usableExtent) * 100;
    if (!Number.isFinite(nextSplit)) return;

    const drag = dragRef.current;
    drag.value = Math.max(25, Math.min(75, nextSplit));
    if (drag.frame == null) {
      drag.frame = requestAnimationFrame(() => {
        drag.frame = null;
        if (drag.value != null) applySplitStyle(drag.value);
      });
    }
  };

  const handlePointerDown = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    resizeSplit(event);
  };

  const finishResize = () => {
    const drag = dragRef.current;
    if (drag.frame != null) cancelAnimationFrame(drag.frame);
    drag.frame = null;
    if (drag.value == null) return;
    applySplitStyle(drag.value);
    setSplit(drag.value);
    drag.value = null;
  };

  const handleKeyDown = (event) => {
    const vertical = window.matchMedia("(max-width: 768px)").matches;
    const decrease = vertical ? event.key === "ArrowUp" : event.key === "ArrowLeft";
    const increase = vertical ? event.key === "ArrowDown" : event.key === "ArrowRight";
    if (!decrease && !increase) return;
    event.preventDefault();
    setSplit((value) => Math.max(25, Math.min(75, value + (increase ? 2 : -2))));
  };

  return (
    <WorkspaceRoot>
      {/* A MVS passo a passo mostra mais painéis (registradores, instrução, pilha e terminal) */}
      <SplitLayout
        ref={layoutRef}
        style={{ "--split-left": `${split}fr`, "--split-right": `${100 - split}fr` }}
        $height={tab === "mvs" ? 800 : 680}
        $autoHeight={tab === "mvs"}
      >
        <StyledCard>
          <SourcePane tab={tab} />
        </StyledCard>

        <SplitHandle
          role="separator"
          aria-label="Redimensionar painel do programa fonte"
          aria-orientation={window.matchMedia("(max-width: 768px)").matches ? "horizontal" : "vertical"}
          aria-valuemin={25}
          aria-valuemax={75}
          aria-valuenow={Math.round(split)}
          tabIndex={0}
          onPointerDown={handlePointerDown}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) resizeSplit(event);
          }}
          onPointerUp={finishResize}
          onLostPointerCapture={finishResize}
          onKeyDown={handleKeyDown}
        />

        <StyledCard>
          <ToolsPane tab={tab} />
        </StyledCard>
      </SplitLayout>
    </WorkspaceRoot>
  );
};
