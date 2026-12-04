"""
gerar_icones.py — cria os ícones PNG do app (um "check" branco sobre azul).

Usa só a biblioteca padrão do Python (sem instalar nada).
Como rodar, a partir da pasta do projeto:
    python ferramentas/gerar_icones.py
"""

import math
import os
import struct
import zlib

COR_FUNDO = (79, 109, 245)   # #4f6df5
COR_CHECK = (255, 255, 255)

# Pontos do "check" em proporção do tamanho (0 a 1)
PONTOS = [(0.30, 0.52), (0.44, 0.66), (0.71, 0.37)]
ESPESSURA = 0.085  # metade da largura do traço, em proporção


def distancia_segmento(px, py, ax, ay, bx, by):
    """Distância do ponto P até o segmento AB."""
    dx, dy = bx - ax, by - ay
    t = max(0.0, min(1.0, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
    cx, cy = ax + t * dx, ay + t * dy
    return math.hypot(px - cx, py - cy)


def gerar(tamanho):
    linhas = []
    for y in range(tamanho):
        linha = bytearray([0])  # cada linha do PNG começa com o tipo de filtro (0)
        for x in range(tamanho):
            px, py = (x + 0.5) / tamanho, (y + 0.5) / tamanho
            d = min(
                distancia_segmento(px, py, *PONTOS[i], *PONTOS[i + 1])
                for i in range(len(PONTOS) - 1)
            )
            # Borda suave (anti-serrilhado) de ~1 pixel
            cobertura = max(0.0, min(1.0, (ESPESSURA - d) * tamanho + 0.5))
            cor = [round(f + (c - f) * cobertura) for f, c in zip(COR_FUNDO, COR_CHECK)]
            linha.extend(cor)
        linhas.append(bytes(linha))
    return png(tamanho, tamanho, b"".join(linhas))


def png(largura, altura, dados_brutos):
    def bloco(tipo, conteudo):
        return (
            struct.pack(">I", len(conteudo)) + tipo + conteudo
            + struct.pack(">I", zlib.crc32(tipo + conteudo) & 0xFFFFFFFF)
        )

    cabecalho = struct.pack(">IIBBBBB", largura, altura, 8, 2, 0, 0, 0)  # RGB 8 bits
    return (
        b"\x89PNG\r\n\x1a\n"
        + bloco(b"IHDR", cabecalho)
        + bloco(b"IDAT", zlib.compress(dados_brutos, 9))
        + bloco(b"IEND", b"")
    )


if __name__ == "__main__":
    pasta = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "icons")
    os.makedirs(pasta, exist_ok=True)
    for t in (180, 192, 512):
        caminho = os.path.join(pasta, f"icon-{t}.png")
        with open(caminho, "wb") as f:
            f.write(gerar(t))
        print("criado:", os.path.normpath(caminho))
