(function(){
  'use strict';
  var KEY = 's1-revision-exam-v1';
  var NAME_KEY = 's1-revision-name-v1';
  var SHEET_URL = 'https://script.google.com/macros/s/AKfycbwyuEGhNrFz7PuFVILlJcGFFuEYo_sLfN5asFd0AwU1Zb5JP3kc1un-961nI1Ykayvj/exec';
  var SITE_NAME = 'Secondary 1 - Final Exam';
  var MODEL_LABEL = 'الامتحان الشامل';
  var MIN = 60;
  var D, ANS, EX;
  function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[d]; }); }
  function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function load(){ try{ return JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){ return null; } }
  function save(v){ try{ localStorage.setItem(KEY, JSON.stringify(v)); }catch(e){} }
  function studentName(){ try{ return localStorage.getItem(NAME_KEY) || ''; }catch(e){ return ''; } }
  function setStudentName(v){ try{ localStorage.setItem(NAME_KEY, String(v||'')); }catch(e){} }

  var st = load() || {phase:'intro', endsAt:0, answers:{}, self:{}};
  if(window.S1PAPER){
    if(!st.paper || !st.paper.sections){ st.paper = S1PAPER.build(); save(st); }
    S1PAPER.apply(st.paper);
  }

  var units = [], total = 0, totalMarks = 0, idx = 0, passOpen = {};
  function rebuild(){
    D = (window.S1DATA || {}).exam || {sections:[], minutes:60};
    ANS = (window.S1ANS || {}).exam || {};
    EX = (window.S1EXPL || {}).exam || {};
    MIN = D.minutes || 60;
    units = [];
    (D.sections || []).forEach(function(sec){
      (sec.items || []).forEach(function(it){
        units.push({n: it.n, sec: sec, kind: it.kind, q: it.q, o: it.o || null, dir: it.dir || '',
                    marks: it.marks || 1, guide: it.guide || null,
                    pass: it.passage ? {title: it.passage.title, text: it.passage.text}
                          : (sec.passage ? {title: sec.passage.title, text: sec.passage.text} : null)});
      });
    });
    total = units.length;
    totalMarks = (D.sections || []).reduce(function(s, x){ return s + x.marks; }, 0);
    idx = 0; passOpen = {};
  }
  rebuild();

  function whyBox(t){
    if(!t) return '';
    return '<div style="margin-top:9px;padding-top:9px;border-top:1px dashed rgba(18,16,14,.25);font-size:11.5px;line-height:1.85;color:#3B3630;direction:rtl;text-align:right">'+esc(t)+'</div>';
  }

  var el = {
    stage: document.getElementById('stage'),
    bar: document.getElementById('examBar'),
    timer: document.getElementById('timer'),
    counter: document.getElementById('counter'),
    fill: document.getElementById('progFill'),
    nav: document.getElementById('nav'),
    sheet: document.getElementById('sheet'),
    grid: document.getElementById('grid'),
    toast: document.getElementById('toast')
  };

  function answered(){
    var c = 0;
    for(var k in st.answers){
      var a = st.answers[k];
      if(a && ((a.p && a.p.length) || (a.w && a.w.trim()))) c++;
    }
    return c;
  }
  function tick(){
    if(st.phase !== 'run') return;
    var left = Math.max(0, st.endsAt - Date.now());
    var m = Math.floor(left/60000), s = Math.floor(left%60000/1000);
    el.timer.textContent = ar(String(m).padStart(2,'0')) + ':' + ar(String(s).padStart(2,'0'));
    if(left <= 0){ submit(); return; }
    setTimeout(tick, 500);
  }

  function start(){
    var inp = document.getElementById('sname');
    var nm = String((inp && inp.value) || studentName() || '').trim();
    if(nm.length < 2){
      var h = document.getElementById('namehint');
      if(h) h.style.display = 'block';
      if(inp){ try{ inp.focus(); }catch(e){} }
      return;
    }
    setStudentName(nm);
    var paper = window.S1PAPER ? S1PAPER.build() : st.paper;
    if(window.S1PAPER) S1PAPER.apply(paper);
    rebuild();
    st = {phase:'run', endsAt: Date.now() + MIN*60000, answers:{}, self:{},
          paper: paper, name: nm, send: '',
          key: 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)};
    save(st); render(); tick();
  }

  function render(){
    if(st.phase === 'intro') return renderIntro();
    if(st.phase === 'done') return renderResult();
    el.bar.style.display = 'flex';
    el.nav.style.display = 'flex';
    var u = units[idx];
    var a = st.answers[u.n] || {};
    var html = '';

    if(u.pass){
      var open = !!passOpen[u.pass.title];
      html += '<div class="passage'+(open?'':' collapsed')+'">'+
        '<div class="ph">READING PASSAGE</div><h2>'+esc(u.pass.title)+'</h2>'+
        '<p>'+esc(u.pass.text)+'</p>'+
        '<button class="ptog" id="ptog">'+(open? 'اقفل القطعة ▲':'اقرا القطعة كاملة ▾')+'</button></div>';
    }
    html += '<div class="qcard">';
    html += '<div class="qno"><b>سؤال '+ar(u.n)+'</b> · '+esc(u.sec.ar)+' · '+ar(u.marks)+' درجة';
    if(u.kind==='double') html += '<span class="badge">إجابتين</span>';
    html += '</div>';
    html += '<div class="stem'+(u.dir==='ar2en'?' ar':'')+'">'+esc(u.q)+'</div>';
    if(u.kind==='double') html += '<div class="hint">اختار إجابتين صح من الخمسة.</div>';
    if(u.kind==='essay'){
      html += '<div class="hint">'+(u.guide? u.guide.map(function(g){return '• '+esc(g);}).join('<br>') : '')+'</div>';
    }
    if(u.o){
      html += '<div class="opts">';
      u.o.forEach(function(t,i){
        var L='abcde'[i], sel = (a.p||[]).indexOf(L)>-1;
        var lk = (u.kind!=='double' && (a.p||[]).length>0) || (u.kind==='double' && (a.p||[]).length>=2);
        html += '<button class="opt'+(sel?' sel':'')+'" data-k="'+L+'"'+(lk?' disabled':'')+'><i>'+L+'</i><span>'+esc(t)+'</span></button>';
      });
      html += '</div>';
    } else {
      html += '<textarea class="ta" id="ta" placeholder="'+(u.dir==='en2ar'?'اكتب الترجمة بالعربي هنا…':'اكتب إجابتك هنا…')+'">'+esc(a.w||'')+'</textarea>';
      if(u.kind==='essay') html += '<div class="hint" id="wc">٠ كلمة</div>';
    }
    html += '</div>';
    el.stage.innerHTML = html;
    el.counter.textContent = ar(answered())+' من '+ar(total);
    el.fill.style.width = (answered()/total*100)+'%';
    document.getElementById('prev').disabled = idx===0;
    document.getElementById('next').textContent = idx===total-1 ? 'سلّم الامتحان' : 'التالي';

    var ptog = document.getElementById('ptog');
    if(ptog) ptog.addEventListener('click', function(){ passOpen[u.pass.title]=!passOpen[u.pass.title]; render(); });

    var ta = document.getElementById('ta');
    if(ta){
      ta.addEventListener('input', function(){
        st.answers[u.n] = st.answers[u.n] || {};
        st.answers[u.n].w = ta.value;
        save(st);
        el.counter.textContent = ar(answered())+' من '+ar(total);
        el.fill.style.width = (answered()/total*100)+'%';
        var w = document.getElementById('wc');
        if(w) w.textContent = ar(ta.value.trim().split(/\s+/).filter(Boolean).length)+' كلمة';
      });
      if(u.kind==='essay'){
        var w0 = document.getElementById('wc');
        if(w0) w0.textContent = ar((ta.value.trim().split(/\s+/).filter(Boolean)).length)+' كلمة';
      }
    }

    Array.prototype.forEach.call(el.stage.querySelectorAll('.opt'), function(b){
      b.addEventListener('click', function(){
        var k = b.dataset.k;
        var cur = st.answers[u.n] || {p:[]};
        cur.p = cur.p || [];
        if(u.kind==='double'){
          if(cur.p.length>=2) return;
          var i = cur.p.indexOf(k);
          if(i>-1) cur.p.splice(i,1); else cur.p.push(k);
        } else {
          if(cur.p.length>0) return;
          cur.p = [k];
        }
        st.answers[u.n] = cur; save(st);
        render();
      });
    });
  }

  function renderIntro(){
    el.bar.style.display = 'none'; el.nav.style.display = 'none';
    var rows = D.sections.map(function(s){
      return '<tr><td style="padding:6px 0;font-size:12px">'+esc(s.ar)+
             '</td><td style="direction:ltr;text-align:left;color:#5C574C;font-size:10px;letter-spacing:.2px">'+esc(s.en)+
             '</td><td style="width:44px;text-align:center;direction:ltr;font-variant-numeric:tabular-nums">'+ar(s.marks)+'</td></tr>';
    }).join('');
    el.stage.innerHTML =
      '<div class="finish" style="text-align:right;padding:18px 14px">'+
        '<div class="head" style="padding:0 0 10px"><div class="k">FINAL EXAM · TERM 1</div>'+
        '<div class="hrow wrap"><h1 style="font-family:inherit;font-weight:800;font-size:24px;line-height:1.25">Full Exam <em style="font-style:normal;color:#1D6FD6">· 30 Marks</em></h1>'+
        '<div class="h2ar">امتحان كامل ٣٠ درجة</div></div>'+
        '<p style="font-size:11px;color:#5C574C;line-height:1.8;margin-top:8px">امتحان تجريبي على شكل ورقة ٢٠٢٧: ٨ مفردات وتراكيب، ٧ قراءة، ٤ ترجمة، ٣ قصة، ٨ كتابة. الوقت '+ar(MIN)+' دقيقة، والامتحان الحقيقي ساعتين ونص.</p></div>'+
        '<table style="width:100%;table-layout:fixed;border-collapse:collapse;font-size:11.5px;margin:8px 0 4px">'+
          '<tr style="color:#5C574C;font-size:9px"><th style="text-align:right;font-weight:700;padding-bottom:4px">القسم</th><th style="text-align:left;font-weight:700">SECTION</th><th style="width:44px;font-weight:700;text-align:center">درجة</th></tr>'+
          rows +
          '<tr style="border-top:1px solid rgba(18,16,14,.3);font-weight:800;color:#1D6FD6"><td style="padding-top:7px">المجموع</td><td style="direction:ltr;text-align:left">TOTAL</td><td style="text-align:center;direction:ltr">'+ar(totalMarks)+'</td></tr>'+
        '</table>'+
        '<p style="font-size:10.5px;color:#5C574C;line-height:1.8;margin-top:12px">الـ٨+٧ اختيارات بيتصححوا لوحدهم. الترجمة والقصة والكتابة بتظهرلك الإجابة النموذجية بعد التسليم وتحسب درجتها بنفسك.</p>'+
        '<div style="margin-top:16px">'+
          '<label for="sname" style="display:block;font-size:11px;font-weight:800;color:#5C574C;margin-bottom:6px">اسمك (بيوصل لمستر محمد مع درجتك)</label>'+
          '<input id="sname" type="text" autocomplete="name" placeholder="اكتب اسمك الثلاثي" style="width:100%;box-sizing:border-box;padding:12px 14px;border-radius:12px;border:1.5px solid rgba(18,16,14,.28);background:#FFFDF6;font-family:inherit;font-size:13px;font-weight:700;color:#2A2620;text-align:right">'+
          '<div id="namehint" style="display:none;margin-top:6px;font-size:11px;font-weight:800;color:#B3261E">اكتب اسمك الأول عشان درجتك توصل لمستر محمد.</div>'+
        '</div>'+
        '<button id="go" style="margin-top:16px;width:100%;padding:14px;border-radius:14px;border:0;font-weight:800;font-size:13px;color:#FFFFFF;background:linear-gradient(135deg,#E63946,#E63946)">ابدأ الامتحان</button>'+
      '</div>';
    var nm0 = document.getElementById('sname');
    if(nm0){
      nm0.value = studentName();
      nm0.addEventListener('input', function(){
        setStudentName(this.value);
        var h = document.getElementById('namehint');
        if(h && String(this.value).trim().length >= 2) h.style.display = 'none';
      });
    }
    document.getElementById('go').addEventListener('click', start);
  }

  function submit(){
    st.phase = 'done'; st.submittedAt = Date.now(); st.send = ''; save(st);
    if(window.S1Progress && window.S1Progress.completeExam) window.S1Progress.completeExam();
    sendResult();
    render();
  }

  function renderResult(){
    el.bar.style.display = 'none'; el.nav.style.display = 'none';
    var auto = 0, autoMax = 0, selfTotal = 0, selfMax = 0;
    units.forEach(function(u){
      var a = st.answers[u.n] || {};
      if(u.o){
        autoMax += u.marks;
        var want = ANS[u.n];
        var wantArr = Array.isArray(want)? want.slice().sort().join('') : String(want||'');
        var got = (a.p||[]).slice().sort().join('');
        if(wantArr === got && got) auto += u.marks;
      } else { selfMax += u.marks; selfTotal += (st.self[u.n]||0); }
    });
    var tot = auto + selfTotal;
    var pct = Math.round(tot/totalMarks*100);
    var html = '<div class="finish">'+
      '<div class="ring"><b style="direction:ltr">'+ar(tot)+' / '+ar(totalMarks)+'</b></div>'+
      '<div class="hrow mid"><h2>Exam Finished</h2>'+
      '<div class="h2ar">خلصت الامتحان</div></div>'+
      '<p>الاختيارات: '+ar(auto)+' من '+ar(autoMax)+' · الباقي بتحسبه بنفسك من الإجابات النموذجية تحت.</p>'+
      '<p style="margin-top:6px">'+ar(pct)+'٪ من الدرجة الكاملة</p>'+
      sendLine()+
      '<div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap;justify-content:center">'+
        '<button id="certbtn" style="flex:1;min-width:150px;padding:12px 18px;border-radius:12px;border:0;font-family:inherit;font-weight:800;font-size:12.5px;color:#FFFFFF;background:linear-gradient(135deg,#C9A227,#A67C00)">🎖️ شوف الشهادة</button>'+
        '<button id="retake" style="flex:1;min-width:150px;padding:12px 18px;border-radius:12px;border:1.5px solid rgba(18,16,14,.3);font-family:inherit;font-weight:800;font-size:12.5px;color:#2A2620;background:#FFFDF6">امتحان جديد بأسئلة تانية</button>'+
      '</div></div>';

    html += '<div class="ptitle"><b>Model Answers</b><span>·</span>الإجابات النموذجية</div>';
    units.forEach(function(u){
      var a = st.answers[u.n] || {};
      var want = ANS[u.n];
      var ok = null;
      if(u.o){
        var wantArr = Array.isArray(want)? want.slice().sort().join('') : String(want||'');
        var got = (a.p||[]).slice().sort().join('');
        ok = (wantArr === got && got);
      }
      html += '<div class="qcard" style="margin-bottom:10px">';
      html += '<div class="qno"><b>سؤال '+ar(u.n)+'</b> · '+ar(u.marks)+' درجة'+
              (ok===null? '' : (ok? '<span class="badge g">صح</span>' : '<span class="badge">غلط</span>'))+'</div>';
      html += '<div class="stem'+(u.dir==='ar2en'?' ar':'')+'" style="font-size:13px">'+esc(u.q)+'</div>';
      if(u.o){
        var wantArr2 = Array.isArray(want)? want : [String(want)];
        var txt = wantArr2.map(function(k){ var i='abcde'.indexOf(k); return (i>-1&&u.o[i])? (k+') '+u.o[i]) : k; }).join('  ·  ');
        html += '<div class="model show" style="margin-top:9px"><div class="lb">CORRECT ANSWER</div><p>'+esc(txt)+'</p>'+((ok===false)? whyBox(EX[u.n]) : '')+'</div>';
        if(a.p && a.p.length) html += '<div class="hint">إجابتك: '+esc(a.p.join(' , '))+'</div>';
        else html += '<div class="hint">ما جاوبتش</div>';
      } else {
        html += '<div class="model show" style="margin-top:9px"><div class="lb">MODEL ANSWER</div><p'+(u.dir==='en2ar'?' class="ar"':'')+'>'+esc(want||'').replace(/\n/g,'<br>')+'</p>'+whyBox(EX[u.n])+'</div>';
        if(a.w) html += '<div class="hint" style="margin-top:8px">إجابتك: <span style="direction:ltr;display:inline-block;text-align:left">'+esc(a.w).replace(/\n/g,' ')+'</span></div>';
        html += '<div class="selfmark show" style="margin-top:9px;direction:ltr">';
        for(var m=0; m<=u.marks; m++){
          var on = (st.self[u.n]||0)===m;
          html += '<button data-n="'+u.n+'" data-m="'+m+'" style="flex:1;padding:8px;border-radius:9px;font-size:11px;font-weight:700;'+
                  (on? 'border:1px solid #2FBF71;background:rgba(47,191,113,.15);color:#0E7A46':'border:1px solid rgba(18,16,14,.3);background:rgba(255,255,255,.04);color:#3B3630')+'">'+ar(m)+'</button>';
        }
        html += '</div><div class="hint">درجتك في السؤال ده؟</div>';
      }
      html += '</div>';
    });
    html += '<div style="text-align:center;margin:18px 0 6px"><a href="index.html" style="display:inline-block;padding:12px 22px;border-radius:12px;text-decoration:none;background:linear-gradient(135deg,#E63946,#E63946);color:#FFFFFF;font-weight:800;font-size:12.5px">ارجع للخريطة</a></div>';

    el.stage.innerHTML = html;
    var cbtn = document.getElementById('certbtn');
    if(cbtn) cbtn.addEventListener('click', showCert);
    var rbtn = document.getElementById('retake');
    if(rbtn) rbtn.addEventListener('click', retake);
    Array.prototype.forEach.call(el.stage.querySelectorAll('[data-m]'), function(b){
      b.addEventListener('click', function(){
        st.self[b.dataset.n] = +b.dataset.m; save(st); queueSend(); render();
      });
    });
  }

  document.getElementById('prev').addEventListener('click', function(){ if(idx>0){ idx--; render(); window.scrollTo(0,0); } });
  document.getElementById('next').addEventListener('click', function(){
    if(idx<total-1){ idx++; render(); window.scrollTo(0,0); }
    else {
      if(confirm('تسلّم الامتحان دلوقتي؟')) submit();
    }
  });
  document.getElementById('jump').addEventListener('click', function(){
    var h='';
    units.forEach(function(u,i){
      var a = st.answers[u.n];
      var done = a && ((a.p&&a.p.length)||(a.w&&a.w.trim()));
      h += '<button class="'+(done?'done':'')+(i===idx?' cur':'')+'" data-i="'+i+'">'+ar(u.n)+'</button>';
    });
    el.grid.innerHTML = h;
    Array.prototype.forEach.call(el.grid.querySelectorAll('button'), function(b){
      b.addEventListener('click', function(){ idx=+b.dataset.i; el.sheet.classList.remove('show'); render(); window.scrollTo(0,0); });
    });
    el.sheet.classList.add('show');
  });
  document.getElementById('sheet').addEventListener('click', function(e){ if(e.target===this) this.classList.remove('show'); });

  /* ---------- إرسال النتيجة لمستر محمد ---------- */
  function postResult(payload){
    if(!SHEET_URL) return Promise.resolve('nosheet');
    payload.site = SITE_NAME;
    return fetch(SHEET_URL, {method:'POST', mode:'cors', redirect:'follow',
        headers:{'Content-Type':'text/plain;charset=utf-8'}, body: JSON.stringify(payload)})
      .then(function(r){
        return r.text().then(function(t){
          if(!r.ok) return 'rejected';
          var j = null; try{ j = JSON.parse(t); }catch(e){}
          if(j && typeof j === 'object'){ if(j.ok === false || j.error) return 'rejected'; return 'sent'; }
          if(/<html|<body|script function not found/i.test(t || '')) return 'rejected';
          return 'unclear';
        });
      }, function(){ return navigator.onLine === false ? 'offline' : 'unclear'; });
  }

  function scoreNow(){
    var auto = 0, selfTotal = 0;
    units.forEach(function(u){
      var a = st.answers[u.n] || {};
      if(u.o){
        var want = ANS[u.n];
        var wantArr = Array.isArray(want) ? want.slice().sort().join('') : String(want || '');
        var got = (a.p || []).slice().sort().join('');
        if(wantArr === got && got) auto += u.marks;
      } else { selfTotal += (st.self[u.n] || 0); }
    });
    return auto + selfTotal;
  }

  var sendTimer = null;
  function sendResult(){
    var nm = String(st.name || studentName() || '').trim();
    if(nm.length < 2) return;
    var tot = scoreNow();
    var payload = {name:nm, model:MODEL_LABEL, score:tot, out:totalMarks,
                   percent: Math.round(tot / totalMarks * 1000) / 10,
                   date: new Date().toISOString(), key: st.key || ''};
    postResult(payload).then(function(res){
      st.send = res; save(st);
      if(st.phase === 'done') render();
    });
  }
  function queueSend(){
    if(sendTimer) clearTimeout(sendTimer);
    sendTimer = setTimeout(sendResult, 1200);
  }
  function sendLine(){
    if(!SHEET_URL) return '';
    var s = st.send;
    if(s === 'sent') return '<p style="margin-top:10px;color:#0E7A46;font-weight:800">تم إرسال اسمك ودرجتك لمستر محمد ✓</p>';
    if(s === 'rejected' || s === 'unclear' || s === 'offline')
      return '<p style="margin-top:10px;color:#B3261E;font-weight:800">النتيجة متسجلتش عند مستر محمد — <a href="#" id="resend" style="color:#B3261E">ابعت تاني</a></p>';
    return '';
  }

  /* ---------- الشهادة (نفس تصميم باقي الصفوف) ---------- */
  function bandMsg(p){
    if(p >= 100) return 'No mistakes! Excellent work!';
    if(p >= 90) return 'Excellent work!';
    if(p >= 75) return 'Good job!';
    if(p >= 50) return 'Well done, keep going!';
    return 'Keep practising, you will get there!';
  }
  function fitCert(){
    var el2 = document.getElementById('cert');
    var box = document.getElementById('certbox');
    if(!el2 || !box) return;
    var vw = document.documentElement.clientWidth || window.innerWidth || 390;
    var w = Math.min(vw - 24, 1123), k = w / 1123;
    el2.style.transform = 'scale(' + k + ')';
    box.style.width = (1123 * k) + 'px';
    box.style.height = (794 * k) + 'px';
  }
  function showCert(){
    var ov = document.getElementById('certov');
    if(!ov) return;
    var tot = scoreNow();
    var p = Math.round(tot / totalMarks * 100);
    document.getElementById('cname').textContent = String(st.name || studentName() || '').trim() || 'Student';
    document.getElementById('cscore').textContent = 'Score: ' + tot + ' / ' + totalMarks + '  (' + p + '%)';
    document.getElementById('ctmsg').textContent = bandMsg(p);
    var d = new Date();
    document.getElementById('cdate').textContent = 'Date: ' + d.getDate() + ' ' +
      ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][d.getMonth()] + ' ' + d.getFullYear();
    ov.style.display = 'block';
    fitCert();
    setTimeout(fitCert, 250);
    window.scrollTo(0, 0);
  }

  function retake(){
    var paper = window.S1PAPER ? S1PAPER.build() : st.paper;
    if(window.S1PAPER) S1PAPER.apply(paper);
    rebuild();
    st = {phase:'intro', endsAt:0, answers:{}, self:{}, paper:paper, name: studentName(), send:''};
    save(st); render(); window.scrollTo(0, 0);
  }

  document.addEventListener('click', function(e){
    if(e.target && e.target.id === 'resend'){ e.preventDefault(); st.send = ''; save(st); sendResult(); render(); }
  });
  window.addEventListener('resize', function(){
    var ov = document.getElementById('certov');
    if(!ov || ov.style.display !== 'block') return;
    fitCert();
  });

  if(st.phase === 'run'){ render(); tick(); }
  else render();
})();
