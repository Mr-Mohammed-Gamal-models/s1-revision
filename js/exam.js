(function(){
  'use strict';
  var D = (window.S1DATA || {}).exam;
  var ANS = (window.S1ANS || {}).exam || {};
  var EX = (window.S1EXPL || {}).exam || {};
  function whyBox(t){
    if(!t) return '';
    return '<div style="margin-top:9px;padding-top:9px;border-top:1px dashed rgba(18,16,14,.25);font-size:11.5px;line-height:1.85;color:#3B3630;direction:rtl;text-align:right">'+esc(t)+'</div>';
  }
  var KEY = 's1-revision-exam-v1';
  var MIN = D.minutes || 60;

  function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[d]; }); }
  function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  function load(){ try{ return JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){ return null; } }
  function save(v){ try{ localStorage.setItem(KEY, JSON.stringify(v)); }catch(e){} }

  var st = load() || {phase:'intro', endsAt:0, answers:{}, self:{}};
  var units = [];
  D.sections.forEach(function(sec){
    sec.items.forEach(function(it){
      units.push({n:it.n, sec:sec, kind:it.kind, q:it.q, o:it.o||null, dir:it.dir||'',
                  marks:it.marks||1, guide:it.guide||null,
                  pass: sec.passage? {title:sec.passage.title, text:sec.passage.text} : null});
    });
  });
  var total = units.length;
  var totalMarks = D.sections.reduce(function(s,x){ return s + x.marks; }, 0);
  var idx = 0;
  var passOpen = {};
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
    st = {phase:'run', endsAt: Date.now() + MIN*60000, answers:{}, self:{}};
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
        html += '<button class="opt'+(sel?' sel':'')+'" data-k="'+L+'"><i>'+L+'</i><span>'+esc(t)+'</span></button>';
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
          var i = cur.p.indexOf(k);
          if(i>-1) cur.p.splice(i,1); else if(cur.p.length<2) cur.p.push(k);
        } else { cur.p = [k]; }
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
        '<button id="go" style="margin-top:16px;width:100%;padding:14px;border-radius:14px;border:0;font-weight:800;font-size:13px;color:#FFFFFF;background:linear-gradient(135deg,#E63946,#E63946)">ابدأ الامتحان</button>'+
      '</div>';
    document.getElementById('go').addEventListener('click', start);
  }

  function submit(){
    st.phase = 'done'; st.submittedAt = Date.now(); save(st);
    if(window.S1Progress && window.S1Progress.completeExam) window.S1Progress.completeExam();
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
      '<p style="margin-top:6px">'+ar(pct)+'٪ من الدرجة الكاملة</p></div>';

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
    Array.prototype.forEach.call(el.stage.querySelectorAll('[data-m]'), function(b){
      b.addEventListener('click', function(){
        st.self[b.dataset.n] = +b.dataset.m; save(st); render();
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

  if(st.phase === 'run'){ render(); tick(); }
  else render();
})();
