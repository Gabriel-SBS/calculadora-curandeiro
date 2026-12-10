# Enfermaria do Curandeiro

Estou fazendo esta ferramenta para mesas de D&D 5e que usam a classe O Curandeiro, do *Guia de Xyleff Sualky para Coisas Impensáveis*, de Felix Klaus (p. 43 a 56). O Curandeiro cura sem magia, e quase tudo o que ele faz custa alguma coisa: usos do Kit de Primeiros Socorros, ramos de oito cores que vão de 5 a 150 PO, ou a poção anterior para fazer a próxima. Somar a cadeia até a Poção de Vitalidade ou lembrar quem já recebeu Acupuntura hoje toma tempo demais no meio da sessão. A página vai fazer essas contas e mostrar a página do livro de cada regra.

Ainda não tem versão para usar. Quando a primeira sair, ela fica em https://gabriel-sbs.github.io/calculadora-curandeiro/, num único `index.html` que abre offline, igual à Oficina do Forjador e à Cozinha do Cozinheiro.

## O que vai ter na página

- Botica: as receitas do Herbalismo (p. 148 a 150) e as que só o Curandeiro cria, com o custo em ramos e em PO, a cadeia das poções de cura somada e a troca por ramo marrom a partir do nível 10.
- Enfermaria: Estabilização Rápida, Pré-Medicação, Acupuntura e os outros tratamentos com o custo de cada uso, os limites por criatura (por dia, por descanso) e o Trabalho Honesto ligado à Carteira.
- Doutorado: um painel para cada arquétipo. Compatibilidade sanguínea do Hematologista, venenos pagos com PV do Dr. Morte, a vulnerabilidade que cresce a cada dose do Farmacêutico, os favores do Médico Clandestino e os treinos de 24 horas do Personal Trainer.

Personagens, Carteira, Backup e a Ponte com o Forjador e o Cozinheiro (Carteira, 8 Ramos e Regras de Economia) entram do mesmo jeito que nas outras duas. Nenhum botão rola dados: a tela mostra a fórmula e você anota o que tirou na mesa.

## Como montar o arquivo e rodar os testes

O `build.py` junta os módulos de `src/` no `index.html` único (`data/`, `core/`, `regras/` e `ui/`). Por enquanto a página só tem as três abas vazias.

```bash
python build.py
node --test tests/curandeiro.test.js
```

Parte dos arquivos é cópia exata da Oficina do Forjador. Com as duas pastas lado a lado, um dos testes avisa se alguma cópia divergiu.

---

Conteúdo de fã, não oficial. *Dungeons & Dragons* é marca da Wizards of the Coast. A classe O Curandeiro e as regras de Herbalismo são do *Guia de Xyleff Sualky para Coisas Impensáveis*, de Felix Klaus.
