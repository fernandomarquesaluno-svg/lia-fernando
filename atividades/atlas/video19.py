"""Gera a versão curta a partir do MP4 original, sem recortar ou redublar."""
from pathlib import Path
import subprocess
import sys

font = Path(sys.argv[1]).resolve()
filters = []
for start, end, y, size, label in [
    (11.6, 24.5, 113, 31, 'Baseline clássico no DepSign, conjunto usado no estudo do DepRoBERTa'),
    (24.5, 32, 127, 33, 'Macro-F1   ·   Atlas 0,523   /   Ensemble do artigo 0,583   ·   Δ 0,060'),
    (32, 39.6, 107, 30, 'O ensemble combina dois Transformers ajustados ao DepSign.'),
    (32, 39.6, 149, 27, 'Contexto, pré-treinamento e protocolo podem contribuir para os 6 p.p. de diferença.'),
]:
    when = f"enable='gte(t,{start})*lt(t,{end})'"
    if start >= 24.5 and y != 149:
        filters.append(f'drawbox=x=0:y=94:w=iw:h=96:color=0x0b1b2b:t=fill:{when}')
    filters.append(f"drawtext=fontfile='{font}':text='{label}':x=66:y={y}:fontsize={size}:"
                   f"fontcolor=0x7df4db:{when}")
subprocess.run(['ffmpeg','-loglevel','error','-y','-i','experimentos.mp4','-vf',','.join(filters),
                '-c:v','libx264','-crf','16','-pix_fmt','yuv420p','-c:a','copy',
                '-movflags','+faststart','atividade19.mp4'],check=True)
