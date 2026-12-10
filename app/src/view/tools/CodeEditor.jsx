import { Row, Col, Button, Select, Modal, message } from "antd";
import { PlayCircleOutlined, StopOutlined } from "@ant-design/icons";
import { JSButton } from "@/components/atomic/JSButton";
import { CodeInput } from "@/components/CodeInput";
import { useAppData } from "../../contexts/AppContext";
import styled from "styled-components";
import { FaGear } from "react-icons/fa6";
import { useRef } from "react";
import { EXAMPLE_PROGRAMS } from "@/constants/examples";
import { JSIMPLES_DEFAULT_CODE } from "@/constants/jsimples";

const InputSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;
  height: 100%;
  min-height: 0;
  width: 100%;
`;

const ButtonRow = styled(Row)`
  flex-shrink: 0;
`;

const EditorToolbar = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-shrink: 0;
  color: #595959;
  font-size: 13px;
`;

const FontControls = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const ExampleSelect = styled(Select)`
  flex: 1 1 220px;
  max-width: 340px;
`;

const OptionSummary = styled.div`
  font-size: 12px;
  color: #8c8c8c;
  white-space: normal;
  line-height: 1.3;
`;

/** Exemplos agrupados por nível, na ordem em que aparecem na lista */
const EXAMPLE_OPTIONS = EXAMPLE_PROGRAMS.reduce((groups, example) => {
  let group = groups.find((g) => g.label === example.level);
  if (!group) {
    group = { label: example.level, title: example.level, options: [] };
    groups.push(group);
  }
  group.options.push({ value: example.id, label: example.title, example });
  return groups;
}, []);

const CodeInputWrapper = styled.div`
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
`;

export const CodeEditor = ({stepByStep = false}) => {
  const {
    compile,
    runAlgorithm,
    isRunning,
    stopAlgorithm,
    parserResponse,
    editorFontSize,
    setEditorFontSize,
    code,
    setCode,
  } = useAppData();
  const codeCanvaRef = useRef(null);

  // O exemplo aparece selecionado enquanto o código do editor for o dele
  const currentExample = EXAMPLE_PROGRAMS.find((example) => example.code === code);

  const loadExample = (id) => {
    const example = EXAMPLE_PROGRAMS.find((e) => e.id === id);
    if (!example) return;

    const apply = () => {
      setCode(example.code);
      message.info(
        example.inputs?.length
          ? `Exemplo "${example.title}" carregado. Sugestão de entradas para o leia: ${example.inputs.join(", ")}.`
          : `Exemplo "${example.title}" carregado. Clique em Compilar para executá-lo.`
      );
    };

    // Só pergunta se houver um programa escrito pelo usuário que seria perdido
    const isUserCode =
      code?.trim() && code !== JSIMPLES_DEFAULT_CODE && !EXAMPLE_PROGRAMS.some((e) => e.code === code);
    if (!isUserCode) {
      apply();
      return;
    }
    Modal.confirm({
      title: "Substituir o programa atual?",
      content: `O código do editor será trocado pelo exemplo "${example.title}". O que foi escrito será perdido.`,
      okText: "Carregar exemplo",
      cancelText: "Cancelar",
      onOk: apply,
    });
  };

  return (
    <InputSection>
      <EditorToolbar>
        <ExampleSelect
          size="small"
          placeholder="Exemplos de programas"
          aria-label="Carregar um programa de exemplo"
          value={currentExample?.id ?? null}
          onChange={loadExample}
          options={EXAMPLE_OPTIONS}
          popupMatchSelectWidth={360}
          listHeight={420}
          virtual={false}
          optionRender={(option) => (
            <div>
              <div>{option.data.label}</div>
              <OptionSummary>{option.data.example.summary}</OptionSummary>
            </div>
          )}
        />
        <FontControls aria-label="Ajuste do tamanho da fonte">
          <span>Fonte</span>
          <Button
            size="small"
            aria-label="Diminuir fonte"
            title="Diminuir fonte"
            disabled={editorFontSize <= 10}
            onClick={() => setEditorFontSize((size) => Math.max(10, size - 1))}
          >
            A−
          </Button>
          <span aria-live="polite">{editorFontSize}px</span>
          <Button
            size="small"
            aria-label="Aumentar fonte"
            title="Aumentar fonte"
            disabled={editorFontSize >= 28}
            onClick={() => setEditorFontSize((size) => Math.min(28, size + 1))}
          >
            A+
          </Button>
          <Button size="small" onClick={() => setEditorFontSize(14)}>
            Padrão
          </Button>
        </FontControls>
      </EditorToolbar>
      <CodeInputWrapper ref={codeCanvaRef}>
        <CodeInput codeWrapperRef={codeCanvaRef} stepByStep={stepByStep}/>
      </CodeInputWrapper>
      <ButtonRow gutter={24}>
        <Col span={12}>
          <JSButton
            onClick={compile}
            icon={<FaGear />}
            type="primary"
          >
            Compilar
          </JSButton>
        </Col>
        <Col span={12}>
          <JSButton
            onClick={isRunning ? stopAlgorithm : runAlgorithm}
            icon={isRunning ? <StopOutlined /> : <PlayCircleOutlined />}
            danger={isRunning ? true : false}
            disabled={!parserResponse.finished}
          >
            {isRunning ? "Parar execução" : "Executar código"}
          </JSButton>
        </Col>
      </ButtonRow>
    </InputSection>
  );
};
