/* =====================================================
   script.js — liga a página (HTML) ao "cérebro" (derivadas.js).
   Aqui ficam: ler o que a pessoa digitou, mostrar o resultado,
   desenhar o gráfico e conferir o valor num ponto.
   As funções derivarTexto() e calcular() vêm do derivadas.js.
   ===================================================== */

// Pegamos os elementos da página pelo id, uma vez só.
const formulario = document.getElementById('formulario');
const campoEntrada = document.getElementById('entrada');
const campoPonto = document.getElementById('ponto');
const caixaErro = document.getElementById('erro');
const secaoResultado = document.getElementById('resultado');
const listaPassos = document.getElementById('passos');
const canvas = document.getElementById('grafico');

// Exemplos clicáveis
const EXEMPLOS = ['x^2 * sin(x)', '3x^4 - 2x + 7', '(x^2 + 1) / (x - 3)', 'ln(x^2 + 1)', 'e^(3x)', 'sin(cos(x))', 'sqrt(1 + x^2)', 'x^x'];

// Guarda a última conta feita, para o gráfico e a conferência usarem.
let ultima = null;

// Cria um botão para cada exemplo.
const caixaExemplos = document.getElementById('exemplos');
EXEMPLOS.forEach(function (texto) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = texto;
  b.addEventListener('click', function () {
    campoEntrada.value = texto;
    calcularEMostrar();
  });
  caixaExemplos.appendChild(b);
});

// Função principal: deriva e atualiza a tela.
function calcularEMostrar() {
  try {
    const r = derivarTexto(campoEntrada.value); // vem do derivadas.js
    ultima = r;
    caixaErro.hidden = true;
    secaoResultado.hidden = false;

    document.getElementById('saida-f').textContent = r.entrada;
    document.getElementById('saida-df').textContent = r.resultado;

    // Monta a lista de passos
    listaPassos.innerHTML = '';
    if (r.passos.length === 0) {
      const li = document.createElement('li');
      li.innerHTML = '<strong>Constante</strong><span>Um número sozinho não muda, então a derivada é 0.</span>';
      listaPassos.appendChild(li);
    }
    r.passos.forEach(function (p) {
      const li = document.createElement('li');
      const titulo = document.createElement('strong');
      titulo.textContent = p.regra;
      const texto = document.createElement('span');
      texto.textContent = p.explicacao;
      li.appendChild(titulo);
      li.appendChild(texto);
      listaPassos.appendChild(li);
    });

    desenharGrafico();
    conferirPonto();
  } catch (erro) {
    // Mostra a mensagem de erro de forma amigável
    caixaErro.textContent = erro.message;
    caixaErro.hidden = false;
    secaoResultado.hidden = true;
  }
}

// Lê uma cor das variáveis do CSS (assim o gráfico acompanha o modo escuro)
function cor(nome) {
  return getComputedStyle(document.documentElement).getPropertyValue(nome).trim();
}

// Desenha f(x) e f'(x) no <canvas>, de x = -6 a x = 6.
function desenharGrafico() {
  if (!ultima) return;
  const ctx = canvas.getContext('2d');
  const L = canvas.width, A = canvas.height;
  const xMin = -6, xMax = 6;

  // 1) calcula os pontos das duas curvas
  const passosX = 400;
  const f = [], df = [];
  for (let i = 0; i <= passosX; i++) {
    const x = xMin + (xMax - xMin) * i / passosX;
    f.push([x, calcular(ultima.arvoreEntrada, x)]);
    df.push([x, calcular(ultima.arvoreResultado, x)]);
  }

  // 2) escolhe a escala vertical, ignorando valores gigantes
  const limite = 20;
  const valores = f.concat(df).map(p => p[1]).filter(v => isFinite(v) && Math.abs(v) < 1e6);
  valores.sort((a, b) => a - b);
  let yMin = -2, yMax = 2;
  if (valores.length > 5) {
    // usa os percentis 5% e 95% para não achatar o gráfico
    yMin = valores[Math.floor(valores.length * 0.05)];
    yMax = valores[Math.floor(valores.length * 0.95)];
    const folga = (yMax - yMin) * 0.15 || 1;
    yMin = Math.max(-limite, yMin - folga);
    yMax = Math.min(limite, yMax + folga);
    if (yMin > -1) yMin = -1;
    if (yMax < 1) yMax = 1;
  }

  // converte coordenadas da matemática em pixels
  const px = x => (x - xMin) / (xMax - xMin) * L;
  const py = y => A - (y - yMin) / (yMax - yMin) * A;

  ctx.clearRect(0, 0, L, A);

  // 3) eixos
  ctx.strokeStyle = cor('--suave');
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, py(0)); ctx.lineTo(L, py(0));
  ctx.moveTo(px(0), 0); ctx.lineTo(px(0), A);
  ctx.stroke();

  // marcas e números no eixo x
  ctx.fillStyle = cor('--suave');
  ctx.font = '12px sans-serif';
  for (let x = xMin; x <= xMax; x += 2) {
    if (x === 0) continue;
    ctx.fillText(String(x), px(x) - 4, Math.min(A - 4, py(0) + 14));
  }

  // 4) curvas (levanta a caneta quando o valor é inválido ou gigante)
  function curva(pontos, corLinha) {
    ctx.strokeStyle = corLinha;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    let desenhando = false;
    pontos.forEach(function (p, i) {
      const ok = isFinite(p[1]) && Math.abs(p[1]) < 1e6;
      const y = py(p[1]);
      const salto = i > 0 && desenhando && Math.abs(y - py(pontos[i - 1][1])) > A; // assíntota
      if (!ok || salto) { desenhando = false; return; }
      if (!desenhando) { ctx.moveTo(px(p[0]), y); desenhando = true; }
      else ctx.lineTo(px(p[0]), y);
    });
    ctx.stroke();
  }
  curva(f, cor('--tinta'));
  curva(df, cor('--margem'));
}

// Compara a derivada simbólica com uma conta numérica no ponto escolhido.
// Ideia: a derivada é a inclinação da reta tangente, que se aproxima por
// (f(x+h) - f(x-h)) / (2h) com h bem pequeno.
function conferirPonto() {
  if (!ultima) return;
  const x = parseFloat(campoPonto.value);
  const alvo = document.getElementById('conferencia');
  if (isNaN(x)) { alvo.textContent = 'Digite um número para x.'; return; }
  const h = 1e-5;
  const aproximada = (calcular(ultima.arvoreEntrada, x + h) - calcular(ultima.arvoreEntrada, x - h)) / (2 * h);
  const exata = calcular(ultima.arvoreResultado, x);
  if (!isFinite(exata) || !isFinite(aproximada)) {
    alvo.textContent = 'A função não está definida em x = ' + x + '. Tente outro valor.';
    return;
  }
  const fmt = v => (Math.round(v * 10000) / 10000).toString().replace('.', ',');
  alvo.textContent = "f′(" + x + ") pela fórmula = " + fmt(exata) + "  |  pela inclinação aproximada = " + fmt(aproximada);
}

// Eventos: quando o formulário é enviado ou o ponto muda.
formulario.addEventListener('submit', function (e) {
  e.preventDefault(); // não deixa a página recarregar
  calcularEMostrar();
});
campoPonto.addEventListener('input', conferirPonto);

// Ao abrir a página já mostramos um exemplo funcionando.
calcularEMostrar();
