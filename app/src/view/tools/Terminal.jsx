import { useEffect, useRef, useState } from "react";
import { useAppData } from "@/contexts/AppContext";
import styled from "styled-components";
import { AiOutlineRight } from "react-icons/ai";
import { PiBroomBold } from "react-icons/pi";
import { MdContrast } from "react-icons/md"; // Ícone de contraste
import { COLORS } from "@/constants/theme";

const TerminalWrapper = styled.div`
  position: relative;
  color: ${({ highContrast }) =>
    highContrast ? "#111" : COLORS.terminal.text};
  /* Ocupa o espaço disponível no card (a rolagem fica dentro do terminal) */
  flex: 1;
  min-height: 0;
  height: 100%;
  display: flex;
  flex-direction: column;
`;

const TerminalCard = styled.div`
  flex: 1;
  height: 100%;
  box-sizing: border-box;
  background: ${({ highContrast }) =>
    highContrast ? "#fff" : COLORS.terminal.background};
  border: ${({ highContrast }) =>
    highContrast ? "1px solid #c7d4e5" : "1px solid rgba(255, 255, 255, 0.1)"};
  box-shadow: ${({ highContrast }) => (highContrast ? "none" : "0 4px 12px rgba(0, 0, 0, 0.1)")};
  font-family: "Courier New", monospace;
  font-size: ${({ $compact }) => ($compact ? "13px" : "14px")};
  line-height: ${({ $compact }) => ($compact ? 1.45 : 1.6)};
  padding: ${({ $compact }) => ($compact ? "8px 12px" : "20px")};
  padding-right: ${({ $compact }) => ($compact ? "96px" : "20px")};
  overflow-y: auto;
  border-radius: ${({ $compact }) => ($compact ? "10px" : "16px")};

  min-height: 0;
`;

const LogLine = styled.div`
  margin-bottom: ${({ $compact }) => ($compact ? "2px" : "8px")};
  display: flex;

  &.error {
    color: ${({ highContrast }) => (highContrast ? "#b00020" : COLORS.terminal.error)};
  }

  &.success {
    color: ${({ highContrast }) => (highContrast ? "#006400" : COLORS.terminal.success)};
  }

  &.warning {
    color: ${({ highContrast }) => (highContrast ? "#b36b00" : COLORS.terminal.warning)};
  }

  &.info {
    color: ${({ highContrast }) => (highContrast ? "#1a237e" : COLORS.terminal.info)};
  }
`;

const LogContent = styled.span`
  flex: 1;
`;

const WelcomeMessage = styled.div`
  color: ${({ highContrast }) => (highContrast ? "#64748b" : COLORS.terminal.welcome)};
  margin-bottom: ${({ $compact }) => ($compact ? "4px" : "18px")};
  font-weight: 600;
`;

const StyledInput = styled.input`
  border: none;
  width: 100%;
  background-color: transparent;
  color: ${({ highContrast }) => (highContrast ? "#111" : "white")};

  &:focus {
    outline: none;
    border: none;
  }
`;

// Botões menores e no canto superior quando o terminal está embutido (MVS passo a passo)
const compactButton = `
  padding: 4px;
  top: 6px;
  bottom: auto;
  border-width: 1px;
`;

const ClearButton = styled.div`
  border: 2px white solid;
  border-radius: 7px;
  width: fit-content;
  padding: 10px;
  position: absolute;
  bottom: 20px;
  right: 20px;
  cursor: pointer;
  transition: background-color 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${({ highContrast }) => (highContrast ? "#fff" : "transparent")};
  border-color: ${({ highContrast }) => (highContrast ? "#c7d4e5" : "white")};

  &:hover {
    background-color: ${({ highContrast }) =>
      highContrast ? "#eef2f7" : "rgba(255, 255, 255, 0.1)"};
  }

  ${({ $compact }) => ($compact ? compactButton + "right: 8px;" : "")}
`;

const ContrastButton = styled.div`
  border: 2px solid ${({ highContrast }) => (highContrast ? "#c7d4e5" : "white")};
  border-radius: 7px;
  width: fit-content;
  padding: 10px;
  position: absolute;
  bottom: 20px;
  right: 70px;
  cursor: pointer;
  transition: background-color 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${({ highContrast }) => (highContrast ? "#fff" : "transparent")};

  &:hover {
    background-color: ${({ highContrast }) =>
      highContrast ? "#eef2f7" : "rgba(255, 255, 255, 0.1)"};
  }

  ${({ $compact }) => ($compact ? compactButton + "right: 42px;" : "")}
`;

const InputContainer = styled.div`
  display: flex;
  gap: 8px;
  margin-top: ${({ $compact }) => ($compact ? "4px" : "10px")};
`;


const getLogClass = (type) => {
  const LOG_TYPE_CLASSES = {
    error: "error",
    success: "success",
    warning: "warning",
    info: "info",
  };

  return LOG_TYPE_CLASSES[type] || "";
};

export const Terminal = ({ compact = false }) => {
  const { highContrast, setHighContrast, logs, setLogs, waitingInput, inputCallbackRef, setWaitingInput } = useAppData();
  const terminalRef = useRef(null);
  const [inputValue, setInputValue] = useState("");

  useEffect(() => {
    if (terminalRef.current) {
      terminalRef.current.scrollTop = terminalRef.current.scrollHeight;
    }
  }, [logs]);

  const handleInputSubmit = () => {
    if (inputCallbackRef.current) {
      inputCallbackRef.current(inputValue);
      inputCallbackRef.current = null;
      setInputValue("");
      setWaitingInput(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      handleInputSubmit();
    }
  };

  const handleClearLogs = () => {
    setLogs([]);
  };

  const handleToggleContrast = () => {
    setHighContrast((prev) => !prev);
  };

  return (
    <TerminalWrapper highContrast={highContrast} $compact={compact}>
      <TerminalCard ref={terminalRef} highContrast={highContrast} $compact={compact}>
        {!compact && (
          <WelcomeMessage highContrast={highContrast} $compact={compact}>
            Terminal JSimples
          </WelcomeMessage>
        )}

        {logs &&
          logs.length > 0 &&
          logs.map((log, index) => (
            <LogLine key={index} className={getLogClass(log.type)} highContrast={highContrast} $compact={compact}>
              <LogContent>{log.message}</LogContent>
            </LogLine>
          ))}

        {waitingInput && (
          <InputContainer $compact={compact}>
            <AiOutlineRight />
            <StyledInput
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              autoFocus
              highContrast={highContrast}
            />
          </InputContainer>
        )}
      </TerminalCard>
      <ContrastButton
        onClick={handleToggleContrast}
        highContrast={highContrast}
        $compact={compact}
        title="Alternar alto contraste"
      >
        <MdContrast size={compact ? 16 : 20} />
      </ContrastButton>
      <ClearButton onClick={handleClearLogs} highContrast={highContrast} $compact={compact} title="Limpar terminal">
        <PiBroomBold size={compact ? 16 : 20} />
      </ClearButton>
    </TerminalWrapper>
  );
};
