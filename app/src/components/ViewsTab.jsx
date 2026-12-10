import { Badge } from "antd";
import styled from "styled-components";
import { useAppData } from "@/contexts/AppContext";

/*
 * Barra de abas própria (antes eram as Tabs do antd). As Tabs do antd medem o próprio
 * tamanho para esconder abas no menu "···"; ao redimensionar os painéis, essas medições
 * entravam em laço com o React 19 e a página ficava em branco. Aqui as abas apenas
 * rolam na horizontal quando não cabem.
 */
const TabList = styled.div`
  display: flex;
  gap: 4px;
  flex-shrink: 0;
  margin-bottom: 16px;
  border-bottom: 1px solid #f0f0f0;
  overflow-x: auto;
  scrollbar-width: thin;
`;

const TabButton = styled.button`
  flex: 0 0 auto;
  padding: 12px 12px 10px;
  border: none;
  border-bottom: 2px solid ${({ $active }) => ($active ? "#1677ff" : "transparent")};
  background: transparent;
  color: ${({ $active }) => ($active ? "#1677ff" : "rgba(0, 0, 0, 0.88)")};
  font: inherit;
  font-size: 14px;
  white-space: nowrap;
  cursor: pointer;
  transition: color 0.2s, border-color 0.2s;

  &:hover {
    color: #4096ff;
  }

  &:focus-visible {
    outline: 2px solid #91caff;
    outline-offset: -2px;
    border-radius: 4px;
  }
`;

const ITEMS = [
  { key: "terminal", label: "Terminal" },
  { key: "lexicalSymbols", label: "Símbolos Léxicos" },
  { key: "syntaxTree", label: "Árvore Sintática" },
  { key: "derivationTree", label: "Árvore de Derivação" },
  { key: "mvs", label: "MVS Passo a passo" },
  { key: "symbols", label: "Tabela de Símbolos" },
];

export const ViewsTab = () => {
  const { tab, setTab, terminalNotification } = useAppData();

  // Setas esquerda/direita, Home e End movem entre as abas (padrão WAI-ARIA)
  const handleKeyDown = (event) => {
    const index = ITEMS.findIndex((item) => item.key === tab);
    let next = null;
    if (event.key === "ArrowRight") next = (index + 1) % ITEMS.length;
    if (event.key === "ArrowLeft") next = (index - 1 + ITEMS.length) % ITEMS.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = ITEMS.length - 1;
    if (next === null) return;
    event.preventDefault();
    setTab(ITEMS[next].key);
    event.currentTarget.querySelectorAll('[role="tab"]')[next]?.focus();
  };

  return (
    <TabList role="tablist" aria-label="Ferramentas" onKeyDown={handleKeyDown}>
      {ITEMS.map(({ key, label }) => {
        const active = key === tab;
        return (
          <TabButton
            key={key}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            $active={active}
            onClick={() => setTab(key)}
          >
            {key === "terminal" ? <Badge dot={terminalNotification}>{label}</Badge> : label}
          </TabButton>
        );
      })}
    </TabList>
  );
};
