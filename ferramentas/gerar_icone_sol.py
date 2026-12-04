"""
gerar_icone_sol.py — cria os ícones do app: um SOL com um rosto no meio,
tudo em estilo pixelizado (pixel art).

Precisa da biblioteca Pillow (já instalada neste computador).
Como rodar, a partir da pasta do projeto:
    python ferramentas/gerar_icone_sol.py

A foto usada é ferramentas/rosto.png. Para trocar o rosto, substitua esse
arquivo e ajuste RECORTE_ROSTO (a área da foto que vai dentro do sol).
"""

import math
import os

from PIL import Image, ImageDraw, ImageEnhance

PASTA = os.path.dirname(os.path.abspath(__file__))
FOTO = os.path.join(PASTA, "rosto.png")

GRADE = 64            # o ícone tem 64 x 64 "pixels grandes"
DESENHO = 480         # desenha em alta resolução e depois reduz para a grade

RECORTE_ROSTO = (35, 10, 275, 250)   # (esquerda, topo, direita, base) na foto

COR_CEU_TOPO = (255, 120, 70)    # laranja do pôr do sol
COR_CEU_BASE = (255, 196, 92)    # amarelo quente
COR_RAIO = (255, 236, 110)       # raios do sol
COR_BORDA = (255, 170, 30)       # anel em volta do rosto

# Tamanhos em proporção do ícone (0 a 1). Tudo fica dentro dos 80% centrais,
# para não ser cortado quando o celular arredonda o ícone.
RAIO_ROSTO = 0.27
RAIO_ANEL = 0.305
RAIO_PONTA = 0.43     # até onde vão os raios
QTD_RAIOS = 12


def ceu():
    """Fundo em degradê de cima para baixo."""
    img = Image.new("RGB", (DESENHO, DESENHO))
    d = ImageDraw.Draw(img)
    for y in range(DESENHO):
        t = y / (DESENHO - 1)
        cor = tuple(round(a + (b - a) * t) for a, b in zip(COR_CEU_TOPO, COR_CEU_BASE))
        d.line([(0, y), (DESENHO, y)], fill=cor)
    return img


def raios(img):
    """Triângulos em volta do centro."""
    d = ImageDraw.Draw(img)
    c = DESENHO / 2
    for i in range(QTD_RAIOS):
        ang = 2 * math.pi * i / QTD_RAIOS
        largura = math.pi / QTD_RAIOS * 0.55
        base = RAIO_ANEL * 0.9 * DESENHO
        ponta = RAIO_PONTA * DESENHO
        pontos = [
            (c + math.cos(ang) * ponta, c + math.sin(ang) * ponta),
            (c + math.cos(ang - largura) * base, c + math.sin(ang - largura) * base),
            (c + math.cos(ang + largura) * base, c + math.sin(ang + largura) * base),
        ]
        d.polygon(pontos, fill=COR_RAIO)


def circulo(img, raio, cor):
    d = ImageDraw.Draw(img)
    c = DESENHO / 2
    r = raio * DESENHO
    d.ellipse([c - r, c - r, c + r, c + r], fill=cor)


def rosto(img):
    """Recorta o rosto da foto e cola num círculo no centro."""
    foto = Image.open(FOTO).convert("RGB").crop(RECORTE_ROSTO)
    foto = ImageEnhance.Color(foto).enhance(1.25)      # cores um pouco mais vivas
    lado = round(RAIO_ROSTO * 2 * DESENHO)
    foto = foto.resize((lado, lado), Image.LANCZOS)
    mascara = Image.new("L", (lado, lado), 0)
    ImageDraw.Draw(mascara).ellipse([0, 0, lado - 1, lado - 1], fill=255)
    pos = round(DESENHO / 2 - lado / 2)
    img.paste(foto, (pos, pos), mascara)


def desenhar():
    img = ceu()
    raios(img)
    circulo(img, RAIO_ANEL, COR_BORDA)
    rosto(img)
    # Pixeliza: reduz para a grade (média das cores) ...
    return img.resize((GRADE, GRADE), Image.BOX)


if __name__ == "__main__":
    pequeno = desenhar()
    pasta = os.path.join(PASTA, "..", "icons")
    os.makedirs(pasta, exist_ok=True)
    for t in (180, 192, 512):
        # ... e aumenta de novo sem suavizar, deixando os "quadradinhos".
        caminho = os.path.join(pasta, f"icon-{t}.png")
        pequeno.resize((t, t), Image.NEAREST).save(caminho)
        print("criado:", os.path.normpath(caminho))
