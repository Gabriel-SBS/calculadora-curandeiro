"""Empacota src/ em um único index.html (GitHub Pages + uso offline por duplo-clique).

Uso:
  python build.py
"""
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "src"

# A ordem importa: todos os arquivos viram uma função só, então cada camada
# só pode usar o que veio antes dela na hora de rodar.
#   data/   catálogos do Guia (sem lógica)
#   core/   utilitários sem regra de jogo (util.js não toca no DOM)
#   regras/ contas puras sobre o estado; são estas que os testes chamam
#   ui/     cada aba lê a tela, chama regras/ e desenha o resultado
APP_PARTS = [
    SRC / "core" / "ramos.js",
    SRC / "data" / "herbalismo.js",
    SRC / "data" / "classe.js",
    SRC / "data" / "receitas.js",
    SRC / "data" / "arquetipos.js",
    SRC / "data" / "novidades.js",
    SRC / "core" / "util.js",
    SRC / "core" / "icones.js",
    SRC / "core" / "rolador.js",
    SRC / "core" / "movimento.js",
    SRC / "regras" / "estado.js",
    SRC / "regras" / "comum.js",
    SRC / "regras" / "curandeiro.js",
    SRC / "regras" / "carteira.js",
    SRC / "regras" / "bancada-ponte.js",
    SRC / "regras" / "perfis.js",
    SRC / "regras" / "integracoes.js",
    SRC / "regras" / "mesas.js",
    SRC / "core" / "combo.js",
    SRC / "core" / "campo-moeda.js",
    SRC / "core" / "menu-sel.js",
    SRC / "core" / "notas-md.js",
    SRC / "ui" / "mesas-carga.js",
    SRC / "ui" / "abas.js",
    SRC / "ui" / "ficha.js",
    SRC / "ui" / "botica.js",
    SRC / "ui" / "enfermaria.js",
    SRC / "ui" / "doutorado.js",
    SRC / "ui" / "dados.js",
    SRC / "ui" / "diagnostico.js",
    SRC / "ui" / "integracoes.js",
    SRC / "ui" / "mesa.js",
    SRC / "ui" / "caderno.js",
    SRC / "ui" / "conteudo.js",
    SRC / "core" / "novidades.js",
    SRC / "ui" / "embed.js",
    SRC / "ui" / "atalhos.js",
    SRC / "ui" / "particulas.js",
]

MARCADORES = ("{{STYLES}}", "{{APP_JS}}", "{{CONTROLES_JS}}", "{{TEMA_JS}}")


# CSS: cores da classe, telas do app e o bloco igual nas três (core/comum.css)
CSS_PARTS = ["tema.css", "styles.css", "core/comum.css"]


def read(path: Path) -> str:
    return path.read_text(encoding="utf-8")


def build() -> Path:
    template = read(SRC / "template.html")
    app_js = "\n".join(read(p).rstrip("\n") for p in APP_PARTS)

    out = (
        template
        .replace("/* {{STYLES}} */", "".join(read(SRC / p) for p in CSS_PARTS), 1)
        .replace("/* {{APP_JS}} */", app_js, 1)
        .replace("/* {{CONTROLES_JS}} */", read(SRC / "core" / "controles.js").rstrip("\n"), 1)
        .replace("/* {{TEMA_JS}} */", read(SRC / "core" / "tema.js").rstrip("\n"), 1)
    )

    for marker in MARCADORES:
        if marker in out:
            raise RuntimeError(f"Placeholder não substituído: {marker}")

    target = ROOT / "index.html"
    target.write_text(out, encoding="utf-8", newline="\n")
    print(f"Gerado: {target} ({target.stat().st_size:,} bytes, {out.count(chr(10)) + 1} linhas)")
    return target


if __name__ == "__main__":
    build()
