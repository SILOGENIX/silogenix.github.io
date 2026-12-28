
const PROBLEMS=[
 {name:"AND gate",vars:["a","b"],desc:"Output y = a AND b",hint:"Use & between the inputs.",ref:v=>v.a&v.b},
 {name:"XOR gate",vars:["a","b"],desc:"Output y = a XOR b",hint:"Verilog XOR operator is ^.",ref:v=>v.a^v.b},
 {name:"NAND gate",vars:["a","b"],desc:"Output y = NOT (a AND b)",hint:"Invert the AND result with ~ or !.",ref:v=>1-(v.a&v.b)},
 {name:"Majority of three",vars:["a","b","c"],desc:"y = 1 when at least two inputs are 1",hint:"(a&b)|(b&c)|(a&c)",ref:v=>((v.a+v.b+v.c)>=2)?1:0},
 {name:"2-to-1 mux",vars:["sel","a","b"],desc:"y = sel ? b : a",hint:"Use the ternary operator sel ? b : a.",ref:v=>v.sel?v.b:v.a},
 {name:"Full adder sum",vars:["a","b","cin"],desc:"y = sum bit of a+b+cin",hint:"Sum is XOR of all three.",ref:v=>v.a^v.b^v.cin},
 {name:"Full adder carry",vars:["a","b","cin"],desc:"y = carry-out of a+b+cin",hint:"Carry is majority of the three inputs.",ref:v=>((v.a+v.b+v.cin)>=2)?1:0},
 {name:"Equality (1-bit)",vars:["a","b"],desc:"y = 1 when a equals b (XNOR)",hint:"Invert XOR.",ref:v=>1-(v.a^v.b)},
 {name:"Priority select",vars:["a","b","c"],desc:"y = a if a=1 else (b AND c)",hint:"a | (b & c) — check why that works.",ref:v=>v.a?1:(v.b&v.c)},
 {name:"Odd parity (4-bit)",vars:["a","b","c","d"],desc:"y = 1 when an odd number of inputs are 1",hint:"XOR all inputs.",ref:v=>v.a^v.b^v.c^v.d}
];
function tokenize(s){const t=[];let i=0;while(i<s.length){const ch=s[i];if(/\s/.test(ch)){i++;continue}
 if(/[A-Za-z_]/.test(ch)){let j=i;while(j<s.length&&/[A-Za-z0-9_]/.test(s[j]))j++;t.push({k:'id',v:s.slice(i,j)});i=j;continue}
 if(ch==='0'||ch==='1'){t.push({k:'num',v:+ch});i++;continue}
 if('()&|^~!?:'.includes(ch)){t.push({k:ch});i++;continue}
 throw new Error('Unexpected character: '+ch);}return t;}
function parse(tokens,vars){let p=0;const peek=()=>tokens[p],next=()=>tokens[p++];
 function expr(){let n=orExpr();if(peek()&&peek().k==='?'){next();const a=expr();if(!next()||tokens[p-1].k!==':')throw new Error('Expected : in ternary');const b=expr();return v=>n(v)?a(v):b(v);}return n;}
 function orExpr(){let n=xorExpr();while(peek()&&peek().k==='|'){next();const r=xorExpr(),l=n;n=v=>l(v)|r(v);}return n;}
 function xorExpr(){let n=andExpr();while(peek()&&peek().k==='^'){next();const r=andExpr(),l=n;n=v=>l(v)^r(v);}return n;}
 function andExpr(){let n=unary();while(peek()&&peek().k==='&'){next();const r=unary(),l=n;n=v=>l(v)&r(v);}return n;}
 function unary(){if(peek()&&(peek().k==='~'||peek().k==='!')){next();const n=unary();return v=>1-n(v);}return atom();}
 function atom(){const t=next();if(!t)throw new Error('Unexpected end of expression');
  if(t.k==='num')return ()=>t.v;
  if(t.k==='id'){if(!vars.includes(t.v))throw new Error('Unknown variable: '+t.v+' (allowed: '+vars.join(', ')+')');return v=>v[t.v];}
  if(t.k==='('){const n=expr();const c=next();if(!c||c.k!==')')throw new Error('Expected )');return n;}
  throw new Error('Unexpected token: '+(t.v||t.k));}
 const fn=expr();if(p<tokens.length)throw new Error('Trailing input after expression');return fn;}
(function(){const sel=document.getElementById('judge-problem'),desc=document.getElementById('judge-desc'),hint=document.getElementById('judge-hint'),code=document.getElementById('judge-code'),out=document.getElementById('judge-out');
PROBLEMS.forEach((pr,i)=>{const o=document.createElement('option');o.value=i;o.textContent=(i+1)+'. '+pr.name;sel.appendChild(o);});
let solved=[];try{solved=JSON.parse(localStorage.getItem('silogenix-judge')||'[]')}catch(e){}
function show(){const pr=PROBLEMS[+sel.value];desc.textContent=pr.desc+'  (variables: '+pr.vars.join(', ')+')';hint.textContent='';out.innerHTML='';}
sel.addEventListener('change',show);show();
document.getElementById('judge-hint-btn').onclick=()=>{hint.textContent='Hint: '+PROBLEMS[+sel.value].hint;};
document.getElementById('judge-run').onclick=()=>{const pr=PROBLEMS[+sel.value];let fn;
 try{fn=parse(tokenize(code.value),pr.vars);}catch(e){out.innerHTML='<p>Syntax error: '+e.message.replace(/</g,'&lt;')+'</p>';return;}
 const n=pr.vars.length;let rows='',fails=0,firstFail=null;
 for(let mask=0;mask<(1<<n);mask++){const v={};pr.vars.forEach((name,i)=>v[name]=(mask>>(n-1-i))&1);
  const exp=pr.ref(v),got=fn(v)&1,ok=exp===got;if(!ok){fails++;if(!firstFail)firstFail={v,exp,got};}
  rows+='<tr><td>'+pr.vars.map(x=>v[x]).join(' ')+'</td><td>'+exp+'</td><td>'+got+'</td><td>'+(ok?'✓':'✗')+'</td></tr>';}
 if(fails===0){if(!solved.includes(+sel.value))solved.push(+sel.value);try{localStorage.setItem('silogenix-judge',JSON.stringify(solved))}catch(e){}
  out.innerHTML='<p><strong>Accepted ✓</strong> All '+(1<<n)+' test vectors pass. Solved '+solved.length+' of '+PROBLEMS.length+' problems.</p>';}
 else out.innerHTML='<p><strong>Wrong answer.</strong> '+fails+' of '+(1<<n)+' vectors fail. First failure: inputs '+JSON.stringify(firstFail.v)+' expected '+firstFail.exp+', got '+firstFail.got+'.</p><table><thead><tr><th>'+pr.vars.join(' ')+'</th><th>Expected</th><th>Got</th><th></th></tr></thead><tbody>'+rows+'</tbody></table>';};
})();
