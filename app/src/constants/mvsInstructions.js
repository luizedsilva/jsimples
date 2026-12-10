/**
 * Descrição das instruções da MVS (Máquina Virtual Simples).
 * Os efeitos seguem a implementação em core/mvs/mvs.js:
 * s = topo da Pilha M, D = base do registro de ativação, I = próxima instrução.
 */
export const MVS_INSTRUCTIONS = {
  INPP: {
    name: "Iniciar programa principal",
    group: "Controle",
    description: "Marca o início da execução. Não altera a pilha.",
    effect: "—",
  },
  FIMP: {
    name: "Finalizar programa",
    group: "Controle",
    description: "Encerra a execução da máquina.",
    effect: "pare",
  },
  NADA: {
    name: "Nenhuma operação",
    group: "Controle",
    description: "Não faz nada. Serve de alvo para desvios (recebe um rótulo).",
    effect: "—",
  },
  AMEM: {
    name: "Alocar memória",
    group: "Memória",
    description:
      "Reserva k posições no topo da pilha, todas com 0. Usado para variáveis e para o retorno de funções.",
    effect: "repita k vezes: s ← s+1; M[s] ← 0",
  },
  DMEM: {
    name: "Desalocar memória",
    group: "Memória",
    description: "Libera as n posições do topo da pilha.",
    effect: "s ← s − n",
  },
  CRCT: {
    name: "Carregar constante",
    group: "Carregar valor",
    description: "Empilha o valor constante k. As constantes lógicas V e F viram 1 e 0.",
    effect: "s ← s+1; M[s] ← k",
  },
  CRVG: {
    name: "Carregar variável global",
    group: "Carregar valor",
    description: "Empilha o valor da variável global no endereço n.",
    effect: "s ← s+1; M[s] ← M[n]",
  },
  CRVL: {
    name: "Carregar variável local",
    group: "Carregar valor",
    description: "Empilha o valor da variável local ou parâmetro no deslocamento n a partir de D.",
    effect: "s ← s+1; M[s] ← M[D+n]",
  },
  CRVI: {
    name: "Carregar valor indireto",
    group: "Carregar valor",
    description:
      "Empilha o valor apontado pelo endereço guardado em D+n. Usado para ler parâmetros por referência.",
    effect: "s ← s+1; M[s] ← M[M[D+n]]",
  },
  ARZG: {
    name: "Armazenar global",
    group: "Armazenar",
    description: "Desempilha o topo e guarda na variável global n.",
    effect: "M[n] ← M[s]; s ← s−1",
  },
  ARZL: {
    name: "Armazenar local",
    group: "Armazenar",
    description: "Desempilha o topo e guarda na posição D+n (local, parâmetro ou retorno de função).",
    effect: "M[D+n] ← M[s]; s ← s−1",
  },
  ARMI: {
    name: "Armazenar indireto",
    group: "Armazenar",
    description:
      "Desempilha o topo e guarda no endereço apontado por D+n. Usado para escrever em parâmetros por referência.",
    effect: "M[M[D+n]] ← M[s]; s ← s−1",
  },
  CREL: {
    name: "Carregar endereço local",
    group: "Carregar endereço",
    description: "Empilha o endereço D+n (não o valor).",
    effect: "s ← s+1; M[s] ← D+n",
  },
  CREG: {
    name: "Carregar endereço global",
    group: "Carregar endereço",
    description: "Empilha o endereço n. É assim que uma variável global é passada por referência.",
    effect: "s ← s+1; M[s] ← n",
  },
  DSVS: {
    name: "Desviar sempre",
    group: "Desvio",
    description: "Pula para a instrução com o rótulo p.",
    effect: "I ← p",
  },
  DSVF: {
    name: "Desviar se falso",
    group: "Desvio",
    description: "Desempilha o topo; se for falso (F ou 0), pula para o rótulo p.",
    effect: "se M[s] = F então I ← p; s ← s−1",
  },
  LEIA: {
    name: "Ler",
    group: "Entrada e saída",
    description: "Espera um número digitado no terminal e o empilha.",
    effect: "s ← s+1; M[s] ← entrada",
  },
  ESCR: {
    name: "Escrever",
    group: "Entrada e saída",
    description: "Desempilha o topo e o escreve no terminal.",
    effect: "saída ← M[s]; s ← s−1",
  },
  CMME: {
    name: "Comparar menor",
    group: "Comparação",
    description: "Compara os dois valores do topo: M[s−1] < M[s]? Deixa V ou F no lugar deles.",
    effect: "M[s−1] ← M[s−1] < M[s]; s ← s−1",
  },
  CMMA: {
    name: "Comparar maior",
    group: "Comparação",
    description: "Compara os dois valores do topo: M[s−1] > M[s]? Deixa V ou F no lugar deles.",
    effect: "M[s−1] ← M[s−1] > M[s]; s ← s−1",
  },
  CMIG: {
    name: "Comparar igual",
    group: "Comparação",
    description: "Compara os dois valores do topo: M[s−1] = M[s]? Deixa V ou F no lugar deles.",
    effect: "M[s−1] ← M[s−1] = M[s]; s ← s−1",
  },
  CONJ: {
    name: "Conjunção (e)",
    group: "Lógica",
    description: "V somente se os dois valores do topo forem V.",
    effect: "M[s−1] ← M[s−1] e M[s]; s ← s−1",
  },
  DISJ: {
    name: "Disjunção (ou)",
    group: "Lógica",
    description: "V se pelo menos um dos dois valores do topo for V.",
    effect: "M[s−1] ← M[s−1] ou M[s]; s ← s−1",
  },
  NEGA: {
    name: "Negação (nao)",
    group: "Lógica",
    description: "Inverte o valor lógico do topo.",
    effect: "M[s] ← não M[s]",
  },
  SOMA: {
    name: "Somar",
    group: "Aritmética",
    description: "Soma os dois valores do topo.",
    effect: "M[s−1] ← M[s−1] + M[s]; s ← s−1",
  },
  SUBT: {
    name: "Subtrair",
    group: "Aritmética",
    description: "Subtrai o topo do valor logo abaixo.",
    effect: "M[s−1] ← M[s−1] − M[s]; s ← s−1",
  },
  MULT: {
    name: "Multiplicar",
    group: "Aritmética",
    description: "Multiplica os dois valores do topo.",
    effect: "M[s−1] ← M[s−1] × M[s]; s ← s−1",
  },
  DIVI: {
    name: "Dividir",
    group: "Aritmética",
    description: "Divisão inteira do valor abaixo do topo pelo topo (div).",
    effect: "M[s−1] ← M[s−1] div M[s]; s ← s−1",
  },
  SVCP: {
    name: "Salvar contador de programa",
    group: "Subprogramas",
    description: "Empilha o endereço de retorno (a instrução logo depois do DSVS da chamada).",
    effect: "s ← s+1; M[s] ← I+2",
  },
  ENSP: {
    name: "Entrar em subprograma",
    group: "Subprogramas",
    description: "Guarda o D antigo na pilha e faz D apontar para o novo registro de ativação.",
    effect: "s ← s+1; M[s] ← D; D ← s+1",
  },
  RTSP: {
    name: "Retornar de subprograma",
    group: "Subprogramas",
    description: "Restaura D, volta para o endereço de retorno e descarta os n argumentos.",
    effect: "D ← M[s]; I ← M[s−1]; s ← s−2−n",
  },
};
