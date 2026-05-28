---
name: design-refs-analyzer
description: Analisa visualmente uma pasta com imagens de referência (Pinterest, Dribbble, screenshots, qualquer fonte) e produz um relatório estruturado por imagem (objeto hero, layout, mood, paleta, tipografia, copy presente) + galeria HTML filtrável. Cross-platform (macOS + Windows). USE quando o usuário tiver uma pasta com refs visuais e quiser entender, catalogar ou curar para um briefing. NÃO baixa, NÃO gera arte — só analisa e organiza.
---

# design-refs-analyzer — Análise visual de pasta com refs

Skill de **propósito único**: dado um caminho de pasta com imagens de referência, produz um inventário + análise visual estruturada de cada uma + relatório HTML filtrável.

**Não baixa imagens** (use `pinterest-board-download` pra isso).
**Não gera artes** (use `social-design` pra isso).
**Só ANALISA o que já está local.**

## Quando invocar

- "Analisa essa pasta de refs"
- "Cataloga essas imagens"
- "Quais layouts tem nessa pasta?"
- "Olha essas refs e me diz qual usar pra [briefing]"
- "Faz um inventário visual dessa pasta"
- "Categoriza essas imagens por mood/cor/layout"
- Usuário aponta uma pasta com refs e quer entender o que tem

## Quando NÃO invocar

- Pra baixar refs do Pinterest → `pinterest-board-download`
- Pra gerar arte/criativo a partir das refs → `social-design`
- Pra extrair design tokens de URL → `design-md`
- Análise de só 1-2 imagens isoladas → leia direto via Read tool

## Workflow (3 passos)

### Passo 1 · Inventário automático

```bash
node ~/.claude/skills/design-refs-analyzer/inventory.js <caminho-da-pasta>
```

Saída: `<pasta>/_inventory.json` com pra cada imagem:
- `file` — nome do arquivo
- `width`, `height` — dimensões
- `aspectRatio` — categoria (`4:5`, `9:16`, `1:1`, `16:9`, `3:4`, `2:3`, `tall`, `wide`, `near-square`)
- `sizeKB` — tamanho em KB
- `ext` — extensão

Funciona em macOS e Windows (Node puro, dep `image-size` pure-JS).

### Passo 2 · Análise visual pelo Claude

Pra cada imagem do inventário, **o Claude usa o Read tool** e extrai estruturado:

```json
{
  "file": "678706_abc.png",
  "hero": "notepad | clipboard | poster | lâmpada | pessoa | objeto-X | tipografia | foto-cena",
  "layout": "centered | split-50-50 | split-horizontal | split-vertical | grid | full-bleed | overlay | stacked",
  "mood": "editorial-premium | dark-cinematic | minimal | brutalist | documentary | aspirational | tech | playful | corporate",
  "palette": ["#hex1", "#hex2", "#hex3"],
  "typography": "geometric-sans-bold | humanist-sans | serif-display | mono-caps | mixed",
  "copy": "texto literal visível na imagem",
  "language": "pt-BR | en | es | other",
  "catalogMatch": "notepad-countdown | clipboard-marker | poster-plywood | etc | nenhum",
  "fitFor": ["awareness", "conversion", "authority", "educational", "countdown", "comparative"],
  "notes": "1 linha de observação livre"
}
```

Salvar cada análise em `<pasta>/_analyses/<file-basename>.json`.

**Eficiência:** processar em batches de 6-10 imagens em paralelo via Read tool (não 1 a 1).

### Passo 3 · Report HTML

```bash
node ~/.claude/skills/design-refs-analyzer/build-report.js <caminho-da-pasta>
```

Saída: `<pasta>/_report.html` — galeria dark mode com:
- Grid responsivo
- Filtros por: aspect ratio, hero object, layout, mood, idioma
- Cada card mostra thumb + análise estruturada lateral
- Click abre modal full size
- Sort por: nome, tamanho, aspect ratio

## Estrutura da skill

```
~/.claude/skills/design-refs-analyzer/
├── SKILL.md            # Este arquivo
├── README.md           # Doc humano (instalação + uso)
├── package.json        # Dependências
├── inventory.js        # Passo 1 — lista + metadata
├── build-report.js     # Passo 3 — HTML report
└── install.sh          # Opcional setup macOS/Linux
```

## Cross-platform

Roda em **macOS, Linux e Windows**:
- Node.js puro (sem Playwright, sem Chrome)
- Único dep: `image-size` (pure JS, sem binários nativos)
- Paths via `path.join()` (sem barra forward hardcoded)
- Sem comandos shell Unix-only

### Instalação primeira vez

```bash
cd ~/.claude/skills/design-refs-analyzer
npm install
```

Em Windows, o mesmo comando funciona no PowerShell, CMD ou Git Bash.

## Compartilhar a skill

A pasta `~/.claude/skills/design-refs-analyzer/` é self-contained. Pra compartilhar com outra pessoa:

1. Copiar a pasta inteira (ou zipar)
2. Destinatário coloca em `~/.claude/skills/design-refs-analyzer/` (Mac/Linux) ou `%USERPROFILE%\.claude\skills\design-refs-analyzer\` (Windows)
3. `cd` na pasta e `npm install`
4. Pronto

Alternativa: criar repo GitHub e instruir `git clone` direto no diretório `.claude/skills/`.

## Output exemplo

Pra uma pasta com 100 refs do Pinterest, o relatório final tem:
- Inventário JSON com 100 entradas (passo 1)
- 100 análises individuais JSON (passo 2 — Claude lê visualmente)
- 1 HTML report filtrável (passo 3)

Tempo: ~2-3 min de inventário + análise visual (depende do batch size do Claude) + 1 seg pra gerar HTML.

## Limitações

- **Análise depende do Claude lendo as imagens.** Sem o Claude rodando, só tem inventário (sem análise visual). É a natureza do design — análise visual qualitativa é cognitiva, não programática.
- **Não detecta paletas automaticamente** via código (poderia, mas a percepção do Claude via Vision é mais útil pra fins de curadoria).
- **Não usa ML local** — toda análise vem do Claude. Pra processar 1000+ refs, dividir em lotes ou rodar headless via API.
