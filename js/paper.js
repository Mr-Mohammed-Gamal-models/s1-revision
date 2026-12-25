/* Random paper builder — every attempt draws a different set of questions
   from the material already on the site, keeping the exam's exact shape:
   A) 2 choose-two + 6 grammar = 8 marks
   B) 7 reading questions (two passages: 4 + 3) = 7 marks
   C) 1 EN→AR + 1 AR→EN translation = 4 marks
   D) 3 story questions = 3 marks
   E) 3 rewrite + 1 essay (5) = 8 marks
   → 24 questions, 30 marks, 60 minutes. */
window.S1PAPER = (function(){
  'use strict';
  var DATA = window.S1DATA || {}, ANS = window.S1ANS || {}, EX = window.S1EXPL || {};
  var SIG_KEY = 's1-revision-last-paper-v1';
  var PASS_KEY = 's1-revision-last-passages-v1';

  function shuffle(a){
    a = a.slice();
    for(var i = a.length - 1; i > 0; i--){
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function take(a, n){ return shuffle(a).slice(0, n); }
  function key(src, n){ return ((ANS[src] || {})[n]); }
  function why(src, n){ return ((EX[src] || {})[n]) || ''; }

  function poolVocabTwo(){
    return ((DATA.vocabulary || {}).items || []).filter(function(i){ return i.two; }).map(function(i){
      return {src:'vocabulary', id:'v' + i.n, q:i.q, o:i.o, key:key('vocabulary', i.n), why:why('vocabulary', i.n)};
    });
  }
  function poolGrammar(){
    return ((DATA.grammar || {}).items || []).map(function(i){
      return {src:'grammar', id:'g' + i.n, q:i.q, o:i.o, key:key('grammar', i.n), why:why('grammar', i.n)};
    });
  }
  function poolReading(){
    return (((DATA.reading || {}).passages) || []).map(function(p, pi){
      return {
        id:'r' + pi, title:p.title, text:p.text,
        items:(p.items || []).map(function(it){
          return {src:'reading', id:'r' + pi + 'q' + it.n, q:it.q, o:it.o,
                  key:it.a || key('reading', it.n), why:why('reading', it.n)};
        })
      };
    });
  }
  function poolTranslation(dir){
    return ((DATA.translation || {}).items || []).filter(function(i){ return i.dir === dir; }).map(function(i){
      return {src:'translation', id:'t' + dir + i.n, q:i.q, key:key('translation', i.n), why:why('translation', i.n)};
    });
  }
  function poolStory(){
    return ((DATA.story || {}).items || []).map(function(i){
      return {src:'story', id:'s' + i.n, q:i.q, key:key('story', i.n), why:why('story', i.n)};
    });
  }
  function poolRewrite(){
    return ((DATA.rewrite || {}).items || []).map(function(i){
      return {src:'rewrite', id:'w' + i.n,
              q:'Rewrite using the word in brackets: ' + i.q + ' (' + i.hint + ')',
              key:key('rewrite', i.n), why:why('rewrite', i.n)};
    });
  }

  /* the 5-mark paragraph prompt: read from the paper that was on the site
     before any draw replaces it, so it survives repeated builds */
  var ESSAY = (function(){
    var found = null;
    (((DATA.exam || {}).sections) || []).forEach(function(sec){
      (sec.items || []).forEach(function(it){
        if(it.kind === 'essay' && !found){
          found = {src:'exam', id:'e' + it.n, q:it.q, guide:it.guide || null,
                   key:key('exam', it.n), why:why('exam', it.n)};
        }
      });
    });
    return found;
  })();

  function compose(pool){
    var used = {};
    function mark(x){ used[x.id] = 1; return x; }

    var A = [], B = [], C = [], D = [], E = [];

    take(pool.two, 2).forEach(function(x){
      mark(x);
      A.push({kind:'double', q:x.q, o:x.o, key:x.key, why:x.why, id:x.id});
    });
    take(pool.gram, 6).forEach(function(x){
      mark(x);
      A.push({kind:'mcq', q:x.q, o:x.o, key:x.key, why:x.why, id:x.id});
    });

    var ps = take(pool.read, 2);
    if(ps[0]){
      take(ps[0].items, 4).forEach(function(x){
        B.push({kind:'mcq', q:x.q, o:x.o, key:x.key, why:x.why, id:x.id,
                passage:{title:ps[0].title, text:ps[0].text}});
      });
    }
    if(ps[1]){
      take(ps[1].items, 3).forEach(function(x){
        B.push({kind:'mcq', q:x.q, o:x.o, key:x.key, why:x.why, id:x.id,
                passage:{title:ps[1].title, text:ps[1].text}});
      });
    }

    take(pool.en2ar, 1).forEach(function(x){
      C.push({kind:'text', q:x.q, dir:'en2ar', marks:2, key:x.key, why:x.why, id:x.id});
    });
    take(pool.ar2en, 1).forEach(function(x){
      C.push({kind:'text', q:x.q, dir:'ar2en', marks:2, key:x.key, why:x.why, id:x.id});
    });

    take(pool.story, 3).forEach(function(x){
      D.push({kind:'text', q:x.q, marks:1, key:x.key, why:x.why, id:x.id});
    });

    take(pool.rewrite, 3).forEach(function(x){
      E.push({kind:'text', q:x.q, marks:1, key:x.key, why:x.why, id:x.id});
    });
    if(ESSAY){
      E.push({kind:'essay', q:ESSAY.q, marks:5, guide:ESSAY.guide, key:ESSAY.key, why:ESSAY.why, id:ESSAY.id});
    }

    var sections = [
      {id:'A', ar:'المفردات والتراكيب', en:'Vocabulary & structures', marks:8, items:A},
      {id:'B', ar:'القراءة', en:'Reading', marks:7, items:B},
      {id:'C', ar:'الترجمة', en:'Translation', marks:4, items:C},
      {id:'D', ar:'القصة', en:'The Old Man and the Sea', marks:3, items:D},
      {id:'E', ar:'الكتابة', en:'Writing', marks:8, items:E}
    ];

    var n = 0, ids = [];
    sections.forEach(function(s){
      s.items.forEach(function(it){ it.n = ++n; ids.push(it.id); });
    });

    var passIds = [];
    ps.forEach(function(p){ if(p) passIds.push(p.id); });

    return {minutes:60, sections:sections, sig:ids.join('|'), passages:passIds};
  }

  function pools(){
    return {
      two:poolVocabTwo(), gram:poolGrammar(), read:poolReading(),
      en2ar:poolTranslation('en2ar'), ar2en:poolTranslation('ar2en'),
      story:poolStory(), rewrite:poolRewrite()
    };
  }

  function build(){
    var pool = pools();
    var last = '', lastPass = '';
    try {
      last = localStorage.getItem(SIG_KEY) || '';
      lastPass = localStorage.getItem(PASS_KEY) || '';
    } catch(e){}

    // a retake should not repeat the reading passages of the previous paper
    var prevPass = lastPass ? lastPass.split(',') : [];
    var use = pool;
    if(prevPass.length && pool.read.length - prevPass.length >= 2){
      use = {};
      for(var k in pool){ use[k] = pool[k]; }
      use.read = pool.read.filter(function(p){ return prevPass.indexOf(p.id) === -1; });
    }

    var paper = null, tries = 0;
    do {
      paper = compose(use);
      tries++;
    } while (paper && paper.sig === last && tries < 6);
    try {
      localStorage.setItem(SIG_KEY, paper.sig);
      localStorage.setItem(PASS_KEY, (paper.passages || []).join(','));
    } catch(e){}
    return paper;
  }

  function apply(paper){
    var D = window.S1DATA || (window.S1DATA = {});
    var A = window.S1ANS || (window.S1ANS = {});
    var E = window.S1EXPL || (window.S1EXPL = {});
    D.exam = {ar:'الامتحان', en:'FINAL EXAM', minutes:paper.minutes || 60, sections:paper.sections};
    A.exam = {};
    E.exam = {};
    paper.sections.forEach(function(sec){
      sec.items.forEach(function(it){
        A.exam[it.n] = it.key;
        if(it.why) E.exam[it.n] = it.why;
      });
    });
  }

  return {build:build, apply:apply, pools:pools, essay:function(){ return ESSAY; }};
})();
