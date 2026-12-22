import os
import tempfile
import unittest
from pathlib import Path
from audit_git import audit, git

class Auditoria(unittest.TestCase):
    def test_historico_com_violacoes(self):
        with tempfile.TemporaryDirectory() as pasta:
            anterior = os.getcwd()
            try:
                os.chdir(pasta)
                git("init", "-q")
                git("config", "user.name", "Teste")
                git("config", "user.email", "teste@example.invalid")
                git("config", "commit.gpgsign", "false")
                Path("a").write_text("original")
                git("add", "a")
                git("commit", "-qm", "docs: registrar estado anterior")
                base = git("rev-parse", "HEAD").decode().strip()
                git("commit", "--allow-empty", "-qm", "update", "-m", "Co-authored-by: Teste")
                valor = "ghp_" + "X"*36
                Path("a").write_text(valor)
                Path("b").write_text("teste")
                git("add", "a", "b")
                git("commit", "-qm", "test: verificar dados temporários")
                git("rm", "a")
                git("commit", "-qm", "test: remover dados temporários")
                report, status = audit(base)
                self.assertIn("NÃO CUMPRIDO", status)
                self.assertNotIn(valor, report)
                for label in ("Preexistentes", "Commits vazios", "Mais de um arquivo",
                              "Trailers Co-authored-by", "Assuntos fora do padrão",
                              "Possíveis segredos", "Candidatos após verificações automáticas"):
                    self.assertIn(f"| {label} | 1 |", report)
            finally:
                os.chdir(anterior)
