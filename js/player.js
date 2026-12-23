(function(){
  'use strict';
  var ST = window.STATION;
  var D  = (window.S1DATA || {})[ST] || {items:[]};
  var ANS = (window.S1ANS || {})[ST] || {};
  var ORDER = ['vocabulary','grammar','rewrite','translation','story','writing','reading','exam'];
  var KEY_ANS = 's1-revision-answers-v1';
  var KEY_POS = 's1-revision-pos-v1';

  function ar(n){ return String(n).replace(/[0-9]/g, function(d){ return '٠١٢٣٤٥٦٧٨٩'[d]; }); }
  function store(k, def){
    try{ var raw = localStorage.getItem(k); return raw ? JSON.parse(raw) : def; }catch(e){ return def; }
  }
  function save(k, v){ try{ localStorage.setItem(k, JSON.stringify(v)); }catch(e){} }

  var passOpen = {};
  var all = store(KEY_ANS, {});
  var mine = all[ST] || (all[ST] = {});
  var posAll = store(KEY_POS, {});

  /* ---------- normalise units ---------- */
  var units = [];
  if(D.passages){
    D.passages.forEach(function(p){
      p.items.forEach(function(it){
        units.push({n:it.n, kind:it.o? 'mcq':'text', q:it.q, o:it.o||null, tag:it.type||'',
                    pass:{title:p.title, text:p.text, words:p.words}});
      });
    });
  } else {
    (D.items||[]).forEach(function(it){
      var kind = it.two ? 'double' : (it.o && it.o.length ? 'mcq' : 'text');
      units.push({n:it.n, kind:kind, q:it.q, o:it.o||null, hint:it.hint||'', dir:it.dir||''});
    });
  }
  var total = units.length;
  var idx = Math.max(0, Math.min(total-1, posAll[ST] ? posAll[ST].n : 0));
  /* deep link: vocabulary.html#51 opens question 51 */
  (function(){
    var h = (location.hash||'').replace('#','');
    if(h && /^\d+$/.test(h)){
      for(var i=0;i<total;i++){ if(String(units[i].n)===h){ idx=i; break; } }
    }
  })();

  function en(s){ s = s||''; return s.toLowerCase().replace(/(^|[\s\-\/&])([a-z])/g, function(m,a,b){ return a+b.toUpperCase(); }); }

  var el = {
    stage: document.getElementById('stage'),
    counter: document.getElementById('counter'),
    fill: document.getElementById('progFill'),
    prev: document.getElementById('prev'),
    next: document.getElementById('next'),
    jump: document.getElementById('jump'),
    sheet: document.getElementById('sheet'),
    grid: document.getElementById('grid'),
    toast: document.getElementById('toast'),
    title: document.getElementById('stTitle'),
    en: document.getElementById('stEn'),
    back: document.getElementById('back')
  };
  el.title.textContent = en(D.en);
  el.en.textContent = D.ar || '';
  document.title = (en(D.en)||'') + ' — Mr. Mohammed Gamal';

  function answeredCount(){
    var c=0; for(var k in mine){ if(mine[k] && mine[k].a) c++; } return c;
  }
  function isAnswered(n){ return !!(mine[n] && mine[n].a); }

  function toast(msg){
    el.toast.textContent = msg; el.toast.classList.add('show');
    clearTimeout(el._t); el._t = setTimeout(function(){ el.toast.classList.remove('show'); }, 2200);
  }

  /* ---------- render ---------- */
  function render(){
    var u = units[idx];
    if(!u){ return finish(); }
    var st = mine[u.n] || null;
    var html = '';

    if(u.pass){
      var open = !!passOpen[u.pass.title];
      html += '<div class="passage'+(open?'':' collapsed')+'" id="pc">'+
        '<div class="ph">READING PASSAGE</div>'+
        '<h2>'+esc(u.pass.title)+'</h2>'+
        '<p>'+esc(u.pass.text)+'</p>'+
        (u.pass.words? '<div class="wc">'+u.pass.words+' words</div>':'')+
        '<button class="ptog" id="ptog">'+(open? 'اقفل القطعة ▲':'اقرا القطعة كاملة ▾')+'</button>'+
      '</div>';
    }
    html += '<div class="qcard">';
    html += '<div class="qno"><b>سؤال '+ar(u.n)+'</b> من '+ar(total);
    if(u.kind==='double') html += '<span class="badge">إجابتين</span>';
    if(u.tag) html += '<span class="badge g">'+esc(u.tag)+'</span>';
    html += '</div>';
    html += '<div class="stem'+(u.dir==='ar2en'?' ar':'')+'">'+esc(u.q)+'</div>';
    if(u.kind==='double') html += '<div class="hint">اختار إجابتين صح من الخمسة، وبعدين دوس تأكيد.</div>';
    if(u.hint) html += '<div class="hint">استخدم: <b>'+esc(u.hint)+'</b></div>';
    if(u.dir) html += '<div class="hint">'+(u.dir==='en2ar'? 'ترجم للعربي' : 'Translate into English')+'</div>';

    if(u.o){
      html += '<div class="opts" id="opts">';
      u.o.forEach(function(txt,i){
        var L='abcde'[i];
        html += '<button class="opt" data-k="'+L+'"><i>'+L+'</i><span>'+esc(txt)+'</span></button>';
      });
      html += '</div>';
      if(u.kind==='double') html += '<div class="selfmark show" id="confirm" style="display:none"><button class="yes" id="cfm">تأكيد الإجابة</button></div>';
      html += '<div class="fb" id="fb"></div>';
    } else {
      html += '<textarea class="ta" id="ta" placeholder="'+(u.dir==='en2ar'?'اكتب الترجمة بالعربي هنا…':'اكتب إجابتك هنا…')+'"></textarea>';
      html += '<div class="selfmark show" id="reveal"><button class="yes" id="rev">شوف الإجابة</button></div>';
      html += '<div class="model" id="model"><div class="lb">MODEL ANSWER</div><p id="mtxt"></p></div>';
      html += '<div class="selfmark" id="selfmark"><button class="yes" data-ok="1">جبتها ✓</button><button class="no" data-ok="0">مش جبتها</button></div>';
    }
    html += '</div>';
    el.stage.innerHTML = html;

    el.counter.textContent = ar(idx+1)+' من '+ar(total);
    el.fill.style.width = (answeredCount()/total*100)+'%';
    el.prev.disabled = idx===0;
    el.next.textContent = idx===total-1 ? 'خلّص المحطة' : 'التالي';

    wire(u, st);
  }

  function esc(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

  function paint(u, chosen, correct){
    var opts = el.stage.querySelectorAll('.opt');
    var ans = ANS[u.n];
    var ansArr = Array.isArray(ans) ? ans : (ans? [String(ans)] : []);
    Array.prototype.forEach.call(opts, function(b){
      var k = b.dataset.k;
      b.disabled = true;
      if(ansArr.indexOf(k) > -1) b.classList.add('ok');
      else if(chosen.indexOf(k) > -1) b.classList.add('bad');
    });
    var fb = document.getElementById('fb');
    fb.className = 'fb show ' + (correct? 'good':'bad2');
    if(correct) fb.textContent = 'صح ✓';
    else {
      var txt = ansArr.map(function(k){
        var i = 'abcde'.indexOf(k);
        return (i>-1 && u.o && u.o[i]) ? (k + ') ' + u.o[i]) : k;
      }).join('   ·   ');
      fb.textContent = 'الإجابة الصح: ' + txt;
      fb.style.direction = 'rtl';
      var ex = (window.S1EXPL || {})[ST] || {};
      var why = ex[u.n];
      if(why){
        var d = document.createElement('div');
        d.className = 'why';
        d.style.cssText = 'margin-top:8px;padding-top:8px;border-top:1px dashed rgba(18,16,14,.25);font-size:11.5px;line-height:1.8;color:#3B3630;direction:rtl;text-align:right';
        d.textContent = why;
        fb.appendChild(d);
      }
    }
  }

  function wire(u, st){
    var ptog = document.getElementById('ptog');
    if(ptog) ptog.addEventListener('click', function(){
      passOpen[u.pass.title] = !passOpen[u.pass.title];
      render();
    });
    var ta = document.getElementById('ta');
    if(ta){
      if(st && st.w) ta.value = st.w;
      ta.addEventListener('input', function(){ mine[u.n] = mine[u.n]||{}; mine[u.n].w = ta.value; save(KEY_ANS, all); });
      var rev = document.getElementById('rev');
      rev.addEventListener('click', function(){
        var m = document.getElementById('model');
        document.getElementById('mtxt').textContent = ANS[u.n] || '—';
        var exT = (window.S1EXPL || {})[ST] || {};
        var whyT = exT[u.n];
        var box = document.getElementById('model');
        var oldBox = document.getElementById('whyT');
        if(oldBox) oldBox.remove();
        if(whyT){
          var dT = document.createElement('div');
          dT.id = 'whyT';
          dT.style.cssText = 'margin-top:8px;padding-top:8px;border-top:1px dashed rgba(18,16,14,.25);font-size:11.5px;line-height:1.8;color:#3B3630;direction:rtl;text-align:right';
          dT.textContent = whyT;
          box.appendChild(dT);
        }
        if(u.dir==='en2ar') document.getElementById('mtxt').className='ar';
        m.classList.add('show');
        document.getElementById('reveal').style.display='none';
        document.getElementById('selfmark').classList.add('show');
      });
      Array.prototype.forEach.call(document.querySelectorAll('#selfmark button'), function(b){
        b.addEventListener('click', function(){
          mine[u.n] = mine[u.n]||{}; mine[u.n].a = true; mine[u.n].ok = b.dataset.ok==='1';
          save(KEY_ANS, all); next();
        });
      });
      if(st && st.a){ /* already answered: show model */ rev.click(); }
      return;
    }

    var opts = el.stage.querySelectorAll('.opt');
    var chosen = [];
    var confirmBtn = document.getElementById('cfm');
    if(st && st.a) paint(u, st.p||[], st.ok);

    Array.prototype.forEach.call(opts, function(b){
      b.addEventListener('click', function(){
        if(b.disabled) return;
        var k = b.dataset.k;
        if(u.kind === 'double'){
          var i = chosen.indexOf(k);
          if(i>-1){ chosen.splice(i,1); b.classList.remove('sel'); }
          else if(chosen.length<2){ chosen.push(k); b.classList.add('sel'); }
          if(confirmBtn) confirmBtn.parentNode.style.display = chosen.length===2 ? 'flex':'none';
        } else {
          chosen=[k];
          var ansv = ANS[u.n];
          var ok = Array.isArray(ansv) ? ansv.indexOf(k) > -1 : (k===String(ansv||''));
          mine[u.n] = {a:true, ok:ok, p:chosen};
          save(KEY_ANS, all);
          paint(u, chosen, ok);
          el.fill.style.width = (answeredCount()/total*100)+'%';
          if(ok) setTimeout(next, 850);
        }
      });
    });

    if(confirmBtn) confirmBtn.addEventListener('click', function(){
      var ans = ANS[u.n]||[];
      var want = (Array.isArray(ans)? ans : [String(ans)]).slice().sort().join('');
      var got = chosen.slice().sort().join('');
      var ok = want===got;
      mine[u.n] = {a:true, ok:ok, p:chosen.slice()};
      save(KEY_ANS, all);
      paint(u, chosen, ok);
      el.fill.style.width = (answeredCount()/total*100)+'%';
      confirmBtn.parentNode.style.display='none';
    });
  }

  function next(){
    if(idx < total-1){ idx++; posAll[ST]={n:idx}; save(KEY_POS,posAll); render(); window.scrollTo(0,0); }
    else finish();
  }
  function prev(){
    if(idx>0){ idx--; posAll[ST]={n:idx}; save(KEY_POS,posAll); render(); window.scrollTo(0,0); }
  }

  function finish(){
    var done = answeredCount();
    var ok = 0; for(var k in mine){ if(mine[k] && mine[k].ok) ok++; }
    var pct = done? Math.round(ok/done*100) : 0;
    var nx = ORDER[ORDER.indexOf(ST)+1];
    var home = document.getElementById('homeHref');
    if(window.S1Progress && done>=total){ window.S1Progress.complete(ST); }
    el.stage.innerHTML =
      '<div class="finish">'+
        '<div class="ring"><b>'+ar(pct)+'٪</b></div>'+
        '<div class="hrow mid"><h2>'+(done>=total? 'Station Complete' : 'Station Incomplete')+'</h2>'+
        '<div class="h2ar">'+(done>=total? 'خلّصت المحطة' : 'المحطة لسه')+'</div></div>'+
        '<p>جاوبت '+ar(done)+' من '+ar(total)+' سؤال، و'+ar(ok)+' صح.</p>'+
        '<a href="index.html">'+(nx&&done>=total? 'كمّل للمحطة اللي بعدها':'ارجع للخريطة')+'</a>'+
        (done>=total? '<div style="margin-top:10px"><a href="'+ (nx? nx+'.html':'index.html') +'" style="background:none;border:1px solid rgba(18,16,14,.4);color:#3B3630">'+(nx? 'المحطة اللي بعدها ←':'الخريطة')+'</a></div>':'')+
      '</div>';
    el.fill.style.width='100%';
    el.next.disabled = true;
  }

  /* ---------- grid ---------- */
  function buildGrid(){
    var h='';
    units.forEach(function(u,i){
      var st = mine[u.n];
      var cls = st&&st.a ? (st.ok? 'done':'bad') : '';
      if(i===idx) cls += ' cur';
      h += '<button class="'+cls+'" data-i="'+i+'">'+ar(u.n)+'</button>';
    });
    el.grid.innerHTML = h;
    Array.prototype.forEach.call(el.grid.querySelectorAll('button'), function(b){
      b.addEventListener('click', function(){
        idx = +b.dataset.i; posAll[ST]={n:idx}; save(KEY_POS,posAll);
        el.sheet.classList.remove('show'); render(); window.scrollTo(0,0);
      });
    });
  }

  el.next.addEventListener('click', next);
  el.prev.addEventListener('click', prev);
  el.jump.addEventListener('click', function(){ buildGrid(); el.sheet.classList.add('show'); });
  el.sheet.addEventListener('click', function(e){ if(e.target===el.sheet) el.sheet.classList.remove('show'); });
  el.back.addEventListener('click', function(){ location.href='index.html'; });

  render();
  if(answeredCount()===total && total>0 && window.S1Progress) window.S1Progress.complete(ST);
})();
