"""Rebuilds lib/unrar.js from the node-unrar-js npm package. Only needed to update that library.

The package builds functions from strings, which strict content security policies block, so two
functions are replaced with plain equivalents. Needs Python 3 and Node. Run: python3 tools/build-unrar.py
"""
import pathlib,tempfile
out=pathlib.Path(__file__).resolve().parent.parent/'lib'/'unrar.js'
import base64,re,subprocess,os
os.chdir(tempfile.mkdtemp())
subprocess.check_call('npm init -y >/dev/null && npm i node-unrar-js@2.0.2 esbuild',shell=True)
r='node_modules/node-unrar-js/esm/js/'
s=open(r+'unrar.js').read()
def cut(s,name,end,new):
    i=s.index('function '+name+'('); j=s.index('function '+end+'(',i); return s[:i]+new+s[j:]
s=cut(s,'craftInvokerFunction','__embind_register_class_function','''function craftInvokerFunction(humanName,argTypes,classType,invoker,fn){
var isM=argTypes[1]!==null&&classType!==null,stack=argTypes.slice(1).some(t=>t!==null&&t.destructorFunction===undefined),n=argTypes.length-2;
return function(...a){if(a.length!==n)throwBindingError("function "+humanName+" called with "+a.length+" arguments, expected "+n+" args!");
var d=stack?[]:null,w=[];if(isM)w.push(argTypes[1].toWireType(d,this));
for(var i=0;i<n;i++)w.push(argTypes[i+2].toWireType(d,a[i]));
var rv=invoker(fn,...w);
if(stack)runDestructors(d);else for(var i=isM?1:2;i<argTypes.length;i++){var f=argTypes[i].destructorFunction;if(f!==null)f(w[isM?i-1:i-2])}
if(argTypes[0].name!=="void")return argTypes[0].fromWireType(rv)}}''')
i=s.index('return new Function("body"'); j=s.index('(body)}',i)+7
s=s[:i]+'return function(){"use strict";return body.apply(this,arguments)}}'+s[j:]
assert 'new Function' not in s
open(r+'unrar.patched.js','w').write(s)
p=open(r+'ExtractorData.js').read()
p=p.replace("this.dataFiles[this.getExtractedFileName(file.fileHeader.name)].file.readAll()","this.dataFiles[this.getExtractedFileName(file.fileHeader.name)]?.file.readAll()")
open(r+'ExtractorData.js','w').write(p)
t=open(r+'unrar.singleton.js').read().replace("'./unrar'","'./unrar.patched'"); open(r+'unrar.singleton.js','w').write(t)
open('entry.js','w').write("export {createExtractorFromData} from './node_modules/node-unrar-js/esm/index.esm.js';")
subprocess.check_call('npx --yes esbuild entry.js --bundle --format=iife --global-name=unrar --outfile=o.js --log-level=error --define:import.meta.url=location.href --external:fs --external:path',shell=True)
b=base64.b64encode(open(r+'unrar.wasm','rb').read()).decode()
lic=open('node_modules/node-unrar-js/LICENSE.md').read()
open(out,'w').write('/* node-unrar-js 2.0.2, patched to run without eval. Extraction only: UnRAR source may not be used to recreate the RAR compression algorithm.\n'+lic+'*/\n'+open('o.js').read()+'\nunrar.wasm=Uint8Array.from(atob("'+b+'"),c=>c.charCodeAt(0)).buffer;\n')
