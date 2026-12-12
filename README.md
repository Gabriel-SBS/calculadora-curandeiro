# Enfermaria do Curandeiro

Fiz esta ferramenta para mesas de D&D 5e que usam a classe O Curandeiro, do *Guia de Xyleff Sualky para Coisas Impensáveis*, de Felix Klaus (p. 43 a 56). O Curandeiro cura sem magia, e quase tudo o que ele faz custa alguma coisa: usos do Kit de Primeiros Socorros, ramos de oito cores que vão de 5 a 150 PO, ou a poção anterior para fazer a próxima. Somar a cadeia até a Poção de Vitalidade ou lembrar quem já recebeu Acupuntura hoje toma tempo demais no meio da sessão. A página faz essas contas e mostra a página do livro de cada regra.

Ela fica em https://gabriel-sbs.github.io/calculadora-curandeiro/, num único `index.html` que também abre offline, igual à Oficina do Forjador e à Cozinha do Cozinheiro.

## O que tem na página

- **Botica:** você escolhe uma receita na busca, a quantidade e as cores de ramo, e o custo aparece à direita somando a cadeia inteira (a Cura Completa puxa a Suprema, a Superior, a Maior e a Menor). Abaixo ficam a lista de compras com o que falta e quantos dias leva, o estoque dos 8 ramos e o Hemograma. Vender lança o dinheiro na Carteira. A origem dos ramos (comprar, forrageados, do estoque ou comprar pronto) e o talento Artesão mudam o custo, como na Oficina e na Cozinha.
- **Enfermaria:** você escolhe o paciente e o tratamento e aperta Usar. O kit e os ramos saem sozinhos, e os limites por criatura, por dia e por descanso ficam marcados. Também tem a Consulta Grátis, que estreita a faixa de PV a cada resposta do Mestre, e o Trabalho Honesto.
- **Doutorado:** um painel por arquétipo. Tabela de sangue e Hemorragia do Hematologista, venenos pagos com PV do Dr. Morte, doses do Anestésico e do Ultra Energético do Farmacêutico, favores e serviços do Médico Clandestino, treinos do Personal Trainer.

Cada aba tem a sua cor e um fundo animado discreto, que liga e desliga no botão do topo. No Doutorado, a cor e o fundo seguem o arquétipo do personagem.

Na mesa, o Ctrl+K acha qualquer receita, tratamento ou ação. O Combate (Alt+B) conta rodadas e usa tratamentos de ação com um clique, e o Modo Sessão devolve um resumo pronto para o Discord no fim. Gastou kit ou dinheiro sem querer? O aviso embaixo da tela tem Desfazer por alguns segundos. O Resumo p/ Mestre copia o estado do personagem, e o Cartão PNG exporta a receita ou o tratamento para o Foundry e o Roll20.

A Ficha guarda os personagens, cada um com Carteira em PO/PP/PC, mais Caderno, Diário, Efeitos no Grupo, a Tabela 1–20 e o Imprimir / PDF. O Backup baixa um `.json` com todos eles. A Ponte leva e traz Carteira, os 8 ramos e o multiplicador de economia no mesmo pacote `bancada-pacote-v1` do Forjador e do Cozinheiro.

Cada mesa pode ter o próprio Homebrew (receitas e tratamentos novos) e o Modo Editor, que muda a venda, o kit, os ramos e o efeito do livro só naquela mesa. O Pacote da Mesa passa tudo isso para outro jogador. A Enciclopédia (Alt+E) junta tudo o que o livro e a mesa têm, com busca.

O ramo marrom segue o livro (Raiz, nível 10, p. 48). Cada forrageio que dá certo traz 1 Marrom para o estoque, e ele entra no lugar de qualquer cor que falte numa receita. Como não se compra, só vem do forrageio.

Todo dado da página tem um botão Rolar e um campo para digitar o que saiu na mesa. Isso vale para o Forragear, o Herbolário do dia, o Trabalho Honesto e os dados do Doutorado. Ao rolar no app, o resultado já vai copiado com cada dado e o total, pronto para colar no Discord e a mesa ver.

## Como montar o arquivo e rodar os testes

O `build.py` junta os módulos de `src/` no `index.html` único (`data/`, `core/`, `regras/` e `ui/`).

```bash
npm install          # só na primeira vez: baixa o Playwright
npm test             # monta o index.html, roda os testes de regras e os de tela
```

Os testes de tela abrem a página no Chrome ou no Edge que já estiver instalado e usam tudo como uma pessoa usaria. Para rodar só um pedaço: `node tests/e2e.js --only=botica,ponte`.

O que está em `src/core/` é igual nas três calculadoras e no molde. Para mudar algo ali, edite numa delas e rode `python tools/sincronizar.py --aplicar`, que copia para as outras e refaz o `index.html` de cada uma. O teste `nucleo.test.js` falha se alguma cópia ficar diferente. Os prints do Guia saem de `node tools/prints-guia.js`.

---

Conteúdo de fã, não oficial. *Dungeons & Dragons* é marca da Wizards of the Coast. A classe O Curandeiro e as regras de Herbalismo são do *Guia de Xyleff Sualky para Coisas Impensáveis*, de Felix Klaus.
