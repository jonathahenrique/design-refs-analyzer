# design-refs-analyzer

Skill do Claude Code que **analisa visualmente uma pasta com imagens de referência** (Pinterest, Dribbble, screenshots, qualquer fonte) e produz inventário estruturado + relatório HTML filtrável.

**Não baixa, não gera arte — só ANALISA o que já está local.**

## Pra que serve

Você tem uma pasta cheia de refs visuais (200 pins do Pinterest, screenshots de Dribbble, mockups de cliente). Quer:

- Saber o que tem na pasta sem abrir cada arquivo
- Categorizar por mood, layout, paleta, hero object
- Filtrar pra achar "todas as refs minimalistas com tipografia bold em PT-BR"
- Curar 5-10 refs específicas pra um briefing
- Reusar análise em sessões futuras (cache estruturado)

## Instalação

### macOS / Linux

```bash
mkdir -p ~/.claude/skills
cd ~/.claude/skills
git clone <url-do-repo> design-refs-analyzer
# ou: copiar a pasta manualmente
cd design-refs-analyzer
npm install
```

### Windows (PowerShell ou Git Bash)

```powershell
mkdir $env:USERPROFILE\.claude\skills -Force
cd $env:USERPROFILE\.claude\skills
git clone <url-do-repo> design-refs-analyzer
cd design-refs-analyzer
npm install
```

Requer Node.js 16+. Único dep: `image-size` (pure JS, sem binários nativos).

## Uso

A skill é invocada pelo Claude automaticamente quando você pede análise de uma pasta. Mas você também pode rodar manualmente:

### 1. Inventário (Node)

```bash
node ~/.claude/skills/design-refs-analyzer/inventory.js /caminho/pasta-de-refs
```

Gera `<pasta>/_inventory.json` com lista + dimensões + aspect ratio + tamanho de cada imagem.

### 2. Análise visual (Claude)

Pede pro Claude: *"Analisa as refs em /caminho/pasta-de-refs"*. Ele lê cada imagem via Vision e salva análise estruturada em `<pasta>/_analyses/*.json`.

Cada análise contém:

```json
{
  "file": "abc.png",
  "hero": "notepad",
  "layout": "centered",
  "mood": "editorial-premium",
  "palette": ["#0c1119", "#dc2626", "#faf8f5"],
  "typography": "geometric-sans-bold",
  "copy": "QUEM NÃO MODERNIZA, FICA PARA TRÁS.",
  "language": "pt-BR",
  "catalogMatch": "highlighter-minimal",
  "fitFor": ["awareness", "authority"],
  "notes": "Single highlighter prop, paper warm BG"
}
```

### 3. Relatório HTML

```bash
node ~/.claude/skills/design-refs-analyzer/build-report.js /caminho/pasta-de-refs
```

Gera `<pasta>/_report.html` — galeria dark mode filtrável por:
- Aspect ratio (4:5, 9:16, 1:1, 16:9, etc.)
- Hero object (notepad, clipboard, lâmpada, pessoa, etc.)
- Layout (centered, split, grid, etc.)
- Mood (editorial-premium, dark-cinematic, minimal, etc.)
- Idioma (pt-BR, en, es)
- Busca livre (copy/notes)

Abre direto no navegador.

## Cross-platform

Testado em:
- macOS (Apple Silicon + Intel)
- Linux (Ubuntu/Debian)
- Windows 10/11 (PowerShell, CMD, Git Bash)

Node.js puro, sem dependências nativas, sem comandos shell Unix-only. Paths via `path.join()`.

## O que NÃO faz

- ❌ Baixar refs do Pinterest → use `pinterest-board-download`
- ❌ Gerar artes/criativos → use `social-design`
- ❌ Extrair design tokens de URL → use `design-md`
- ❌ Detectar paletas automaticamente via código (poderia, mas a percepção do Claude via Vision é mais rica)

## Compartilhar a skill

A pasta `~/.claude/skills/design-refs-analyzer/` é self-contained. Pra compartilhar:

1. **Via GitHub**: criar repo, `git push`, destinatário faz `git clone` em `~/.claude/skills/`
2. **Via ZIP**: `zip -r design-refs-analyzer.zip ~/.claude/skills/design-refs-analyzer/`, destinatário extrai
3. **Via copy**: copiar a pasta inteira pra `~/.claude/skills/` em outra máquina

Em todos os casos, destinatário precisa rodar `npm install` uma vez na pasta da skill.

## Estrutura

```
design-refs-analyzer/
├── SKILL.md          # Instruções pro Claude (workflow de 3 passos)
├── README.md         # Esse arquivo
├── package.json      # Único dep: image-size
├── inventory.js      # Passo 1 — lista + metadata
└── build-report.js   # Passo 3 — HTML report
```

## Licença

MIT.
