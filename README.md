Live: https://pegasus-43-chi.vercel.app/

# Pegasus 43 – página de produto mobile (375 px first)

- **Stock:** "Pegasus Size and Stock Snapshot – 8 December 2026". São 26 tamanhos: 10 em stock, 7 com stock baixo e 9 esgotados (M 4.5, 6, 9, 10, 11.5, 14, 15, 15.5, 16).
- **Lighthouse mobile** (Slow 4G, CPU 4x, 375 × 812 @3x), no endereço Vercel: **100/100**, com FCP 0,9 s, LCP 0,9 s, CLS 0 e TBT 0 ms. Relatório em [evidence/lighthouse-mobile-vercel.html](evidence/lighthouse-mobile-vercel.html), com os dados em bruto em [evidence/lighthouse-mobile-vercel.json](evidence/lighthouse-mobile-vercel.json).
- **Screenshot do telemóvel com um tamanho tocado** (US M 8.5, "Only 3 left"): [evidence/phone-375-size-M8.5-tapped.png](evidence/phone-375-size-M8.5-tapped.png)
- **Prompt reutilizável para o próximo lançamento** (Vercel + Lighthouse mobile): [prompts/vercel-launch-and-lighthouse.md](prompts/vercel-launch-and-lighthouse.md)

Protótipo de UX de uma página de produto para telemóvel, construído a partir do plano da página e da lista de tamanhos e stock (`data.js`).

> Protótipo conceptual para estudo de UX. Sem afiliação nem aprovação da Nike, Inc. As imagens são placeholders e não é possível fazer compras reais.

## O que inclui
- Layout pensado para **375 px** de largura (margens de 16 px, conteúdo de 343 px), sem scroll horizontal e sem pinch-zoom.
- **Todos os botões têm 48 px** de altura (os botões de ícone têm 48 × 48 px).
- Grelha de tamanhos com 3 colunas (botões de 109 × 48 px a 375 px), ordenada por `display_order`, com seletor US M/W ↔ EU.
  - **Em stock:** botão normal. Depois de escolher, aparece "In stock".
  - **Stock baixo (≤ 5):** botão normal. Depois de escolher, aparece "Only N left".
  - **Esgotado:** cinzento e riscado, mas pode ser tocado e o botão muda para "Notify me".
  - Se carregar em "Add to Bag" sem tamanho, a página volta à grelha e mostra "Select a size" a vermelho.
  - Se uma etiqueta não couber em 14 px (por exemplo, com texto aumentado), passa para duas linhas em vez de ser cortada.
- Barra superior fixa que encolhe ao fazer scroll, galeria com swipe (duplo toque abre o zoom em ecrã inteiro), barra de compra inferior que aparece depois do botão "Add to Bag", acordeões, carrossel "You might also like" com cartões de 152 px.

## Ficheiros
| Ficheiro | Conteúdo |
|---|---|
| `index.html` | Estrutura da página |
| `styles.css` | Estilos (mobile first) |
| `app.js` | Lógica: tamanhos, stock, estados dos botões, galeria, barra inferior |
| `data.js` | A lista de tamanhos e stock (gerada a partir do JSON) |
| `speed-budget.json` | Os 3 limites do perfil Slow 4G: performance ≥ 90, a grelha mexe-se 0 px, botões de tamanho ≥ 48 px |
| `PERFORMANCE.md` | O que empurrava a grelha, o que mudou para o evitar, resultados e como repetir o teste |
| `perf/` | Testes reprodutíveis: grelha em Slow 4G (`npm run test:grid`), Lighthouse (`npm run test:lighthouse`) e gerador da grelha (`npm run build:grid`) |

## Testes em telemóvel lento
Ver [PERFORMANCE.md](PERFORMANCE.md). Resumo: com 375 × 812 @3x, Slow 4G e CPU 4x, a grelha aparece completa na primeira pintura e mexe-se **0 px**. O Lighthouse dá **100**.

```bash
npm install
npm test
```

## Como abrir num tamanho mobile
1. Abra o `index.html` no Chrome ou no Edge (funciona com duplo clique, sem servidor).
2. Carregue em **F12** e depois em **Ctrl+Shift+M** (no Mac: Cmd+Opt+I e Cmd+Shift+M) para ligar a barra de dispositivos.
3. No topo, escolha **iPhone SE** ou **iPhone 12 Pro**, ou escreva **375 × 812** em "Responsive".
4. Recarregue a página (F5) para o modo de toque ficar ativo.

Para ver no telemóvel: no GitHub, abra **Settings → Pages**, escolha **Deploy from a branch → main → / (root)** e abra no telemóvel o link que aparece.
