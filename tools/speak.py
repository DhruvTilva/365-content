import json,sys,os,re
from pathlib import Path
import numpy as np
import soundfile as sf
import onnxruntime as ort
import espeakng_loader as loader
os.environ["PHONEMIZER_ESPEAK_LIBRARY"]=str(loader.get_library_path())
os.environ["ESPEAK_DATA_PATH"]=str(loader.get_data_path())
from phonemizer.backend import EspeakBackend
hi=EspeakBackend('hi',preserve_punctuation=True,with_stress=True,tie='^',language_switch='remove-flags')
vocab=json.loads(Path('voices/config.json').read_text('utf8'))['vocab']
opts=ort.SessionOptions()
opts.intra_op_num_threads=3
session=ort.InferenceSession('voices/kokoro.onnx',opts,providers=['CPUExecutionProvider'])
def speak(text,voice,path):
    ps=hi.phonemize([text.replace('।','.')])[0].strip()
    for a,b in zip('a^ɪ a^ʊ d^z d^ʒ e^ɪ o^ʊ ə^ʊ s^s t^s t^ʃ ɔ^ɪ'.split(),'IWʣʤAOQSʦʧY'):
        ps=ps.replace(a,b)
    tokens=[vocab[c] for c in ps.replace('-','') if c in vocab]
    if not 1<len(tokens)<510: raise ValueError('Split narration into shorter phrases')
    style=np.fromfile('voices/'+voice+'.bin',dtype=np.float32).reshape(-1,256)[len(tokens)]
    wave=session.run(None,{'input_ids':np.array([[0,*tokens,0]],dtype=np.int64),'style':style[None,:],'speed':np.array([1.0],np.float32)})[0].flatten()
    active=np.where(abs(wave)>.012)[0]
    if len(active)<400: raise ValueError('No speech')
    wave=wave[max(0,active[0]-1800):active[-1]+3600]
    sf.write(path,wave*.89/np.max(abs(wave)),24000)
    print(round(len(wave)/24000,3),flush=True)
for item in json.loads(sys.stdin.buffer.read().decode('utf8')):
    speak(*item)
