/* shared progress store — one place, used by the map and every station page */
window.S1Progress = (function(){
  'use strict';
  var KEY = 's1-revision-progress-v1';
  var STATIONS = ['vocabulary','grammar','rewrite','translation','story','writing','reading'];
  var listeners = [];

  function load(){
    try{
      var raw = localStorage.getItem(KEY);
      if(!raw) return {};
      var p = JSON.parse(raw);
      return (p && p.done) || {};
    }catch(e){ return {}; }
  }
  function save(done){
    try{ localStorage.setItem(KEY, JSON.stringify({done:done, updatedAt:Date.now()})); }catch(e){}
  }
  function notify(){
    listeners.forEach(function(fn){ try{ fn(); }catch(e){} });
  }
  var done = load();

  return {
    stations: STATIONS,
    load: function(){ done = load(); return done; },
    complete: function(id){
      if(STATIONS.indexOf(id) === -1) return false;
      done = load(); done[id] = true; save(done); notify(); return true;
    },
    completeExam: function(){
      done = load(); done.exam = true; save(done); notify(); return true;
    },
    reopen: function(id){
      done = load(); delete done[id]; save(done); notify();
    },
    reset: function(){ done = {}; save(done); notify(); },
    get: function(){
      done = load();
      return {done: done, count: STATIONS.filter(function(i){ return !!done[i]; }).length, total: STATIONS.length};
    },
    on: function(fn){ listeners.push(fn); }
  };
})();
