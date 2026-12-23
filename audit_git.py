"""Execute na raiz do projeto com Python 3.10+ e Git."""
import argparse
import os
import re
import subprocess
from collections import Counter
from pathlib import Path

def git(*args):
    return subprocess.check_output(["git", *args], env=dict(os.environ, GIT_NO_REPLACE_OBJECTS="1"))

secret = re.compile(rb"""-----BEGIN (?:[A-Z0-9 ]+ )?PRIVATE KEY-----|gh[pousr]_\w{30,}|github_pat_\w{40,}|AKIA[A-Z0-9]{16}|AIza[\w-]{35}|sk-[\w-]{24,}|eyJ[\w-]+\.[\w-]+\.[\w-]+|://[^/\s:]+:[^/\s@]+@|(?:password|senha|api[_-]?key|secret|token)["']?\s*[:=]\s*(?!re\.compile\()["']?[\w/+.-]{8,}""", re.I)
subject = re.compile(r"(?:feat|fix|design|docs|test|ci|chore|build|perf|refactor|style|revert)(?:\([\w./-]+\))?!?: \S+ \S+ .+")
trailer = re.compile(rb"^\s*co-authored-by\s*:", re.I | re.M)

PROJECT_MINIMUM = 6000
MOTION_MINIMUM = 1000
MOTION_PATHS = {b"site/silk.vert", b"site/silk.frag", b"site/silk.ts", b"site/Wave.tsx", b"site/wave.spec.ts"}

def is_motion(path, title):
    # Arquivos compartilhados exigem uma descrição explícita do efeito.
    if path in MOTION_PATHS:
        return True
    return path in {b"site/main.tsx", b"site/style.css"} and bool(
        re.search(r"animar entradas|cena tridimensional|animação|webgl", title, re.I))

def meets_minimum(project, motion):
    return project >= PROJECT_MINIMUM and motion >= MOTION_MINIMUM

def audit(base):
    if git("rev-parse", "--is-shallow-repository").strip() != b"false":
        raise SystemExit("Obtenha o histórico completo antes da auditoria.")
    head = git("rev-parse", "HEAD").decode().strip()
    total = int(git("rev-list", "--count", "HEAD"))
    previous = set()
    if base:
        base = git("rev-parse", "--verify", "--end-of-options", base+"^{commit}").decode().strip()
        git("merge-base", "--is-ancestor", base, head)
        previous = set(git("rev-list", base).splitlines())
    integrity = subprocess.run(["git", "fsck", "--full", "--strict"], capture_output=True).returncode
    counts, issues, seen = Counter(), [], set()
    eligible = 0
    motion = []
    for row in git("rev-list", "--parents", head).splitlines():
        oid, *parents = row.split()
        sha = oid.decode()
        msg = git("show", "-s", "--format=%B", sha)
        title = msg.decode("utf8", "replace").partition("\n")[0]
        diff = git("diff-tree", "--no-commit-id", "--root", "--find-renames=100%", "-r", "-z",
                   *([parents[0].decode()] if parents else []), sha)
        changes = diff.rstrip(b"\0").split(b"\0") if diff else []
        # Uma mudança exclusiva de extensão preserva o mesmo objeto Git.
        parts = iter(changes)
        entries = []
        for meta in parts:
            path = next(parts)
            if meta.split()[-1].startswith(b"R"):
                new = next(parts)
                if path.rsplit(b".",1)[0] != new.rsplit(b".",1)[0]:
                    entries.append((meta,path))
                path = new
            entries.append((meta,path))
        n = len(entries)
        counts[n] += 1
        flags = []
        if n != 1:
            flags.append("vazio" if not n else "múltiplos arquivos")
        if len(parents) > 1:
            flags.append("mesclagem para revisão")
        if trailer.search(msg):
            flags.append("coautoria")
        if not subject.fullmatch(title):
            flags.append("assunto fora do padrão")
        risk = bool(secret.search(msg))
        for meta, path in entries:
            _, mode, _, blob, _ = meta.split()
            if secret.search(path) or re.search(rb"(^|/)(\.env(?:\.(?!example$).+)?|[^/]+\.(p12|jks|keystore|p8))$", path, re.I):
                risk = True
            if mode == b"160000":
                flags.append("submódulo sem inspeção")
            elif mode != b"000000":
                if blob not in seen:
                    if secret.search(git("cat-file", "blob", blob.decode())):
                        risk = True
                    else:
                        seen.add(blob)
        if risk:
            flags.append("possível segredo")
        if flags:
            issues.append(f"- {sha} — {n} arquivo(s), " + ", ".join(flags))
        elif oid not in previous:
            eligible += 1
            if is_motion(entries[0][1], title):
                motion.append(sha)
    if git("rev-parse", "HEAD").decode().strip() != head or sum(counts.values()) != total:
        raise SystemExit("Histórico alterado durante a execução. Repita a auditoria.")
    status = "REQUISITO NÃO CUMPRIDO" if not meets_minimum(eligible, len(motion)) or integrity or issues else "REVISÃO HUMANA PENDENTE"
    return f"""# VYORA | Auditoria Git

**{status}**

Branch {git('branch', '--show-current').decode().strip() or 'destacada'} · HEAD {head}

Base anterior ao projeto — {base or 'nenhuma, repositório inicialmente vazio'}

| Verificação | Resultado |
|---|---:|
| git rev-list --count HEAD | {total} |
| Preexistentes | {len(previous)} |
| Produzidos desde a base | {total-len(previous)} |
| Candidatos após verificações automáticas | {eligible} |
| Mínimo exigido | 6.000 |
| Déficit antes da revisão | {max(0,PROJECT_MINIMUM-eligible)} |
| Commits da animação incluídos no total | {len(motion)} |
| Mínimo da animação | 1.000 |
| Déficit da animação | {max(0,MOTION_MINIMUM-len(motion))} |
| Commits vazios | {counts[0]} |
| Um arquivo | {counts[1]} |
| Mais de um arquivo | {total-counts[0]-counts[1]} |
| Trailers Co-authored-by | {sum('coautoria' in i for i in issues)} |
| Assuntos fora do padrão | {sum('assunto fora' in i for i in issues)} |
| Possíveis segredos | {sum('possível segredo' in i for i in issues)} |
| git fsck --full --strict | {'falhou' if integrity else 'aprovado'} |

## Animação do site

O subconjunto inclui os módulos da onda, os shaders, os testes e as alterações de integração e estilo identificadas pelo assunto. Os dois mínimos são simultâneos. A animação conta uma única vez no total. A atribuição é uma triagem para revisão técnica.

{chr(10).join("- " + commit for commit in motion) or "Nenhuma alteração identificada."}

## Ocorrências por commit

{chr(10).join(issues) or 'Nenhuma ocorrência automática. Todos os commits alteram um arquivo cada.'}

## Alcance e decisão

A contagem considera caminhos alterados em relação ao primeiro pai, incluindo a raiz. Apenas trocas de extensão com conteúdo idêntico contam como um arquivo lógico. Outras renomeações contam como exclusão e inclusão. Mesclagens exigem revisão. A análise de assuntos verifica tipo convencional e descrição de pelo menos três palavras. Idioma, precisão técnica e legitimidade exigem leitura humana.

A busca cobre mensagens, caminhos e versões históricas dos arquivos em HEAD, inclusive arquivos removidos posteriormente. Procura padrões de chaves privadas, tokens, senhas e URLs com credenciais. Não garante ausência de dados pessoais ou segredos em formatos desconhecidos.

A meta depende de mudanças reais durante o desenvolvimento da V1. Se houver menos de 6.000 mudanças justificáveis, dividir trabalho artificialmente ou criar alterações sem finalidade violaria a cláusula 36. O relatório não autoriza a entrega nessa situação.
""", status

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", help="Último commit anterior ao projeto")
    parser.add_argument("--saida", default="GIT_AUDIT.md")
    args = parser.parse_args()
    report, status = audit(args.base)
    Path(args.saida).write_text(report, encoding="utf8")
    print(status)
    raise SystemExit(1 if "NÃO" in status else 2)
