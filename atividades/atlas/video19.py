"""Execute nesta pasta com Python, Pillow, FFmpeg e fontes Inter."""
from pathlib import Path
import subprocess
from PIL import Image, ImageDraw, ImageFont

slides = [
    ("O que foi avaliado?", "DepSign  /  3.245 textos de teste",
     [("TF-IDF + regressão logística", "Baseline do Atlas"), ("Classe moderada em todos os casos", "Controle")],
     "Implementei um baseline no conjunto usado pelo DepRoBERTa.\nA reprodução dos Transformers continua em aberto."),
    ("Macro-F1 no teste", "Mesma escala de 0 a 1  /  comparação descritiva",
     [("Controle majoritário", .267), ("Baseline do Atlas", .523), ("Ensemble do artigo", .583)],
     "O ensemble ficou 0,060 acima do baseline nos valores exibidos.\nSão 6 pontos percentuais. Faltam previsões pareadas do artigo."),
    ("O que pode explicar a diferença?", "Hipóteses que exigem testes controlados",
     [("Atlas", "Palavras e pares de palavras"), ("Artigo", "Dois Transformers combinados")],
     "Contexto, pré-treinamento e ajuste fino podem contribuir.\nTambém variam a seleção dos modelos e a limpeza do treino."),
    ("O ganho em macro-F1", "Baseline menos controle  /  20 mil permutações e 20 mil reamostragens",
     [("Diferença observada", "+0,25546"), ("IC de 95% por bootstrap", "+0,23337 a +0,27699")],
     "Na permutação pareada, p ≈ 0,000050. Há evidência de ganho\nem macro-F1, que dá o mesmo peso a cada classe."),
    ("Por que a acurácia cai?", "McNemar exato  /  p < 0,0001",
     [("Só o controle acertou", "814 textos"), ("Só o baseline acertou", "593 textos")],
     "O controle acerta toda a classe moderada, 66,8% do teste.\nO baseline acerta 60,0% no total e alcança as três classes."),
    ("O próximo experimento", "Limites  /  postagens em inglês com repetições",
     [("Dependência entre textos", "Pode reduzir a precisão do IC"), ("Reprodução futura", "Ajustar RoBERTa no DepSign")],
     "Vou seguir o código dos autores e registrar as divergências.\nOs resultados atuais descrevem anotações, sem uso diagnóstico.")
]
fonts = Path('/usr/share/fonts/truetype/artifacts/inter')
cyan, white, muted = '#7df4db', '#f2f6ff', '#c3d3de'
bg = Image.linear_gradient("L").rotate(35).resize((1280,720))
from PIL import ImageOps
bg = ImageOps.colorize(bg, '#123044', '#070e1a')
proc = subprocess.Popen(['ffmpeg','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','1280x720','-r','10','-i','-','-c:v','libx264','-crf','19','-pix_fmt','yuv420p','tail.mp4'],stdin=subprocess.PIPE)
script = ['# Atividade 19 · DepSign', '', '## Narração de abertura', '']
import re
script.append(' '.join(x for x in Path('experimentos.vtt').read_text().splitlines() if x and x!='WEBVTT' and '-->' not in x))
script += ['', '## Leitura visual a partir de 00:42,8 · texto para locução opcional', '']
for i,(title,sub,rows,notes) in enumerate(slides):
    page = bg.copy()
    d = ImageDraw.Draw(page)
    def label(x,y,t,size,color=white,bold=False,anchor='lt'):
        f = ImageFont.truetype(str(fonts/('Inter_700Bold.ttf' if bold else 'Inter_400Regular.ttf')),size)
        box = d.textbbox((x,y),t,font=f,anchor=anchor)
        assert box[0]>=0 and box[2]<1280, t
        d.text((x,y),t,font=f,fill=color,anchor=anchor)
    label(66,43,'Atlas de Evidências',25,white,True)
    label(1214,45,f'ATIVIDADE 19    /    {i+1:02}   DE   06',19,cyan,True,'rt')
    d.line((66,100,1214,100),'#284158',2)
    label(66,144,title,52,white,True)
    label(66,220,sub,28,muted)
    script += [f'### {title}', '', sub + '.', '']
    for j,(name,val) in enumerate(rows):
        y = 286+j*78
        d.rounded_rectangle((66,y,1214,y+68),12,'#15283e')
        label(89,y+21,name,26)
        if isinstance(val,float):
            d.rounded_rectangle((420,y+27,1040,y+41),7,'#34475c')
            d.rounded_rectangle((420,y+27,420+620*val,y+41),7,[muted,cyan,'#b7adff'][j])
            val = str(val).replace('.',',')
        label(1190,y+19,val,29,cyan,True,'rt')
        script.append(f'{name} — {val}.')
    script += ['',notes.replace('\n',' '),'']
    for k,line in enumerate(notes.splitlines()):
        label(66,551+k*44,line,30)
    if i==1:
        page.save('atividade19.jpg',quality=92)
    for frame in range(100):
        d.rectangle((0,713,1280*(i*100+frame+1)/600,719),cyan)
        proc.stdin.write(page.tobytes())
proc.stdin.close()
assert proc.wait()==0
Path('roteiro19.md').write_text('\n'.join(script))
subprocess.run(['ffmpeg','-loglevel','error','-y','-i','experimentos.mp4','-i','tail.mp4',
                '-filter_complex','[0:v][1:v]concat=n=2:v=1:a=0[v]','-map','[v]','-map','0:a','-af','apad',
                '-shortest','-c:v','libx264','-crf','18','-c:a','aac','-b:a','128k','-movflags','+faststart','atividade19.mp4'],check=True)
Path('tail.mp4').unlink()
