// Testes: compara a derivada simbólica com a derivada numérica (diferença finita).
const { lerExpressao, derivarTexto, calcular } = require('../derivadas.js');
const casos = ['x^2','3x^4-2x+7','5','x','sin(x)','cos(2x)','x^2*sin(x)','(x^2+1)/(x-3)','e^(3x)','2^x','ln(x^2+1)',
 'sqrt(x)','sqrt(1+x^2)','tan(x)','arctan(x)','x^x','sin(x)^2','(2x+1)^5','-x^3','x*e^x','exp(2x)','1/x','x^(-2)','sen(x)*cos(x)','3.5x^2','sin(cos(x))','x/(x^2+1)','pi*x','e^x*ln(x)','x^2^2'];
let ok = 0, falhas = 0;
for (const c of casos) {
  try {
    const r = derivarTexto(c);
    const f = lerExpressao(c);
    let maxErro = 0, pontos = 0;
    for (const x of [0.7, 1.3, 2.1, 2.9, 4.2]) {
      const h = 1e-6;
      const num = (calcular(f, x + h) - calcular(f, x - h)) / (2 * h);
      const sim = calcular(r.arvoreResultado, x);
      if (!isFinite(num) || !isFinite(sim)) continue;
      pontos++;
      maxErro = Math.max(maxErro, Math.abs(num - sim) / Math.max(1, Math.abs(num)));
    }
    if (pontos === 0 || maxErro > 1e-4) { falhas++; console.log('FALHA', c, '->', r.resultado, maxErro, pontos); }
    else { ok++; console.log('ok   ', c.padEnd(18), "→", r.resultado); }
  } catch (e) { falhas++; console.log('ERRO ', c, e.message); }
}
for (const ruim of ['', '2+', '(x', 'foo(x)', 'x $ 2']) {
  try { derivarTexto(ruim); falhas++; console.log('deveria dar erro:', ruim); }
  catch (e) { ok++; console.log('erro esperado:', JSON.stringify(ruim), '->', e.message); }
}
console.log(`\n${ok} ok, ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
