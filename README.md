# 🧮 Calculadora de Derivadas

Uma calculadora de derivadas de **Cálculo I** que não mostra só a resposta: ela mostra **cada regra usada, passo a passo**, desenha o gráfico de `f(x)` e `f'(x)` e ainda confere o resultado numericamente.

Feita só com **HTML, CSS e JavaScript puros** (sem bibliotecas, sem instalar nada).

## ✨ O que ela faz

- Lê funções escritas do jeito natural: `3x^4 - 2x + 7`, `x^2 * sin(x)`, `(x^2+1)/(x-3)`
- Aplica e explica as regras: soma, diferença, constante, **produto**, **quociente**, **potência**, **cadeia**, exponencial e logarítmica
- Conhece `sin`, `cos`, `tan`, `ln`, `exp`, `sqrt`, `arctan` e as constantes `e` e `pi`
- Simplifica o resultado (ex.: `10(2x + 1)^4` em vez de uma bagunça)
- Desenha `f(x)` (azul) e `f'(x)` (vermelho)
- **Confere num ponto**: compara a fórmula com a inclinação aproximada da reta tangente
- Modo claro e escuro automático, funciona no celular

## ▶️ Como usar

1. Baixe a pasta do projeto.
2. Dê dois cliques no arquivo `index.html` (abre no navegador).
3. Digite uma função e clique em **Derivar**, ou clique em um dos exemplos.

Para publicar no GitHub Pages: suba os arquivos para um repositório, vá em *Settings → Pages* e escolha a branch principal.

## 🗂️ Arquivos

| Arquivo | Para que serve |
|---|---|
| `index.html` | A estrutura da página |
| `style.css` | As cores e o visual de caderno quadriculado |
| `derivadas.js` | O "cérebro": lê a função, deriva, simplifica |
| `script.js` | Liga a página ao cérebro, desenha o gráfico |
| `testes/testar.js` | Testes automáticos (rodam no Node.js) |

## 📚 O que você aprende lendo o código

Leia o `derivadas.js` de cima para baixo. Ele conta uma história em 7 partes:

1. **Árvores de expressão**: `2*x + 1` vira uma árvore de objetos.
2. **Parser**: como o computador "lê" uma conta respeitando a ordem das operações.
3. **Recursão**: derivar `u·v` chama a função de novo para `u` e para `v`.
4. **Regras de derivação** viradas em código (`switch` / `case`).
5. **Simplificação**: regras como `0 + a = a` e `1·a = a`.
6. **Testes**: comparar a derivada exata com `(f(x+h) − f(x−h)) / 2h`.
7. **Canvas**: desenhar um gráfico em JavaScript (`script.js`).

## 🧪 Testes

Com o [Node.js](https://nodejs.org) instalado:

```bash
node testes/testar.js
```

Ele testa 30 funções comparando a derivada calculada com a numérica, e confere as mensagens de erro.

## 🛠️ Tecnologias

HTML5 · CSS3 · JavaScript (ES6) · Canvas API

## 💡 Ideias para evoluir

- Derivadas de segunda ordem (`f''`)
- Mais funções: `sec`, `arcsin`, `sinh`
- Mostrar a reta tangente no gráfico
- Mostrar as contas em notação matemática bonita (KaTeX)
