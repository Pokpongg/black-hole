"""Compile/link the exact GLSL ES 3.00 shaders using Mesa EGL surfaceless."""
import ctypes as C, os,re,pathlib
os.environ.setdefault('EGL_PLATFORM','surfaceless')
E=C.CDLL('libEGL.so.1');G=C.CDLL('libGLESv2.so.2')
P=C.c_void_p; I=C.c_int; U=C.c_uint
def fn(lib,name,restype,args):
 f=getattr(lib,name);f.restype=restype;f.argtypes=args;return f
display=fn(E,'eglGetDisplay',P,[P])(None)
major=I();minor=I();assert fn(E,'eglInitialize',U,[P,P,P])(display,C.byref(major),C.byref(minor))
assert fn(E,'eglBindAPI',U,[U])(0x30A0)
attrs=(I*9)(0x3033,1,0x3040,0x40,0x3024,8,0x3023,8,0x3038)
config=P();n=I();assert fn(E,'eglChooseConfig',U,[P,P,P,I,P])(display,attrs,C.byref(config),1,C.byref(n)) and n.value
ctx=fn(E,'eglCreateContext',P,[P,P,P,P])(display,config,None,(I*3)(0x3098,3,0x3038));assert ctx
surface=fn(E,'eglCreatePbufferSurface',P,[P,P,P])(display,config,(I*5)(0x3057,32,0x3056,32,0x3038));assert surface
assert fn(E,'eglMakeCurrent',U,[P,P,P,P])(display,surface,surface,ctx)
src=(pathlib.Path(__file__).resolve().parents[1]/'renderer.js').read_text()
def shader(name,typ):
 s=fn(G,'glCreateShader',U,[U])(typ)
 code=re.search(r'const '+name+r'=`(.*?)`;',src,re.S).group(1).encode()
 ptr=C.c_char_p(code);fn(G,'glShaderSource',None,[U,I,P,P])(s,1,C.byref(ptr),None)
 fn(G,'glCompileShader',None,[U])(s);ok=I();fn(G,'glGetShaderiv',None,[U,U,P])(s,0x8B81,C.byref(ok))
 log=C.create_string_buffer(8192);fn(G,'glGetShaderInfoLog',None,[U,I,P,P])(s,len(log),None,log)
 assert ok.value,(name,log.value.decode());return s
vertex=shader('vertex',0x8B31)
for name in ('ray','glyph'):
 frag=shader(name,0x8B30);p=fn(G,'glCreateProgram',U,[])()
 for s in (vertex,frag):fn(G,'glAttachShader',None,[U,U])(p,s)
 fn(G,'glLinkProgram',None,[U])(p);ok=I();fn(G,'glGetProgramiv',None,[U,U,P])(p,0x8B82,C.byref(ok))
 log=C.create_string_buffer(8192);fn(G,'glGetProgramInfoLog',None,[U,I,P,P])(p,len(log),None,log)
 assert ok.value,(name,log.value.decode());print(name,'compiled and linked')
