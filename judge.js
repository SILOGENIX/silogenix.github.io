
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
(function(){if(typeof document==='undefined')return;const sel=document.getElementById('judge-problem'),desc=document.getElementById('judge-desc'),hint=document.getElementById('judge-hint'),code=document.getElementById('judge-code'),out=document.getElementById('judge-out');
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

/* ===== Judge v2: full-module problems =====
   Simulation runs on SILOGENIX's in-browser Verilog engine (a teaching
   subset of Verilog), not a full commercial simulator. */
(function (global) {
  "use strict";
  function lcg(seed) { let s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s >>> 8; }; }
  function randSteps(seed, n, fn) { const r = lcg(seed); const out = []; for (let i = 0; i < n; i++) out.push(fn(r, i)); return out; }

  const MODULE_PROBLEMS = [
    { id: "mux4", name: "4-to-1 mux (4-bit)", kind: "comb",
      spec: "Module mux4: inputs sel[1:0], a,b,c,d [3:0]; output y[3:0]. y = a/b/c/d for sel = 0/1/2/3.",
      hint: "case (sel) inside always @* — remember a default branch.",
      ports: { in: [["sel",2],["a",4],["b",4],["c",4],["d",4]], out: [["y",4]] },
      starter: "module mux4 (input wire [1:0] sel, input wire [3:0] a, b, c, d, output reg [3:0] y);\n  always @* begin\n    // your code\n  end\nendmodule",
      gen: () => randSteps(11, 40, (r) => ({ sel: r() % 4, a: r() % 16, b: r() % 16, c: r() % 16, d: r() % 16 })),
      ref: (steps) => steps.map((s) => ({ y: [s.a, s.b, s.c, s.d][s.sel] })) },
    { id: "alu4", name: "4-bit ALU slice", kind: "comb",
      spec: "Module alu4: inputs a,b [3:0], op[1:0]; outputs y[3:0], zero. op: 0=add, 1=sub, 2=AND, 3=XOR (all modulo 16). zero=1 when y==0.",
      hint: "Compute y in always @*, then assign zero = (y == 0).",
      ports: { in: [["a",4],["b",4],["op",2]], out: [["y",4],["zero",1]] },
      starter: "module alu4 (input wire [3:0] a, b, input wire [1:0] op, output reg [3:0] y, output wire zero);\n  always @* begin\n    // your code\n  end\n  assign zero = (y == 4'd0);\nendmodule",
      gen: () => randSteps(22, 48, (r) => ({ a: r() % 16, b: r() % 16, op: r() % 4 })),
      ref: (steps) => steps.map((s) => { const y = [ (s.a+s.b)&15, (s.a-s.b)&15, s.a&s.b, s.a^s.b ][s.op]; return { y, zero: y === 0 ? 1 : 0 }; }) },
    { id: "prio8", name: "Priority encoder (8-to-3)", kind: "comb",
      spec: "Module prio8: input req[7:0]; outputs idx[2:0], valid. idx = index of highest set bit; valid=0 (idx=0) when req==0.",
      hint: "if/else chain from req[7] down (note: casez is not supported in the browser sim).",
      ports: { in: [["req",8]], out: [["idx",3],["valid",1]] },
      starter: "module prio8 (input wire [7:0] req, output reg [2:0] idx, output reg valid);\n  always @* begin\n    // your code\n  end\nendmodule",
      gen: () => [{req:0},{req:1},{req:128},{req:255}].concat(randSteps(33, 36, (r) => ({ req: r() % 256 }))),
      ref: (steps) => steps.map((s) => { let idx = 0; for (let i = 7; i >= 0; i--) if (s.req & (1 << i)) { idx = i; break; } return { idx, valid: s.req ? 1 : 0 }; }) },
    { id: "barrel8", name: "Barrel shifter (8-bit)", kind: "comb",
      spec: "Module barrel8: inputs din[7:0], sh[2:0], dir; output y[7:0]. dir=0: y = din << sh; dir=1: y = din >> sh (logical, zero fill).",
      hint: "A ternary with << and >> is enough.",
      ports: { in: [["din",8],["sh",3],["dir",1]], out: [["y",8]] },
      starter: "module barrel8 (input wire [7:0] din, input wire [2:0] sh, input wire dir, output wire [7:0] y);\n  // your code\nendmodule",
      gen: () => randSteps(44, 40, (r) => ({ din: r() % 256, sh: r() % 8, dir: r() % 2 })),
      ref: (steps) => steps.map((s) => ({ y: s.dir ? (s.din >> s.sh) : ((s.din << s.sh) & 255) })) },
    { id: "counter4", name: "Up/down counter (4-bit)", kind: "seq",
      spec: "Module counter4: inputs clk, rst (synchronous, active high), en, up; output count[3:0]. On posedge: rst->0; else if en: count += up?1:-1 (wraps modulo 16).",
      hint: "always @(posedge clk) with if (rst) ... else if (en) ...",
      ports: { in: [["rst",1],["en",1],["up",1]], out: [["count",4]] },
      starter: "module counter4 (input wire clk, rst, en, up, output reg [3:0] count);\n  always @(posedge clk) begin\n    // your code\n  end\nendmodule",
      gen: () => [{rst:1,en:0,up:1}].concat(randSteps(55, 39, (r,i) => ({ rst: i===20?1:0, en: r()%4!==0?1:0, up: r()%3!==0?1:0 }))),
      ref: (steps) => { let c = 0; return steps.map((s) => { if (s.rst) c = 0; else if (s.en) c = (c + (s.up ? 1 : 15)) & 15; return { count: c }; }); } },
    { id: "shift8", name: "Shift register (8-bit)", kind: "seq",
      spec: "Module shift8: inputs clk, rst (synchronous), en, din; output q[7:0]. On posedge: rst->0; else if en: q = {q[6:0], din} (shift left, din enters LSB).",
      hint: "Concatenation {q[6:0], din} does the shift in one line.",
      ports: { in: [["rst",1],["en",1],["din",1]], out: [["q",8]] },
      starter: "module shift8 (input wire clk, rst, en, din, output reg [7:0] q);\n  always @(posedge clk) begin\n    // your code\n  end\nendmodule",
      gen: () => [{rst:1,en:0,din:0}].concat(randSteps(66, 39, (r) => ({ rst: 0, en: r()%5!==0?1:0, din: r()%2 }))),
      ref: (steps) => { let q = 0; return steps.map((s) => { if (s.rst) q = 0; else if (s.en) q = ((q << 1) & 255) | s.din; return { q }; }); } },
    { id: "seq1011", name: "Sequence detector 1011", kind: "seq",
      spec: "Module seq1011: inputs clk, rst (synchronous), din; output detected. detected=1 in the cycle after the last four sampled bits form 1011 (overlapping allowed). It is a registered output.",
      hint: "Keep a 4-bit history register; detected <= (next_history == 4'b1011).",
      ports: { in: [["rst",1],["din",1]], out: [["detected",1]] },
      starter: "module seq1011 (input wire clk, rst, din, output reg detected);\n  reg [3:0] hist;\n  always @(posedge clk) begin\n    // your code\n  end\nendmodule",
      gen: () => { const bits = [1,0,1,1,0,1,1,1,0,1,1,0,0,1,0,1,1,1,1,0,1,0,1,1]; return [{rst:1,din:0}].concat(bits.map((b)=>({rst:0,din:b}))); },
      ref: (steps) => { let h = 0, det = 0; return steps.map((s) => { if (s.rst) { h = 0; det = 0; } else { h = ((h << 1) & 15) | s.din; det = h === 11 ? 1 : 0; } return { detected: det }; }); } },
    { id: "fifo2", name: "2-entry FIFO (4-bit)", kind: "seq",
      spec: "Module fifo2: inputs clk, rst (synchronous), wr_en, rd_en, din[3:0]; outputs dout[3:0], full, empty. Depth 2. Reads when empty are ignored; writes when full are ignored unless a simultaneous read occurs (wr+rd when non-empty pops and pushes, keeping occupancy). dout shows the head entry (0 when empty). rst clears occupancy and dout.",
      hint: "Two data registers + a 2-bit occupancy count; head is always entry0, shift on read.",
      ports: { in: [["rst",1],["wr_en",1],["rd_en",1],["din",4]], out: [["dout",4],["full",1],["empty",1]] },
      starter: "module fifo2 (input wire clk, rst, wr_en, rd_en, input wire [3:0] din,\n              output wire [3:0] dout, output wire full, empty);\n  // your code\nendmodule",
      gen: () => [{rst:1,wr_en:0,rd_en:0,din:0}].concat(randSteps(77, 44, (r) => ({ rst: 0, wr_en: r()%2, rd_en: r()%2, din: r()%16 }))),
      ref: (steps) => { let q = []; return steps.map((s) => {
        if (s.rst) q = [];
        else { const doRd = s.rd_en && q.length > 0; const doWr = s.wr_en && (q.length < 2 || doRd);
          if (doRd) q.shift(); if (doWr) q.push(s.din); }
        return { dout: q.length ? q[0] : 0, full: q.length === 2 ? 1 : 0, empty: q.length === 0 ? 1 : 0 }; }); } }
  ];

  function buildTb(prob, steps) {
    const decl = (list, kind) => list.map(([n,w]) => "  " + kind + (w > 1 ? " [" + (w-1) + ":0]" : "") + " " + n + ";").join("\n");
    const conns = (prob.kind === "seq" ? [".clk(clk)"] : [])
      .concat(prob.ports.in.map(([n]) => "." + n + "(" + n + ")"))
      .concat(prob.ports.out.map(([n]) => "." + n + "(" + n + ")")).join(", ");
    let body = "";
    steps.forEach((s, i) => {
      body += "    " + prob.ports.in.map(([n]) => n + " = " + s[n] + ";").join(" ") + " #9 mark = " + i + "; #1;\n";
    });
    return "module tb;\n" + (prob.kind === "seq" ? "  reg clk;\n" : "") +
      decl(prob.ports.in, "reg") + "\n" + decl(prob.ports.out, "wire") + "\n  reg [7:0] mark;\n" +
      "  " + prob.id + " dut (" + conns + ");\n" +
      (prob.kind === "seq" ? "  initial clk = 0;\n  always #5 clk = ~clk;\n" : "") +
      "  initial begin\n    mark = 255;\n" + body + "    $finish;\n  end\nendmodule";
  }

  function judgeModule(prob, code, simulate) {
    const steps = prob.gen();
    const expected = prob.ref(steps);
    const res = simulate(code, buildTb(prob, steps), { maxTime: steps.length * 10 + 50 });
    const rows = [];
    let fails = 0, firstFail = null;
    steps.forEach((s, i) => {
      const snap = res.timeline.find((t) => t.values.mark === i);
      const got = {};
      prob.ports.out.forEach(([n,w]) => { got[n] = snap && (n in snap.values) ? ((snap.values[n] & ((w >= 32 ? 0xFFFFFFFF : (1 << w) - 1))) >>> 0) : null; });
      const ok = prob.ports.out.every(([n]) => got[n] === expected[i][n]);
      if (!ok) { fails++; if (!firstFail) firstFail = { step: i, inputs: s, expected: expected[i], got }; }
      rows.push({ step: i, inputs: s, expected: expected[i], got, ok });
    });
    return { total: steps.length, fails, firstFail, rows, timeline: res.timeline };
  }

  const api = { MODULE_PROBLEMS, buildTb, judgeModule };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }
  global.SilogenixJudgeModules = api;

  /* ---- browser UI ---- */
  function b64urlEncode(str) { return btoa(unescape(encodeURIComponent(str))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,""); }
  function b64urlDecode(str) { str = str.replace(/-/g,"+").replace(/_/g,"/"); while (str.length % 4) str += "="; return decodeURIComponent(escape(atob(str))); }
  const esc = (s) => String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;");

  function init() {
    const sel = document.getElementById("judge-mod-problem");
    if (!sel) return;
    const desc = document.getElementById("judge-mod-desc"), code = document.getElementById("judge-mod-code"),
          out = document.getElementById("judge-mod-out"), hint = document.getElementById("judge-mod-hint"),
          score = document.getElementById("judge-mod-score");
    MODULE_PROBLEMS.forEach((p) => { const o = document.createElement("option"); o.value = p.id;
      o.textContent = p.name + (p.kind === "seq" ? " (sequential)" : " (combinational)"); sel.appendChild(o); });
    let solved = [];
    try { solved = JSON.parse(localStorage.getItem("silogenix-judge-modules") || "[]"); } catch (e) {}
    const prob = () => MODULE_PROBLEMS.find((p) => p.id === sel.value) || MODULE_PROBLEMS[0];
    function showScore() { score.textContent = "Solved " + solved.length + " of " + MODULE_PROBLEMS.length + " module problems."; }
    function show(keepCode) { const p = prob(); desc.textContent = p.spec; hint.textContent = ""; out.innerHTML = "";
      if (!keepCode) code.value = p.starter; showScore(); }
    sel.addEventListener("change", () => show(false));

    // tabs
    const tabExpr = document.getElementById("judge-tab-expr"), tabMod = document.getElementById("judge-tab-mod"),
          paneExpr = document.getElementById("judge-pane-expr"), paneMod = document.getElementById("judge-pane-mod");
    function setTab(mod) {
      paneExpr.hidden = mod; paneMod.hidden = !mod;
      tabExpr.setAttribute("aria-selected", String(!mod)); tabMod.setAttribute("aria-selected", String(mod));
      tabExpr.classList.toggle("active", !mod); tabMod.classList.toggle("active", mod);
    }
    tabExpr.onclick = () => setTab(false);
    tabMod.onclick = () => setTab(true);

    document.getElementById("judge-mod-hint-btn").onclick = () => { hint.textContent = "Hint: " + prob().hint; };
    document.getElementById("judge-mod-reset").onclick = () => show(false);
    document.getElementById("judge-mod-share").onclick = function () {
      const link = location.origin + location.pathname + "#mod=" + prob().id + "&code=" + b64urlEncode(code.value);
      const done = () => { this.textContent = "Link copied ✓"; setTimeout(() => { this.textContent = "Copy share link"; }, 2000); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(link).then(done, () => { prompt("Copy your share link:", link); });
      else prompt("Copy your share link:", link);
      history.replaceState(null, "", link);
    };
    document.getElementById("judge-mod-run").onclick = () => {
      const p = prob();
      if (!global.SilogenixVerilog) { out.innerHTML = "<p>Simulator failed to load — reload the page.</p>"; return; }
      let r;
      try { r = judgeModule(p, code.value, global.SilogenixVerilog.simulate); }
      catch (e) { out.innerHTML = "<p><strong>Compile/sim error:</strong> " + esc(e.message) + "</p>"; return; }
      const fmt = (o) => Object.keys(o).map((k) => k + "=" + o[k]).join(" ");
      if (r.fails === 0) {
        if (!solved.includes(p.id)) solved.push(p.id);
        try { localStorage.setItem("silogenix-judge-modules", JSON.stringify(solved)); } catch (e) {}
        showScore();
        out.innerHTML = "<p><strong>Accepted ✓</strong> All " + r.total + " hidden test vectors pass.</p>";
      } else {
        const f = r.firstFail;
        const rows = r.rows.slice(0, Math.min(r.rows.length, f.step + 6)).map((row) =>
          "<tr" + (row.ok ? "" : " class=\"judge-fail-row\"") + "><td>" + row.step + "</td><td>" + esc(fmt(row.inputs)) +
          "</td><td>" + esc(fmt(row.expected)) + "</td><td>" + esc(fmt(row.got)) + "</td><td>" + (row.ok ? "✓" : "✗") + "</td></tr>").join("");
        out.innerHTML = "<p><strong>Wrong answer.</strong> " + r.fails + " of " + r.total + " hidden vectors fail. First failure at step " +
          f.step + ": inputs " + esc(fmt(f.inputs)) + " — expected " + esc(fmt(f.expected)) + ", got " + esc(fmt(f.got)) + ".</p>" +
          "<div class=\"judge-table-wrap\"><table><thead><tr><th>Step</th><th>Inputs</th><th>Expected</th><th>Got</th><th></th></tr></thead><tbody>" +
          rows + "</tbody></table></div><p><small>Showing steps up to just past the first failure; later vectors stay hidden.</small></p>";
      }
    };

    // shared link restore
    const m = location.hash.match(/mod=([a-z0-9]+)(?:&code=([A-Za-z0-9\-_]+))?/);
    if (m && MODULE_PROBLEMS.some((p) => p.id === m[1])) {
      sel.value = m[1]; show(true);
      if (m[2]) { try { code.value = b64urlDecode(m[2]); } catch (e) { code.value = prob().starter; } }
      else code.value = prob().starter;
      setTab(true);
    } else { show(false); setTab(false); }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})(typeof window !== "undefined" ? window : globalThis);
