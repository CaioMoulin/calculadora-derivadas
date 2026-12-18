/* =====================================================================
   derivadas.js — o "cérebro" da calculadora de derivadas.

   Este arquivo NÃO mexe na página (HTML). Ele só sabe fazer matemática:
     1) LER um texto como "x^2 * sin(x)" e transformar em uma árvore;
     2) DERIVAR essa árvore, anotando cada regra usada (passo a passo);
     3) SIMPLIFICAR o resultado;
     4) ESCREVER a árvore de volta como texto.

   Ideia principal: uma expressão vira uma "árvore". Exemplo: 2*x + 1
                 (+)
                /   \
             (*)     1
            /   \
           2     x
   Cada "nó" da árvore é um objeto simples, com um campo "tipo".
   ===================================================================== */

// ---------------------------------------------------------------------
// 1) FUNÇÕES PARA CRIAR NÓS DA ÁRVORE
// ---------------------------------------------------------------------
// Cada função devolve um objeto. O campo "tipo" diz que nó é esse.
function num(valor) { return { tipo: 'num', valor: valor }; }          // número: 3, 0.5
function variavel() { return { tipo: 'x' }; }                           // a letra x
function constante(nome) { return { tipo: 'const', nome: nome }; }      // e ou pi
function soma(a, b) { return { tipo: 'soma', a: a, b: b }; }            // a + b
function sub(a, b) { return { tipo: 'sub', a: a, b: b }; }              // a - b
function mult(a, b) { return { tipo: 'mult', a: a, b: b }; }            // a * b
function div(a, b) { return { tipo: 'div', a: a, b: b }; }              // a / b
function pot(a, b) { return { tipo: 'pot', a: a, b: b }; }              // a ^ b
function neg(a) { return { tipo: 'neg', a: a }; }                       // -a
function fn(nome, arg) { return { tipo: 'fn', nome: nome, a: arg }; }   // sin(arg), ln(arg)...

// Funções que a calculadora conhece
const FUNCOES = ['sin', 'cos', 'tan', 'ln', 'exp', 'sqrt', 'arctan'];

// ---------------------------------------------------------------------
// 2) LEITOR (PARSER): transforma texto em árvore
// ---------------------------------------------------------------------
// Primeiro quebramos o texto em "pedacinhos" (tokens):
// "2x+sin(x)" -> ["2", "x", "+", "sin", "(", "x", ")"]
function quebrarEmTokens(texto) {
  const tokens = [];
  let i = 0;
  while (i < texto.length) {
    const c = texto[i];
    if (c === ' ') { i++; continue; }                       // ignora espaços
    if (/[0-9.,]/.test(c)) {                                // número (aceita 3,5 ou 3.5)
      let n = '';
      while (i < texto.length && /[0-9.,]/.test(texto[i])) { n += texto[i]; i++; }
      tokens.push({ tipo: 'num', valor: parseFloat(n.replace(',', '.')) });
      continue;
    }
    if (/[a-zA-Z]/.test(c)) {                               // palavra: x, e, pi, sin...
      let p = '';
      while (i < texto.length && /[a-zA-Z]/.test(texto[i])) { p += texto[i]; i++; }
      tokens.push({ tipo: 'palavra', valor: p.toLowerCase() });
      continue;
    }
    if ('+-*/^()'.includes(c)) { tokens.push({ tipo: 'op', valor: c }); i++; continue; }
    if (c === '·' || c === '×') { tokens.push({ tipo: 'op', valor: '*' }); i++; continue; }
    throw new Error('Não entendi o símbolo "' + c + '".');
  }
  return tokens;
}

// Depois montamos a árvore. A ordem das funções abaixo respeita a
// prioridade das contas (soma < multiplicação < potência):
//   expressao -> termo -> unario -> potencia -> atomo
function lerExpressao(texto) {
  const tokens = quebrarEmTokens(texto);
  let pos = 0; // posição do token que estamos olhando

  const olhar = () => tokens[pos];
  const ehOp = (v) => tokens[pos] && tokens[pos].tipo === 'op' && tokens[pos].valor === v;

  // expressao: termos ligados por + ou -
  function expressao() {
    let esq = termo();
    while (ehOp('+') || ehOp('-')) {
      const op = tokens[pos++].valor;
      const dir = termo();
      esq = op === '+' ? soma(esq, dir) : sub(esq, dir);
    }
    return esq;
  }

  // termo: fatores ligados por * ou /  (ou multiplicação "escondida": 2x, 3sin(x))
  function termo() {
    let esq = unario();
    while (true) {
      if (ehOp('*') || ehOp('/')) {
        const op = tokens[pos++].valor;
        const dir = unario();
        esq = op === '*' ? mult(esq, dir) : div(esq, dir);
      } else if (podeComecarFator()) {
        // multiplicação implícita: "2x" vira 2*x, "x(x+1)" vira x*(x+1)
        esq = mult(esq, potencia());
      } else {
        break;
      }
    }
    return esq;
  }

  // Um fator novo pode começar com número, palavra ou "("
  function podeComecarFator() {
    const t = olhar();
    if (!t) return false;
    return t.tipo === 'num' || t.tipo === 'palavra' || (t.tipo === 'op' && t.valor === '(');
  }

  // unario: sinal de menos na frente (-x)
  function unario() {
    if (ehOp('-')) { pos++; return neg(unario()); }
    if (ehOp('+')) { pos++; return unario(); }
    return potencia();
  }

  // potencia: base ^ expoente   (x^2, e^(2x), 2^x)
  function potencia() {
    const base = atomo();
    if (ehOp('^')) {
      pos++;
      const expoente = unario(); // unario permite x^-1 e x^2^3 (associa à direita)
      return pot(base, expoente);
    }
    return base;
  }

  // atomo: a menor peça — número, x, e, pi, função(...) ou (expressao)
  function atomo() {
    const t = tokens[pos];
    if (!t) throw new Error('A expressão terminou antes da hora.');
    if (t.tipo === 'num') { pos++; return num(t.valor); }
    if (t.tipo === 'op' && t.valor === '(') {
      pos++;
      const dentro = expressao();
      if (!ehOp(')')) throw new Error('Faltou fechar um parêntese.');
      pos++;
      return dentro;
    }
    if (t.tipo === 'palavra') {
      pos++;
      if (t.valor === 'x') return variavel();
      if (t.valor === 'e') return constante('e');
      if (t.valor === 'pi') return constante('pi');
      if (t.valor === 'ln' || t.valor === 'log') t.valor = 'ln';
      if (t.valor === 'tg') t.valor = 'tan';
      if (t.valor === 'sen') t.valor = 'sin';
      if (t.valor === 'raiz') t.valor = 'sqrt';
      if (t.valor === 'atan') t.valor = 'arctan';
      if (FUNCOES.includes(t.valor)) {
        // função: aceita sin(x) e também sin x^2 (sem parênteses, pega a potência)
        let argumento;
        if (ehOp('(')) {
          pos++;
          argumento = expressao();
          if (!ehOp(')')) throw new Error('Faltou fechar o parêntese de ' + t.valor + '.');
          pos++;
        } else {
          argumento = potencia();
        }
        // permite sin(x)^2
        return fn(t.valor, argumento);
      }
      throw new Error('Não conheço "' + t.valor + '". Use x, e, pi, sin, cos, tan, ln, exp, sqrt, arctan.');
    }
    throw new Error('Símbolo inesperado: "' + t.valor + '".');
  }

  const arvore = expressao();
  if (pos < tokens.length) throw new Error('Sobrou algo no final: "' + tokens[pos].valor + '".');
  return arvore;
}

// ---------------------------------------------------------------------
// 3) FERRAMENTAS AUXILIARES
// ---------------------------------------------------------------------
// A expressão depende de x? (Se não depender, é uma constante: derivada = 0)
function temX(n) {
  switch (n.tipo) {
    case 'x': return true;
    case 'num': case 'const': return false;
    case 'neg': case 'fn': return temX(n.a);
    default: return temX(n.a) || temX(n.b);
  }
}

// Calcula o valor numérico da expressão em um x (usado nos testes e no gráfico)
function calcular(n, x) {
  switch (n.tipo) {
    case 'num': return n.valor;
    case 'x': return x;
    case 'const': return n.nome === 'e' ? Math.E : Math.PI;
    case 'soma': return calcular(n.a, x) + calcular(n.b, x);
    case 'sub': return calcular(n.a, x) - calcular(n.b, x);
    case 'mult': return calcular(n.a, x) * calcular(n.b, x);
    case 'div': return calcular(n.a, x) / calcular(n.b, x);
    case 'pot': return Math.pow(calcular(n.a, x), calcular(n.b, x));
    case 'neg': return -calcular(n.a, x);
    case 'fn': {
      const v = calcular(n.a, x);
      switch (n.nome) {
        case 'sin': return Math.sin(v);
        case 'cos': return Math.cos(v);
        case 'tan': return Math.tan(v);
        case 'ln': return Math.log(v);
        case 'exp': return Math.exp(v);
        case 'sqrt': return Math.sqrt(v);
        case 'arctan': return Math.atan(v);
      }
    }
  }
  return NaN;
}

// ---------------------------------------------------------------------
// 4) ESCREVER A ÁRVORE COMO TEXTO
// ---------------------------------------------------------------------
// "prioridade" evita parênteses demais. Número maior = "gruda mais".
function prioridade(n) {
  if (n.tipo === 'num' && n.valor < 0) return 3; // número negativo precisa de parênteses em potências
  switch (n.tipo) {
    case 'soma': case 'sub': return 1;
    case 'mult': case 'div': return 2;
    case 'neg': return 3;
    case 'pot': return 4;
    default: return 5; // número, x, função: nunca precisam de parênteses
  }
}

function paraTexto(n) {
  // coloca parênteses em "filho" se ele tiver prioridade menor que a mínima
  const com = (filho, minima) => prioridade(filho) < minima ? '(' + paraTexto(filho) + ')' : paraTexto(filho);
  switch (n.tipo) {
    case 'num': {
      // mostra no máximo 4 casas decimais e troca ponto por vírgula
      const v = Math.round(n.valor * 10000) / 10000;
      return String(v).replace('.', ',').replace('-', '−');
    }
    case 'x': return 'x';
    case 'const': return n.nome === 'pi' ? 'π' : 'e';
    case 'soma': return paraTexto(n.a) + ' + ' + paraTexto(n.b);
    case 'sub': return paraTexto(n.a) + ' − ' + com(n.b, 2);
    case 'mult': {
      // número na frente de algo: "2x" em vez de "2·x"
      if (n.a.tipo === 'num' && (n.b.tipo === 'x' || n.b.tipo === 'fn' || n.b.tipo === 'pot')) {
        return paraTexto(n.a) + com(n.b, 3);
      }
      return com(n.a, n.a.tipo === 'div' ? 3 : 2) + '·' + com(n.b, 3);
    }
    case 'div': return com(n.a, 2) + ' / ' + com(n.b, 3);
    case 'pot': return com(n.a, 5) + '^' + (prioridade(n.b) < 5 ? '(' + paraTexto(n.b) + ')' : paraTexto(n.b));
    case 'neg': return '−' + com(n.a, 3);
    case 'fn': return n.nome + '(' + paraTexto(n.a) + ')';
  }
  return '?';
}

// ---------------------------------------------------------------------
// 5) SIMPLIFICAR
// ---------------------------------------------------------------------
// Aplica regrinhas como: 0 + a = a, 1·a = a, 0·a = 0, a^1 = a, 2·3 = 6...
// Os filhos são simplificados primeiro (de baixo para cima).
function simplificar(n) {
  switch (n.tipo) {
    case 'num': case 'x': case 'const': return n;
    case 'neg': {
      const a = simplificar(n.a);
      if (a.tipo === 'num') return num(-a.valor);
      if (a.tipo === 'neg') return a.a;                  // −(−a) = a
      return neg(a);
    }
    case 'fn': return fn(n.nome, simplificar(n.a));
    case 'soma': {
      const a = simplificar(n.a), b = simplificar(n.b);
      if (a.tipo === 'num' && b.tipo === 'num') return num(a.valor + b.valor);
      if (a.tipo === 'num' && a.valor === 0) return b;
      if (b.tipo === 'num' && b.valor === 0) return a;
      if (b.tipo === 'neg') return simplificar(sub(a, b.a));
      return soma(a, b);
    }
    case 'sub': {
      const a = simplificar(n.a), b = simplificar(n.b);
      if (a.tipo === 'num' && b.tipo === 'num') return num(a.valor - b.valor);
      if (b.tipo === 'num' && b.valor === 0) return a;
      if (a.tipo === 'num' && a.valor === 0) return simplificar(neg(b));
      return sub(a, b);
    }
    case 'mult': {
      const a = simplificar(n.a), b = simplificar(n.b);
      if (a.tipo === 'num' && b.tipo === 'num') return num(a.valor * b.valor);
      if ((a.tipo === 'num' && a.valor === 0) || (b.tipo === 'num' && b.valor === 0)) return num(0);
      if (a.tipo === 'num' && a.valor === 1) return b;
      if (b.tipo === 'num' && b.valor === 1) return a;
      if (a.tipo === 'num' && a.valor === -1) return simplificar(neg(b));
      if (b.tipo === 'num' && b.valor === -1) return simplificar(neg(a));
      // tira o sinal de menos de dentro: a·(−b) = −(a·b)
      if (b.tipo === 'neg') return simplificar(neg(mult(a, b.a)));
      if (a.tipo === 'neg') return simplificar(neg(mult(a.a, b)));
      // número à direita passa para a esquerda: x·2 -> 2x
      if (b.tipo === 'num' && a.tipo !== 'num') return simplificar(mult(b, a));
      // 2·(3·x) = 6x
      if (a.tipo === 'num' && b.tipo === 'mult' && b.a.tipo === 'num') return mult(num(a.valor * b.a.valor), b.b);
      return mult(a, b);
    }
    case 'div': {
      const a = simplificar(n.a), b = simplificar(n.b);
      if (a.tipo === 'num' && a.valor === 0) return num(0);
      if (b.tipo === 'num' && b.valor === 1) return a;
      if (a.tipo === 'num' && b.tipo === 'num' && b.valor !== 0) return num(a.valor / b.valor);
      return div(a, b);
    }
    case 'pot': {
      const a = simplificar(n.a), b = simplificar(n.b);
      if (b.tipo === 'num' && b.valor === 0) return num(1);
      if (b.tipo === 'num' && b.valor === 1) return a;
      if (a.tipo === 'num' && b.tipo === 'num') return num(Math.pow(a.valor, b.valor));
      return pot(a, b);
    }
  }
  return n;
}

// ---------------------------------------------------------------------
// 6) DERIVAR, ANOTANDO OS PASSOS
// ---------------------------------------------------------------------
// "derivar" devolve a árvore da derivada. Cada vez que usa uma regra,
// guarda um passo em "passos": { regra, explicacao }.
// Os passos aparecem de cima para baixo, na ordem em que a gente
// resolveria no caderno.
function derivar(n, passos) {
  // atalho para escrever o texto de um nó
  const t = (no) => paraTexto(simplificar(no));
  const registrar = (regra, explicacao) => passos.push({ regra: regra, explicacao: explicacao });

  // Se a parte não tem x, ela é só um número: derivada zero.
  if (!temX(n)) {
    if (n.tipo !== 'num' && n.tipo !== 'const') {
      registrar('Constante', '(' + t(n) + ")' = 0, porque não depende de x.");
    }
    return num(0);
  }

  switch (n.tipo) {
    case 'x':
      registrar('Derivada de x', "(x)' = 1");
      return num(1);

    case 'neg': {
      registrar('Sinal de menos', "(−u)' = −u'. O sinal de menos fica, derivamos o resto.");
      return neg(derivar(n.a, passos));
    }

    case 'soma': {
      registrar('Regra da soma', "(u + v)' = u' + v'. Derivamos cada parte separada: u = " + t(n.a) + " e v = " + t(n.b) + '.');
      return soma(derivar(n.a, passos), derivar(n.b, passos));
    }

    case 'sub': {
      registrar('Regra da diferença', "(u − v)' = u' − v'. Aqui u = " + t(n.a) + " e v = " + t(n.b) + '.');
      return sub(derivar(n.a, passos), derivar(n.b, passos));
    }

    case 'mult': {
      // Constante multiplicando: sai para fora da derivada
      if (!temX(n.a)) {
        registrar('Constante multiplicando', "(c·u)' = c·u'. O " + t(n.a) + ' fica de fora e derivamos ' + t(n.b) + '.');
        return mult(n.a, derivar(n.b, passos));
      }
      if (!temX(n.b)) {
        registrar('Constante multiplicando', "(u·c)' = c·u'. O " + t(n.b) + ' fica de fora e derivamos ' + t(n.a) + '.');
        return mult(n.b, derivar(n.a, passos));
      }
      registrar('Regra do produto', "(u·v)' = u'·v + u·v'. Aqui u = " + t(n.a) + ' e v = ' + t(n.b) + '.');
      const du = derivar(n.a, passos);
      const dv = derivar(n.b, passos);
      return soma(mult(du, n.b), mult(n.a, dv));
    }

    case 'div': {
      if (!temX(n.b)) {
        registrar('Divisão por constante', "(u/c)' = u'/c. Derivamos " + t(n.a) + ' e dividimos por ' + t(n.b) + '.');
        return div(derivar(n.a, passos), n.b);
      }
      registrar('Regra do quociente', "(u/v)' = (u'·v − u·v') / v². Aqui u = " + t(n.a) + ' e v = ' + t(n.b) + '.');
      const du = derivar(n.a, passos);
      const dv = derivar(n.b, passos);
      return div(sub(mult(du, n.b), mult(n.a, dv)), pot(n.b, num(2)));
    }

    case 'pot': {
      const baseTemX = temX(n.a), expTemX = temX(n.b);

      // Caso 1: x elevado a um número  (u^n)
      if (baseTemX && !expTemX) {
        if (n.a.tipo === 'x') {
          registrar('Regra da potência', "(x^n)' = n·x^(n−1). Aqui n = " + t(n.b) + '.');
          return mult(n.b, pot(n.a, sub(n.b, num(1))));
        }
        registrar('Regra da potência + regra da cadeia', "(u^n)' = n·u^(n−1)·u'. Aqui u = " + t(n.a) + ' e n = ' + t(n.b) + '. Depois derivamos u (a parte de dentro).');
        const du = derivar(n.a, passos);
        return mult(mult(n.b, pot(n.a, sub(n.b, num(1)))), du);
      }

      // Caso 2: número elevado a algo com x (a^u)
      if (!baseTemX && expTemX) {
        const ehE = n.a.tipo === 'const' && n.a.nome === 'e';
        if (ehE) {
          registrar('Exponencial de base e', "(e^u)' = e^u·u'. Aqui u = " + t(n.b) + '.');
          return mult(n, derivar(n.b, passos));
        }
        registrar('Exponencial', "(a^u)' = a^u·ln(a)·u'. Aqui a = " + t(n.a) + ' e u = ' + t(n.b) + '.');
        return mult(mult(n, fn('ln', n.a)), derivar(n.b, passos));
      }

      // Caso 3: x nos dois lados (u^v). Truque: u^v = e^(v·ln u)
      registrar('Derivação logarítmica', "(u^v)' = u^v·(v'·ln(u) + v·u'/u). Aqui u = " + t(n.a) + ' e v = ' + t(n.b) + '.');
      const du = derivar(n.a, passos);
      const dv = derivar(n.b, passos);
      return mult(n, soma(mult(dv, fn('ln', n.a)), div(mult(n.b, du), n.a)));
    }

    case 'fn': {
      const u = n.a;
      const dentroEhX = u.tipo === 'x';
      // Texto da regra, sem e com a regra da cadeia
      const regras = {
        sin: ["(sin x)' = cos x", "(sin u)' = cos(u)·u'", (x) => fn('cos', x)],
        cos: ["(cos x)' = −sin x", "(cos u)' = −sin(u)·u'", (x) => neg(fn('sin', x))],
        tan: ["(tan x)' = 1/cos²(x)", "(tan u)' = u'/cos²(u)", (x) => div(num(1), pot(fn('cos', x), num(2)))],
        ln: ["(ln x)' = 1/x", "(ln u)' = u'/u", (x) => div(num(1), x)],
        exp: ["(exp x)' = exp x", "(exp u)' = exp(u)·u'", (x) => fn('exp', x)],
        sqrt: ["(√x)' = 1/(2√x)", "(√u)' = u'/(2√u)", (x) => div(num(1), mult(num(2), fn('sqrt', x)))],
        arctan: ["(arctan x)' = 1/(1+x²)", "(arctan u)' = u'/(1+u²)", (x) => div(num(1), soma(num(1), pot(x, num(2))))]
      };
      const r = regras[n.nome];
      if (dentroEhX) {
        registrar('Derivada de ' + n.nome, r[0]);
        return r[2](u);
      }
      registrar('Regra da cadeia: ' + n.nome, r[1] + '. Aqui u = ' + t(u) + '. Depois derivamos u (a parte de dentro).');
      const du = derivar(u, passos);
      const fora = r[2](u);
      // Se a derivada de fora é "1 / algo", escrevemos u' / algo (fica mais limpo)
      if (fora.tipo === 'div' && fora.a.tipo === 'num' && fora.a.valor === 1) return div(du, fora.b);
      return mult(fora, du);
    }
  }
  throw new Error('Não sei derivar isso ainda.');
}

// ---------------------------------------------------------------------
// 7) FUNÇÃO PRINCIPAL, a que a página usa
// ---------------------------------------------------------------------
function derivarTexto(texto) {
  if (!texto || !texto.trim()) throw new Error('Digite uma função, por exemplo: x^2 + 3x');
  const arvore = lerExpressao(texto);
  const passos = [];
  const bruta = derivar(arvore, passos);
  const final = simplificar(bruta);
  return {
    entrada: paraTexto(arvore),
    resultado: paraTexto(final),
    passos: passos,
    arvoreEntrada: arvore,
    arvoreResultado: final
  };
}

// Isto permite usar o arquivo no Node (para os testes) e no navegador.
if (typeof module !== 'undefined') {
  module.exports = { lerExpressao, derivarTexto, calcular, paraTexto };
}
