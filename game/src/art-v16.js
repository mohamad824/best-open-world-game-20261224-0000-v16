/* art-v16.js — v16 enhancement overlay on art-v15 */
(function(){
  'use strict';
  var HD = window.HD = window.HD || {};
  var THREE = window.THREE;

  // ---- seeded rng ----
  function makeRng(seed){ var s = (seed|0) || 1; return function(){ s = (s*1664525+1013904223)>>>0; return (s>>>0)/4294967296; }; }

  // ---- mat cache ----
  var _matCache = {};
  function mat(key, props){ if(_matCache[key]) return _matCache[key]; var m = new THREE.MeshStandardMaterial(props||{}); _matCache[key]=m; return m; }
  function matL(key, props){ if(_matCache[key]) return _matCache[key]; var m = new THREE.MeshLambertMaterial(props||{}); _matCache[key]=m; return m; }
  function matB(key, props){ if(_matCache[key]) return _matCache[key]; var m = new THREE.MeshBasicMaterial(props||{}); _matCache[key]=m; return m; }

  // ---- helpers ----
  function box(w,h,d,color,opts){ opts=opts||{}; var g=new THREE.BoxGeometry(w,h,d); var m=opts.emissive?mat(keyMat(color,opts),{color:color,roughness:opts.roughness!=null?opts.roughness:0.7,metalness:opts.metalness||0,emissive:opts.emissive||0,emissiveIntensity:opts.ei||0}):mat(keyMat(color,opts),{color:color,roughness:opts.roughness!=null?opts.roughness:0.7,metalness:opts.metalness||0}); var mesh=new THREE.Mesh(g,m); if(opts.pos) mesh.position.set(opts.pos[0],opts.pos[1],opts.pos[2]); if(opts.rot) mesh.rotation.set(opts.rot[0],opts.rot[1],opts.rot[2]); if(opts.scale) mesh.scale.set(opts.scale[0],opts.scale[1],opts.scale[2]); return mesh; }
  function keyMat(color,opts){ return 'm_'+color+'_'+(opts.roughness!=null?opts.roughness:'r')+'_'+(opts.metalness||0)+'_'+(opts.emissive?opts.emissive:'0'); }
  function cyl(rT,rB,h,segs,color,opts){ opts=opts||{}; var g=new THREE.CylinderGeometry(rT,rB,h,segs||8); var m=mat(keyMat(color,opts),{color:color,roughness:opts.roughness!=null?opts.roughness:0.7,metalness:opts.metalness||0,emissive:opts.emissive||0,emissiveIntensity:opts.ei||0}); var mesh=new THREE.Mesh(g,m); applyOpts(mesh,opts); return mesh; }
  function sph(r,segs,color,opts){ opts=opts||{}; var g=new THREE.SphereGeometry(r,segs||12,segs||8); var m=mat(keyMat(color,opts),{color:color,roughness:opts.roughness!=null?opts.roughness:0.7,metalness:opts.metalness||0,emissive:opts.emissive||0,emissiveIntensity:opts.ei||0}); var mesh=new THREE.Mesh(g,m); applyOpts(mesh,opts); return mesh; }
  function cone(r,h,segs,color,opts){ opts=opts||{}; var g=new THREE.ConeGeometry(r,h,segs||8); var m=mat(keyMat(color,opts),{color:color,roughness:opts.roughness!=null?opts.roughness:0.7,metalness:opts.metalness||0,emissive:opts.emissive||0,emissiveIntensity:opts.ei||0}); var mesh=new THREE.Mesh(g,m); applyOpts(mesh,opts); return mesh; }
  function torus(r,tube,segs,color,opts){ opts=opts||{}; var g=new THREE.TorusGeometry(r,tube,segs||8,segs||16); var m=mat(keyMat(color,opts),{color:color,roughness:opts.roughness!=null?opts.roughness:0.7,metalness:opts.metalness||0,emissive:opts.emissive||0,emissiveIntensity:opts.ei||0}); var mesh=new THREE.Mesh(g,m); applyOpts(mesh,opts); return mesh; }
  function blob(r,color,opts){ return sph(r,10,color,opts); }
  function applyOpts(mesh,opts){ if(opts.pos) mesh.position.set(opts.pos[0],opts.pos[1],opts.pos[2]); if(opts.rot) mesh.rotation.set(opts.rot[0],opts.rot[1],opts.rot[2]); if(opts.scale) mesh.scale.set(opts.scale[0],opts.scale[1],opts.scale[2]); }

  // gable prism geometry (triangular prism) correct normals
  function gablePrism(w,h,d){
    // triangular cross-section: base w, apex at top center height h, depth d
    var g = new THREE.BufferGeometry();
    var hw = w/2, hh = h, hd = d/2;
    // vertices: bottom triangle + top? Actually prism: two triangular faces (front/back) + 3 quads
    // Let's build as extruded triangle along z
    var verts = [];
    // front tri (z=+hd): base left/right bottom, apex top center
    // back tri (z=-hd)
    // indices
    // triangle vertices: A=(-hw,0,hd), B=(hw,0,hd), C=(0,hh,hd) front; D=(-hw,0,-hd), E=(hw,0,-hd), F=(0,hh,-hd) back
    var A=[-hw,0,hd], B=[hw,0,hd], C=[0,hh,hd];
    var D=[-hw,0,-hd], E=[hw,0,-hd], F=[0,hh,-hd];
    // push all
    var all=[A,B,C,D,E,F];
    for(var i=0;i<all.length;i++) verts.push(all[i][0],all[i][1],all[i][2]);
    var idx=[];
    // front tri
    idx.push(0,1,2);
    // back tri (reversed)
    idx.push(5,4,3);
    // bottom quad A-B-E-D
    idx.push(0,1,4, 0,4,3);
    // left quad A-D-F-C
    idx.push(0,3,5, 0,5,2);
    // right quad B-C-F-E
    idx.push(1,2,5, 1,5,4);
    g.setAttribute('position', new THREE.Float32BufferAttribute(verts,3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  // canvas textures
  function makeFlowerTex(){
    var c=document.createElement('canvas'); c.width=64; c.height=64; var ctx=c.getContext('2d');
    ctx.fillStyle='#2e7d32'; ctx.fillRect(0,0,64,64);
    for(var i=0;i<12;i++){ ctx.fillStyle='hsl('+(300+Math.random()*60)+',70%,60%)'; ctx.beginPath(); ctx.arc(Math.random()*64,Math.random()*64,3+Math.random()*4,0,Math.PI*2); ctx.fill(); }
    var t=new THREE.CanvasTexture(c); t.needsUpdate=true; return t;
  }
  function makeSparkleTex(){
    var c=document.createElement('canvas'); c.width=32; c.height=32; var ctx=c.getContext('2d');
    ctx.fillStyle='rgba(0,0,0,0)'; ctx.fillRect(0,0,32,32);
    var g=ctx.createRadialGradient(16,16,0,16,16,16); g.addColorStop(0,'rgba(255,240,180,1)'); g.addColorStop(1,'rgba(255,240,180,0)');
    ctx.fillStyle=g; ctx.fillRect(0,0,32,32);
    var t=new THREE.CanvasTexture(c); t.needsUpdate=true; return t;
  }
  function makeBannerTex(txt){
    var c=document.createElement('canvas'); c.width=128; c.height=32; var ctx=c.getContext('2d');
    ctx.fillStyle='#8b0000'; ctx.fillRect(0,0,128,32);
    ctx.fillStyle='#ffd700'; ctx.font='bold 18px sans-serif'; ctx.textAlign='center'; ctx.fillText(txt||'AETHERIA',64,22);
    var t=new THREE.CanvasTexture(c); t.needsUpdate=true; return t;
  }

  // state
  var state = { scene:null, camera:null, renderer:null, group:null, rng:null, mode:'cover', t:0, enhancements:[] };

  // original refs
  var orig = { init:null, setupShot:null, update:null };

  function ensureWrap(){
    var a15 = HD.artV15;
    if(!a15) return false;
    if(orig.init) return true;
    orig.init = a15.init;
    orig.setupShot = a15.setupShot;
    orig.update = a15.update;
    a15.init = function(){ var r = orig.init?orig.init.apply(this,arguments):null; state.scene = (a15.state&&a15.state.scene)||state.scene; state.camera = (a15.state&&a15.state.camera)||state.camera; state.renderer = (a15.state&&a15.state.renderer)||state.renderer; if(!state.scene && HD.scene) state.scene=HD.scene; if(!state.camera && HD.camera) state.camera=HD.camera; if(!state.renderer && HD.renderer) state.renderer=HD.renderer; return r; };
    a15.setupShot = function(mode){ state.mode = mode||state.mode; var cam = orig.setupShot?orig.setupShot.apply(this,arguments):null; state.scene = (a15.state&&a15.state.scene)||state.scene; state.camera = (a15.state&&a15.state.camera)||state.camera||cam; state.renderer = (a15.state&&a15.state.renderer)||state.renderer; removeGroup(); addEnhancements(mode); return cam; };
    a15.update = function(dt){ if(orig.update) orig.update.apply(this,arguments); animate(dt); };
    // also store on HD.artV16
    HD.artV16 = { init:a15.init, setupShot:a15.setupShot, update:a15.update, state:state };
    return true;
  }

  function removeGroup(){
    if(state.group && state.scene){ try{ state.scene.remove(state.group); }catch(e){} }
    state.group = new THREE.Group();
    state.enhancements = [];
    if(state.scene){ try{ state.scene.add(state.group); }catch(e){} }
  }

  function addEnhancements(mode){
    if(!state.scene){ return; }
    if(!state.group){ state.group=new THREE.Group(); try{ state.scene.add(state.group);}catch(e){} }
    state.rng = makeRng( (mode||'cover').charCodeAt(0)*100 + 7 );
    if(mode==='cover' || mode==='forest' || mode==='snow') buildCover();
    if(mode==='boss') buildBoss();
    if(mode==='map' || mode==='inventory') buildMapInv();
    if(mode==='town') buildTown();
    buildExtraDetail(mode);
    buildBackdrop(mode);
    buildCityDetail(mode);
    buildModeSpecific(mode);
    buildNature(mode);
    buildParticles(mode);
    buildLighting(mode);
    buildUIProps(mode);
  }

  function buildUIProps(mode){
    var g=state.group; var rng=state.rng;
    // floating labels
    for(var i=0;i<8;i++){
      var label = new THREE.Mesh(new THREE.PlaneGeometry(2.5,0.6), new THREE.MeshBasicMaterial({color:0x111111,transparent:true,opacity:0.7,side:THREE.DoubleSide}));
      label.position.set(-12+i*3, 2.5, -8+rng()*4);
      g.add(label);
    }
    // compass marker
    g.add(cone(0.3,0.6,6,'#ff4444',{pos:[0,4,0]}));
    // minimap frame
    g.add(box(1.2,0.05,1.2,'#3a3a3a',{pos:[6,0.1,6]}));
    // quest panel
    g.add(box(2.0,1.2,0.1,'#2a2a3a',{pos:[-6,1.5,8]}));
    // inventory grid cells
    for(var r=0;r<4;r++){
      for(var c=0;c<6;c++){
        g.add(box(0.35,0.35,0.05,rng()>0.7?'#d4af37':'#4a4a5a',{pos:[-4+c*0.45,0.2+r*0.45,10]}));
      }
    }
    // skill tree nodes
    for(var s=0;s<12;s++){
      g.add(sph(0.12,8,'#7fdfff',{pos:[4+ (s%4)*0.7, 0.3+Math.floor(s/4)*0.7, 10]}));
    }
    // health bar
    g.add(box(2.0,0.15,0.05,'#33cc33',{pos:[0,3.5,6]}));
    // stamina bar
    g.add(box(1.6,0.12,0.05,'#ccaa33',{pos:[0,3.2,6]}));
  }

  function buildParticles(mode){
    var g=state.group; var rng=state.rng;
    var spTex = makeSparkleTex();
    // fireflies
    for(var f=0;f<50;f++){
      var s = new THREE.Sprite(new THREE.SpriteMaterial({map:spTex,transparent:true,opacity:0.9,color:0xffff88}));
      s.position.set(-20+rng()*40, 0.5+rng()*3, -15+rng()*30);
      s.scale.set(0.12,0.12,1);
      g.add(s);
    }
    // leaves
    for(var l=0;l<40;l++){
      var leaf = new THREE.Mesh(new THREE.PlaneGeometry(0.15,0.1), new THREE.MeshBasicMaterial({color:rng()>0.5?'#6a9a3a':'#8a6a2a',side:THREE.DoubleSide}));
      leaf.position.set(-18+rng()*36, 1+rng()*4, -14+rng()*28);
      leaf.rotation.set(rng()*Math.PI, rng()*Math.PI, rng()*Math.PI);
      g.add(leaf);
    }
    // dust
    for(var d=0;d<60;d++){
      var ds = new THREE.Sprite(new THREE.SpriteMaterial({map:spTex,transparent:true,opacity:0.4}));
      ds.position.set(-20+rng()*40, 0.3+rng()*5, -15+rng()*30);
      ds.scale.set(0.08,0.08,1);
      g.add(ds);
    }
    // smoke
    for(var sm=0;sm<12;sm++){
      var smoke = new THREE.Sprite(new THREE.SpriteMaterial({map:spTex,transparent:true,opacity:0.35,color:0xcccccc}));
      smoke.position.set(-10+rng()*20, 2+rng()*3, -8+rng()*16);
      smoke.scale.set(0.6,0.6,1);
      g.add(smoke);
    }
    // sparks
    for(var sk=0;sk<30;sk++){
      var spark = new THREE.Sprite(new THREE.SpriteMaterial({map:spTex,transparent:true,opacity:0.9,color:0xff8844}));
      spark.position.set(-12+rng()*24, 0.5+rng()*2, -10+rng()*20);
      spark.scale.set(0.1,0.1,1);
      g.add(spark);
    }
  }

  function buildLighting(mode){
    var g=state.group; var rng=state.rng;
    // sun
    var sun = new THREE.DirectionalLight(0xfff5e0,1.2);
    sun.position.set(30,40,20);
    g.add(sun);
    // ambient
    var amb = new THREE.AmbientLight(0x8090b0,0.5);
    g.add(amb);
    // hemisphere
    var hemi = new THREE.HemisphereLight(0x87ceeb,0x3a5a3a,0.6);
    g.add(hemi);
    // point lights scattered
    for(var i=0;i<15;i++){
      var pl = new THREE.PointLight('hsl('+(rng()*360)+',60%,70%)',0.6+rng()*0.6,10+rng()*8);
      pl.position.set(-20+rng()*40,2+rng()*4,-15+rng()*30);
      g.add(pl);
    }
    // rim lights
    for(var r=0;r<4;r++){
      var rim = new THREE.SpotLight(0xffffff,0.8,40,0.6,0.5);
      rim.position.set(-20+r*12,15,-10);
      rim.target.position.set(0,0,0);
      g.add(rim);
      g.add(rim.target);
    }
  }

  function buildNature(mode){
    var g=state.group; var rng=state.rng;
    // pines
    for(var p=0;p<30;p++){
      g.add(cyl(0.08,0.15,1.0+rng()*0.8,6,'#4a3018',{pos:[-30+rng()*60,0.5,-25+rng()*50]}));
      for(var layer=0;layer<3;layer++){
        g.add(cone(1.2-layer*0.25,1.0,6,'#1a4a1a',{pos:[-30+rng()*60,1.2+layer*0.9,-25+rng()*50]}));
      }
    }
    // palms
    for(var pa=0;pa<12;pa++){
      g.add(cyl(0.12,0.18,2.5+rng()*1.5,6,'#6a5a3a',{pos:[-20+rng()*40,1.2,-10+rng()*20]}));
      for(var fr=0;fr<5;fr++){
        var ang=(fr/5)*Math.PI*2;
        g.add(box(1.5,0.08,0.25,'#2a7a2a',{pos:[-20+rng()*40+Math.cos(ang)*0.8,3.2+rng()*0.3,-10+rng()*20+Math.sin(ang)*0.8],rot:[0,0,ang]}));
      }
    }
    // cactus
    for(var ca=0;ca<8;ca++){
      g.add(cyl(0.15,0.18,2.0+rng()*1.0,8,'#2a6a2a',{pos:[-15+rng()*30,1.0,-12+rng()*24]}));
      g.add(cyl(0.08,0.1,1.0+rng()*0.5,6,'#2a6a2a',{pos:[-15+rng()*30+0.35,1.6,-12+rng()*24],rot:[0,0,0.4]}));
    }
    // bushes
    for(var bu=0;bu<40;bu++){
      g.add(blob(0.3+rng()*0.4,'hsl('+(100+rng()*40)+',50%,35%)',{pos:[-25+rng()*50,0.25,-20+rng()*40]}));
    }
    // mushrooms
    for(var mu=0;mu<15;mu++){
      g.add(cyl(0.05,0.08,0.3+rng()*0.2,6,'#d8c8a0',{pos:[-20+rng()*40,0.15,-15+rng()*30]}));
      g.add(sph(0.18+rng()*0.1,8,rng()>0.5?'#cc3333':'#ff8844',{pos:[-20+rng()*40,0.35+rng()*0.1,-15+rng()*30]}));
    }
    // flowers dense
    for(var fl=0;fl<80;fl++){
      var col='hsl('+(rng()*360)+',75%,60%)';
      g.add(sph(0.06+rng()*0.05,6,col,{pos:[-25+rng()*50,0.1,-20+rng()*40],emissive:col,ei:0.2}));
    }
    // rocks
    for(var ro=0;ro<25;ro++){
      g.add(blob(0.2+rng()*0.5,'#6a6a6a',{pos:[-25+rng()*50,0.15,-20+rng()*40],roughness:0.9}));
    }
  }

  function buildModeSpecific(mode){
    var g=state.group; var rng=state.rng;
    if(mode==='cover'){
      // extra hero details
      for(var i=0;i<6;i++){
        g.add(box(0.06,0.4,0.06,'#9ad6d6',{pos:[-6+ (i%3-1)*0.12,2.45+i*0.05,0.15*(i%2?1:-1)]}));
      }
      // foreground stones
      for(var s=0;s<15;s++){
        g.add(blob(0.15+rng()*0.2,'#6a6a6a',{pos:[-9+rng()*6,0.08,26+rng()*4]}));
      }
      // sparkle ring around hero
      var spTex = makeSparkleTex();
      for(var sp=0;sp<24;sp++){
        var ang = (sp/24)*Math.PI*2;
        var s = new THREE.Sprite(new THREE.SpriteMaterial({map:spTex,transparent:true,opacity:0.7,color:0x7fdfff}));
        s.position.set(-6+Math.cos(ang)*2.5,1.0+Math.sin(ang*2)*0.3,26+Math.sin(ang)*2.5);
        s.scale.set(0.25,0.25,1);
        g.add(s);
      }
    }
    if(mode==='boss'){
      // arena floor
      var arena = new THREE.Mesh(new THREE.CircleGeometry(18,32), new THREE.MeshBasicMaterial({color:'#3a2a2a'}));
      arena.position.set(0,0.01,0);
      arena.rotation.x=-Math.PI/2;
      g.add(arena);
      // broken pillars
      for(var bp=0;bp<8;bp++){
        var ang=(bp/8)*Math.PI*2;
        g.add(cyl(0.6,0.8,2+rng()*2,8,'#5a5a5a',{pos:[Math.cos(ang)*14,1,Math.sin(ang)*14]}));
      }
      // lava cracks
      for(var lc=0;lc<6;lc++){
        var crack = new THREE.Mesh(new THREE.PlaneGeometry(8,0.4), new THREE.MeshBasicMaterial({color:'#ff4400',transparent:true,opacity:0.9}));
        crack.position.set((rng()-0.5)*10,0.03,(rng()-0.5)*10);
        crack.rotation.x=-Math.PI/2;
        crack.rotation.z=rng()*Math.PI;
        g.add(crack);
      }
      // obsidian crystals
      for(var oc=0;oc<10;oc++){
        g.add(cone(0.3+rng()*0.4,1.5+rng()*2,5,'#1a1a2a',{pos:[(rng()-0.5)*16,0.5,(rng()-0.5)*16]}));
      }
    }
    if(mode==='map' || mode==='inventory'){
      // parchment frame
      var frame = new THREE.Mesh(new THREE.PlaneGeometry(12,8), new THREE.MeshBasicMaterial({color:'#d8c8a0'}));
      frame.position.set(0,0.5,-5);
      g.add(frame);
      // gold border
      g.add(box(12.4,0.2,0.2,'#d4af37',{pos:[0,0.5,-1]}));
      g.add(box(12.4,0.2,0.2,'#d4af37',{pos:[0,0.5,-9]}));
      g.add(box(0.2,0.2,8.4,'#d4af37',{pos:[-6.1,0.5,-5]}));
      g.add(box(0.2,0.2,8.4,'#d4af37',{pos:[6.1,0.5,-5]}));
    }
    if(mode==='town'){
      // extra bunting
      for(var b=0;b<20;b++){
        var flag = cone(0.12,0.25,4, b%2?'#ff6666':'#66aaff',{pos:[-15+b*1.6,3.6+Math.sin(b)*0.3,-12]});
        g.add(flag);
      }
      // extra lanterns
      for(var l=0;l<12;l++){
        var lan = sph(0.12,8,'#ffcc66',{pos:[-18+l*3,2.4,-6+rng()*4],emissive:'#ffaa33',ei:1});
        g.add(lan);
      }
    }
  }

  function buildCityDetail(mode){
    var g=state.group; var rng=state.rng;
    // district blocks
    for(var db=0;db<12;db++){
      var block = new THREE.Group();
      var bw = 4+rng()*3, bh = 2+rng()*3, bd = 3+rng()*2;
      block.add(box(bw,bh,bd,'hsl('+(200+rng()*40)+',25%,'+(30+rng()*15)+'%)',{pos:[0,bh/2,0]}));
      // roof
      block.add(box(bw+0.3,0.25,bd+0.3,'#5a3a2a',{pos:[0,bh+0.12,0]}));
      block.position.set(-30+db*5.5,0,-25+rng()*10);
      g.add(block);
    }
    // streets
    for(var st=0;st<6;st++){
      var street = new THREE.Mesh(new THREE.PlaneGeometry(60,2.5), new THREE.MeshBasicMaterial({color:'#6a6a6a'}));
      street.position.set(0,0.01,-20+st*7);
      street.rotation.x=-Math.PI/2;
      g.add(street);
    }
    // river strips
    for(var rs=0;rs<8;rs++){
      var rstrip = new THREE.Mesh(new THREE.PlaneGeometry(2,12), new THREE.MeshBasicMaterial({color:'#2a6a8a',transparent:true,opacity:0.8}));
      rstrip.position.set(-10+rs*3,0.02,-5);
      rstrip.rotation.x=-Math.PI/2;
      g.add(rstrip);
    }
    // bridges
    for(var br=0;br<2;br++){
      var bridge = box(6,0.4,2.5,'#8a7a5a',{pos:[-5+br*20,0.2,-5]});
      g.add(bridge);
      var rail1 = box(6,0.6,0.15,'#6a5a3a',{pos:[-5+br*20,0.5,-6.2]});
      var rail2 = box(6,0.6,0.15,'#6a5a3a',{pos:[-5+br*20,0.5,-3.8]});
      g.add(rail1); g.add(rail2);
    }
    // lamp posts
    for(var lp=0;lp<20;lp++){
      g.add(cyl(0.06,0.08,3.0,6,'#3a3a3a',{pos:[-25+lp*2.6,1.5,-8+rng()*4]}));
      var lamp = sph(0.18,8,'#ffdd88',{pos:[-25+lp*2.6,3.1,-8+rng()*4],emissive:'#ffaa44',ei:1.2});
      g.add(lamp);
      var lpl = new THREE.PointLight(0xffaa44,0.7,8);
      lpl.position.copy(lamp.position);
      g.add(lpl);
    }
    // market stalls
    for(var ms=0;ms<10;ms++){
      g.add(box(1.6,1.1,1.2,'#7a4a2a',{pos:[-20+ms*4,0.55,-18+rng()*6]}));
      var awning = new THREE.Mesh(new THREE.PlaneGeometry(2.0,1.0), new THREE.MeshBasicMaterial({color: ms%2?'#cc3333':'#3366cc',side:THREE.DoubleSide}));
      awning.position.set(-20+ms*4,1.8,-18+rng()*6);
      awning.rotation.x=0.3;
      g.add(awning);
    }
    // fountain
    g.add(cyl(2.5,2.8,0.6,16,'#9a9a9a',{pos:[0,0.3,0]}));
    g.add(cyl(0.4,0.6,1.2,12,'#7a7a7a',{pos:[0,1.1,0]}));
    var water = new THREE.Mesh(new THREE.CircleGeometry(2.3,24), new THREE.MeshBasicMaterial({color:'#4a8aff',transparent:true,opacity:0.7}));
    water.position.set(0,0.62,0);
    water.rotation.x=-Math.PI/2;
    g.add(water);
    // NPCs
    for(var npc=0;npc<18;npc++){
      var ng = new THREE.Group();
      ng.position.set(-25+npc*3,0,-12+rng()*20);
      ng.add(box(0.45,0.95,0.3,'hsl('+(rng()*360)+',40%,50%)',{pos:[0,0.48,0]}));
      ng.add(sph(0.2,10,'#e8c4a0',{pos:[0,1.15,0]}));
      ng.add(box(0.5,0.08,0.35,'#2a1a0a',{pos:[0,0.04,0]}));
      g.add(ng);
    }
    // trees along streets
    for(var tr=0;tr<16;tr++){
      g.add(cyl(0.1,0.15,1.4,6,'#5a3a1a',{pos:[-28+tr*3.6,0.7,-14+rng()*2]}));
      g.add(cone(0.9,1.8,6,'#2a6a2a',{pos:[-28+tr*3.6,2.4,-14+rng()*2]}));
    }
    // castle on hill
    g.add(box(8,6,8,'#7a7a8a',{pos:[25,3,20]}));
    g.add(cone(5,4,8,'#5a5a6a',{pos:[25,8,20]}));
    // banners
    for(var bn=0;bn<4;bn++){
      var ban = new THREE.Mesh(new THREE.PlaneGeometry(1.5,1.0), new THREE.MeshBasicMaterial({map:makeBannerTex('CASTLE'),side:THREE.DoubleSide}));
      ban.position.set(21+bn*2.5,7,16);
      g.add(ban);
    }
    // harbour lake
    var lake = new THREE.Mesh(new THREE.CircleGeometry(8,32), new THREE.MeshBasicMaterial({color:'#1a5a8a',transparent:true,opacity:0.85}));
    lake.position.set(-15,0.02,18);
    lake.rotation.x=-Math.PI/2;
    g.add(lake);
    // lighthouse
    g.add(cyl(0.8,1.0,6.0,12,'#d8d8d0',{pos:[-15,3,18]}));
    g.add(cone(1.0,1.2,12,'#cc3333',{pos:[-15,6.6,18]}));
    var lightbeam = new THREE.PointLight(0xffffff,2.0,30);
    lightbeam.position.set(-15,7.2,18);
    g.add(lightbeam);
    // sailboats
    for(var sb=0;sb<3;sb++){
      var boat = new THREE.Group();
      boat.position.set(-18+sb*5,0.2,16+rng()*4);
      boat.add(box(2.0,0.4,1.0,'#6b4a2a',{pos:[0,0,0]}));
      boat.add(cyl(0.06,0.06,2.0,6,'#6b4a2a',{pos:[0,1.0,0]}));
      var sail = new THREE.Mesh(new THREE.PlaneGeometry(1.6,2.0), new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide}));
      sail.position.set(0,1.2,0.05);
      boat.add(sail);
      g.add(boat);
    }
  }

  function buildBackdrop(mode){
    var g=state.group; var rng=state.rng;
    // mountain ridge for town/cover
    for(var m=0;m<18;m++){
      var mh = 6+rng()*14;
      var mc = cone(3+rng()*4, mh, 6, rng()>0.5?'#3a2a5a':'#2a3a6a',{pos:[-60+m*7, mh/2-1, -160+rng()*30]});
      g.add(mc);
      var cap = cone(1+rng()*1.5, mh*0.22, 6, '#dce6f0',{pos:[-60+m*7, mh-0.5, -160+rng()*30]});
      g.add(cap);
    }
    // clouds
    for(var c=0;c<12;c++){
      var cloud = new THREE.Group();
      for(var cb=0;cb<4;cb++){
        cloud.add(sph(1.2+rng()*1.0,8,'#ffffff',{pos:[cb*1.2, rng()*0.4, rng()*0.6],opacity:0.85}));
      }
      cloud.position.set(-40+rng()*80, 18+rng()*6, -80-rng()*60);
      g.add(cloud);
    }
    // birds
    for(var bi=0;bi<15;bi++){
      var bird = new THREE.Group();
      bird.add(box(0.35,0.05,0.08,'#2a2a2a',{pos:[0,0,0]}));
      bird.add(box(0.12,0.05,0.08,'#2a2a2a',{pos:[0.22,0.02,0],rot:[0,0,-0.4]}));
      bird.add(box(0.12,0.05,0.08,'#2a2a2a',{pos:[-0.22,0.02,0],rot:[0,0,0.4]}));
      bird.position.set(-30+rng()*60, 12+rng()*8, -40+rng()*20);
      bird.userData.birdIdx=bi;
      g.add(bird);
    }
    // extra trees
    for(var t=0;t<25;t++){
      var trunk = cyl(0.12,0.18,1.2+rng()*1.5,6,'#5a3a1a',{pos:[-20+rng()*40,0.6,-15+rng()*30]});
      g.add(trunk);
      var crown = cone(1.0+rng()*0.8,2.0+rng()*1.5,6,rng()>0.5?'#2a6a2a':'#1a5a2a',{pos:[-20+rng()*40,2.2+rng()*0.8,-15+rng()*30]});
      g.add(crown);
    }
    // rocks scattered
    for(var r=0;r<20;r++){
      var rock = blob(0.3+rng()*0.6,'#7a7a7a',{pos:[-25+rng()*50,0.2,-20+rng()*40],roughness:0.9});
      g.add(rock);
    }
    // flowers field
    for(var fl=0;fl<60;fl++){
      var flower = sph(0.08+rng()*0.06,6,'hsl('+(rng()*360)+',75%,60%)',{pos:[-25+rng()*50,0.12,-20+rng()*40]});
      g.add(flower);
    }
    // sparkle dust
    var spTex = makeSparkleTex();
    for(var sp=0;sp<40;sp++){
      var s = new THREE.Sprite(new THREE.SpriteMaterial({map:spTex,transparent:true,opacity:0.4}));
      s.position.set(-20+rng()*40, 0.5+rng()*4, -15+rng()*30);
      s.scale.set(0.2,0.2,1);
      g.add(s);
    }
    // ambient point lights
    for(var al=0;al<5;al++){
      var apl = new THREE.PointLight(0xfff5e0,0.5,15);
      apl.position.set(-15+al*8,3,-10+rng()*5);
      g.add(apl);
    }
    // ground patches
    for(var gp=0;gp<8;gp++){
      var patch = new THREE.Mesh(new THREE.PlaneGeometry(3+rng()*2,3+rng()*2), new THREE.MeshBasicMaterial({color:rng()>0.5?'#4a8a3a':'#5a9a4a',transparent:true,opacity:0.6}));
      patch.position.set(-18+gp*5,0.02,-12+rng()*8);
      patch.rotation.x=-Math.PI/2;
      g.add(patch);
    }
  }

  function buildExtraDetail(mode){
    var g=state.group; var rng=state.rng;
    // extra foreground details for all modes
    for(var i=0;i<30;i++){
      var tuft = cone(0.04+rng()*0.06,0.15+rng()*0.2,5,'#3a7a2a',{pos:[-12+rng()*24,0.08, -5+rng()*15]});
      g.add(tuft);
    }
    for(var j=0;j<12;j++){
      var rock = blob(0.2+rng()*0.35,'#6a6a6a',{pos:[-15+rng()*30,0.1,-8+rng()*20],roughness:0.9});
      g.add(rock);
    }
    // small flowers
    for(var f=0;f<40;f++){
      var fl = sph(0.06+rng()*0.05,6,'hsl('+(rng()*360)+',70%,60%)',{pos:[-14+rng()*28,0.12,-6+rng()*18],emissive:'hsl('+(rng()*360)+',70%,60%)',ei:0.3});
      g.add(fl);
    }
    // dust motes
    var spTex = makeSparkleTex();
    var dg = new THREE.Group();
    for(var d=0;d<35;d++){
      var s = new THREE.Sprite(new THREE.SpriteMaterial({map:spTex,transparent:true,opacity:0.5}));
      s.position.set(-10+rng()*20, 0.5+rng()*3, -8+rng()*16);
      s.scale.set(0.15,0.15,1);
      dg.add(s);
    }
    g.add(dg);
    // extra lights
    for(var li=0;li<3;li++){
      var pl = new THREE.PointLight(0xfff0cc,0.6,12);
      pl.position.set(-8+li*8,2.5,-4+rng()*4);
      g.add(pl);
    }
    if(mode==='cover'){
      // extra flower patches
      for(var fp=0;fp<12;fp++){
        var p = new THREE.Mesh(new THREE.PlaneGeometry(0.9,0.9), new THREE.MeshBasicMaterial({map:makeFlowerTex(),transparent:true}));
        p.position.set(-9+fp*1.1,0.04,29+rng()*1.5);
        p.rotation.x=-Math.PI/2;
        g.add(p);
      }
      // extra grass tufts
      for(var gt=0;gt<30;gt++){
        g.add(cone(0.04,0.2,5,'#4a8a3a',{pos:[-9+rng()*6,0.1,27+rng()*4]}));
      }
    }
    if(mode==='boss'){
      // extra ember clusters
      var ep2 = new THREE.Group();
      for(var e=0;e<50;e++){
        var s2=new THREE.Sprite(new THREE.SpriteMaterial({map:spTex,transparent:true,opacity:0.7,color:0xff4400}));
        s2.position.set((rng()-0.5)*16, rng()*10, (rng()-0.5)*16);
        s2.scale.set(0.35,0.35,1);
        ep2.add(s2);
      }
      g.add(ep2);
      // basalt rocks
      for(var br=0;br<8;br++){
        g.add(box(1.2+rng()*1.5,0.8+rng()*1.2,1.2+rng()*1.5,'#2a2a2a',{pos:[-6+rng()*12,0.4,-6+rng()*12],roughness:0.95}));
      }
    }
    if(mode==='town'){
      // extra market stalls
      for(var ms=0;ms<5;ms++){
        g.add(box(1.4,1.0,1.0,'#8b5a2b',{pos:[-10+ms*4,0.5,-12+rng()*3]}));
        var aw = new THREE.Mesh(new THREE.PlaneGeometry(1.6,0.8), new THREE.MeshBasicMaterial({color:0xcc3333,side:THREE.DoubleSide}));
        aw.position.set(-10+ms*4,1.6,-12+rng()*3);
        g.add(aw);
      }
      // extra walkers
      for(var w=0;w<8;w++){
        var wg=new THREE.Group();
        wg.position.set(-12+w*3,0,-2+rng()*4);
        wg.add(box(0.45,0.95,0.3,'#4a6a8a',{pos:[0,0.48,0]}));
        wg.add(sph(0.2,10,'#e8c4a0',{pos:[0,1.15,0]}));
        g.add(wg);
      }
    }
    if(mode==='map' || mode==='inventory'){
      // gold frame sparkles only
      var gf = new THREE.Group();
      for(var gf_i=0;gf_i<18;gf_i++){
        var s3=new THREE.Sprite(new THREE.SpriteMaterial({map:spTex,transparent:true,opacity:0.8,color:0xffd700}));
        s3.position.set((rng()-0.5)*8, (rng())*1.5+0.3, (rng()-0.5)*8);
        s3.scale.set(0.2,0.2,1);
        gf.add(s3);
      }
      g.add(gf);
    }
  }

  // ---- Cover build ----
  function buildCover(){
    var g=state.group; var rng=state.rng;
    // hero at (-6,0,26) facing +z
    var hero = new THREE.Group();
     hero.position.set(-6,0,26);
     hero.scale.set(1.3,1.3,1.3);
    // boots
    hero.add(box(0.35,0.25,0.4,'#2a1a0a',{pos:[-0.18,0.12,0]}));
    hero.add(box(0.35,0.25,0.4,'#2a1a0a',{pos:[0.18,0.12,0]}));
    // legs
    hero.add(box(0.28,0.9,0.28,'#1a3a5a',{pos:[-0.18,0.68,0]}));
    hero.add(box(0.28,0.9,0.28,'#1a3a5a',{pos:[0.18,0.68,0]}));
    // tunic
    hero.add(box(0.7,1.0,0.4,'#0e6b6b',{pos:[0,1.55,0]}));
    // gold trim belt
    hero.add(box(0.72,0.12,0.42,'#d4af37',{pos:[0,1.05,0]}));
    // cape crimson (segmented)
    for(var i=0;i<5;i++){
      var seg = box(0.75,0.45,0.08,'#9b1c31',{pos:[0,1.6-i*0.35,-0.25-i*0.05]});
      seg.userData.capeIdx=i;
      hero.add(seg);
    }
    // arms
    hero.add(box(0.22,0.75,0.22,'#0e6b6b',{pos:[-0.48,1.5,0.1],rot:[0,0,0.2]}));
    hero.add(box(0.22,0.75,0.22,'#0e6b6b',{pos:[0.48,1.5,0.1],rot:[0,0,-0.2]}));
    // shield teal/gold
    var sh = box(0.55,0.75,0.12,'#1a7a6a',{pos:[-0.7,1.45,0.3]});
    hero.add(sh);
    hero.add(box(0.5,0.08,0.05,'#d4af37',{pos:[-0.7,1.8,0.36]}));
    // sword glowing cyan raised
    var sw = box(0.08,1.5,0.08,'#7fdfff',{pos:[0.7,2.0,0.3],rot:[0.3,0,0.5]});
    sw.material = mat('swcyan',{color:'#7fdfff',emissive:'#7fdfff',emissiveIntensity:1.2,roughness:0.3});
    hero.add(sw);
    // head
    hero.add(sph(0.28,14,'#e8c4a0',{pos:[0,2.25,0.05]}));
    // face details
    // eyes white
     hero.add(sph(0.085,8,'#ffffff',{pos:[-0.09,2.28,0.34]}));
     hero.add(sph(0.085,8,'#ffffff',{pos:[0.09,2.28,0.34]}));
     // iris teal
     hero.add(sph(0.05,8,'#1a9a8a',{pos:[-0.09,2.28,0.39]}));
     hero.add(sph(0.05,8,'#1a9a8a',{pos:[0.09,2.28,0.39]}));
     // pupil
     hero.add(sph(0.025,6,'#0a2a2a',{pos:[-0.09,2.28,0.42]}));
     hero.add(sph(0.025,6,'#0a2a2a',{pos:[0.09,2.28,0.42]}));
     // highlight
     hero.add(sph(0.014,6,'#ffffff',{pos:[-0.075,2.3,0.43]}));
     hero.add(sph(0.014,6,'#ffffff',{pos:[0.105,2.3,0.43]}));
    // brows
    hero.add(box(0.1,0.03,0.05,'#3a2a1a',{pos:[-0.09,2.36,0.32]}));
    hero.add(box(0.1,0.03,0.05,'#3a2a1a',{pos:[0.09,2.36,0.32]}));
    // nose
    hero.add(cone(0.025,0.08,6,'#e0b090',{pos:[0,2.22,0.34],rot:[Math.PI/2,0,0]}));
    // smile arc (torus)
    var smile = torus(0.12,0.015,8,'#a05030',{pos:[0,2.14,0.32],rot:[Math.PI,0,0]});
    hero.add(smile);
    // blush
    hero.add(sph(0.05,6,'#ff9aa2',{pos:[-0.18,2.18,0.28]}));
    hero.add(sph(0.05,6,'#ff9aa2',{pos:[0.18,2.18,0.28]}));
    // hair cap silver-teal
     hero.add(sph(0.26,10,'#9ad6d6',{pos:[0,2.32,-0.12],scale:[1,0.7,0.75]}));
    // spikes
    for(var s=0;s<6;s++){
      var ang = (s/6)*Math.PI*2;
      hero.add(cone(0.05,0.25,5,'#9ad6d6',{pos:[Math.cos(ang)*0.22,2.45,Math.sin(ang)*0.15],rot:[0,0,ang]}));
    }
    // side locks
    hero.add(box(0.08,0.35,0.08,'#9ad6d6',{pos:[-0.25,2.05,0.15],rot:[0,0,0.3]}));
    hero.add(box(0.08,0.35,0.08,'#9ad6d6',{pos:[0.25,2.05,0.15],rot:[0,0,-0.3]}));
    // circlet gem
    hero.add(torus(0.3,0.02,8,'#d4af37',{pos:[0,2.42,0],rot:[Math.PI/2,0,0]}));
    hero.add(sph(0.04,6,'#7fdfff',{pos:[0,2.42,0.3]}));
    g.add(hero);
    hero.userData.isHero=true;

    // companion floating white round creature
     var comp = new THREE.Group();
     comp.position.set(-4.0,2.9,26);
     comp.scale.set(0.35,0.35,0.35);
    comp.add(sph(0.45,12,'#ffffff',{pos:[0,0,0]}));
    // eyes
    comp.add(sph(0.1,8,'#2a2a4a',{pos:[-0.12,0.1,0.38]}));
    comp.add(sph(0.1,8,'#2a2a4a',{pos:[0.12,0.1,0.38]}));
    comp.add(sph(0.04,6,'#ffffff',{pos:[-0.09,0.13,0.45]}));
    comp.add(sph(0.04,6,'#ffffff',{pos:[0.15,0.13,0.45]}));
    // ears
    comp.add(cone(0.12,0.35,6,'#f0f0ff',{pos:[-0.35,0.4,0],rot:[0,0,-0.6]}));
    comp.add(cone(0.12,0.35,6,'#f0f0ff',{pos:[0.35,0.4,0],rot:[0,0,0.6]}));
    // halo
    comp.add(torus(0.55,0.03,12,'#ffd700',{pos:[0,0.7,0],rot:[Math.PI/2,0,0]}));
    g.add(comp);
    comp.userData.isCompanion=true;

    // foreground flower patches
    var ftex = makeFlowerTex();
    for(var f=0;f<8;f++){
      var fp = new THREE.Mesh(new THREE.PlaneGeometry(1.2,1.2), new THREE.MeshBasicMaterial({map:ftex,transparent:true}));
      fp.position.set(-8+f*1.3,0.05,28+rng()*2);
      fp.rotation.x=-Math.PI/2;
      g.add(fp);
    }
    // grass tufts
    for(var gt=0;gt<20;gt++){
      var tuft = cone(0.05,0.25,5,'#4a8a3a',{pos:[-9+rng()*6,0.12,27+rng()*3]});
      g.add(tuft);
    }
    // sparkle particles
    var spTex = makeSparkleTex();
    var spGroup = new THREE.Group();
    for(var sp=0;sp<40;sp++){
      var s = new THREE.Sprite(new THREE.SpriteMaterial({map:spTex,transparent:true,opacity:0.9}));
      s.position.set(-9+rng()*8,0.5+rng()*2.5,24+rng()*6);
      s.scale.set(0.3,0.3,1);
      spGroup.add(s);
    }
    g.add(spGroup);
    state.enhancements.push({type:'cover',hero:hero,comp:comp,spGroup:spGroup,t:0});
  }

  // ---- Boss build ----
  function buildBoss(){
    var g=state.group; var rng=state.rng;
    // ember particles
    var spTex = makeSparkleTex();
    var ep = new THREE.Group();
    for(var i=0;i<60;i++){
      var s=new THREE.Sprite(new THREE.SpriteMaterial({map:spTex,transparent:true,opacity:0.8,color:0xff6633}));
      s.position.set((rng()-0.5)*12, rng()*8, (rng()-0.5)*12);
      s.scale.set(0.4,0.4,1);
      ep.add(s);
    }
    g.add(ep);
    // lava glow point light
    var pl = new THREE.PointLight(0xff4400,2.5,40);
    pl.position.set(0,3,-10);
    g.add(pl);
    // hero silhouette foreground cape
    var hs = new THREE.Group();
    hs.position.set(-4,0,8);
    hs.add(box(0.6,1.8,0.3,'#1a1a2a',{pos:[0,0.9,0]}));
    for(var c=0;c<4;c++) hs.add(box(0.7,0.4,0.08,'#4a0a0a',{pos:[0,1.5-c*0.35,-0.2]}));
    g.add(hs);
    state.enhancements.push({type:'boss',ep:ep,pl:pl,t:0});
  }

  // ---- Map/Inventory build ----
  function buildMapInv(){
    var g=state.group; var rng=state.rng;
    var spTex = makeSparkleTex();
    var sp = new THREE.Group();
    for(var i=0;i<25;i++){
      var s=new THREE.Sprite(new THREE.SpriteMaterial({map:spTex,transparent:true,opacity:0.7,color:0xffd700}));
      s.position.set((rng()-0.5)*6, (rng())*2+0.5, (rng()-0.5)*6);
      s.scale.set(0.25,0.25,1);
      sp.add(s);
    }
    g.add(sp);
    state.enhancements.push({type:'mapinv',sp:sp,t:0});
  }

  // ---- Town build ----
  function buildTown(){
    var g=state.group; var rng=state.rng;
    // foreground rooftops gabled prism varied colors bottom edge
    var colors=['#a0522d','#8b4513','#6b3a2a','#7a4a3a','#5a3020'];
    for(var i=0;i<10;i++){
      var prism = new THREE.Mesh(gablePrism(2.5+rng()*1.5,1.2+rng()*0.8,2+rng()), mat('roof'+i,{color:colors[i%colors.length],roughness:0.8}));
      prism.position.set(-12+i*2.6,0.5,-5);
      prism.rotation.y = (rng()-0.5)*0.3;
      g.add(prism);
    }
    // more NPC foreground large detailed
    for(var n=0;n<6;n++){
      var npc = new THREE.Group();
      npc.position.set(-8+n*2.8,0,-3+rng()*2);
      npc.add(box(0.5,1.0,0.35,'#3a5a8a',{pos:[0,0.5,0]}));
      npc.add(sph(0.22,10,'#e8c4a0',{pos:[0,1.2,0]}));
      npc.add(box(0.55,0.1,0.4,'#2a1a0a',{pos:[0,0.05,0]}));
      g.add(npc);
    }
    // market banners bunting strings
    var btex = makeBannerTex('MARKET');
    for(var b=0;b<4;b++){
      var banner = new THREE.Mesh(new THREE.PlaneGeometry(3,0.8), new THREE.MeshBasicMaterial({map:btex,transparent:true,side:THREE.DoubleSide}));
      banner.position.set(-6+b*4,2.5,-8);
      g.add(banner);
    }
    // bunting strings
    var bunting = new THREE.Group();
    for(var bs=0;bs<12;bs++){
      var flag = cone(0.15,0.3,4, bs%2?'#ff4444':'#44aaff',{pos:[-10+bs*1.8,3.2+Math.sin(bs)*0.2,-10]});
      bunting.add(flag);
    }
    g.add(bunting);
    // lantern glow spheres
    for(var l=0;l<8;l++){
      var lan = sph(0.15,8,'#ffcc66',{pos:[-10+l*2.5,2.2,-6],emissive:'#ffaa33',ei:1});
      g.add(lan);
      var lpl = new THREE.PointLight(0xffaa33,0.8,6);
      lpl.position.copy(lan.position);
      g.add(lpl);
    }
    // water sparkle strips on river/lake
    var wsp = makeSparkleTex();
    for(var w=0;w<10;w++){
      var ws = new THREE.Sprite(new THREE.SpriteMaterial({map:wsp,transparent:true,opacity:0.6,color:0x88ddff}));
      ws.position.set(-5+w*1.2,0.1,-2+rng()*0.5);
      ws.scale.set(0.6,0.15,1);
      g.add(ws);
    }
    // sailboat foreground lake
    var boat = new THREE.Group();
    boat.position.set(6,0.2,-4);
    boat.add(box(1.6,0.3,0.8,'#6b4a2a',{pos:[0,0,0]}));
    // sail white XY plane facing +z
    var sail = new THREE.Mesh(new THREE.PlaneGeometry(1.2,1.4), new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide}));
    sail.position.set(0,1.0,0);
    sail.rotation.x = -Math.PI/2; // lying? spec says white XY-plane sail facing +z -> keep upright facing +z
    sail.rotation.x = 0;
    boat.add(sail);
    // teal emblem disc
    var disc = new THREE.Mesh(new THREE.CircleGeometry(0.25,12), new THREE.MeshBasicMaterial({color:0x1a9a8a,side:THREE.DoubleSide}));
    disc.position.set(0,1.0,0.05);
    boat.add(disc);
    // mast
    boat.add(cyl(0.05,0.05,1.6,6,'#6b4a2a',{pos:[0,0.8,0]}));
    // teal trim hull
    boat.add(box(1.65,0.08,0.85,'#1a9a8a',{pos:[0,-0.05,0]}));
    g.add(boat);
    boat.userData.isBoat=true;
    // mountain ridge backdrop
    for(var m=0;m<14;m++){
      var mh = 8+rng()*12;
      var mc = cone(4+rng()*3, mh, 6, rng()>0.5?'#4a3a6a':'#3a4a7a',{pos:[-40+m*6, mh/2-1, -170+rng()*20]});
      g.add(mc);
      // snow cap
      var cap = cone(1.5+rng()*1, mh*0.25, 6, '#e8eef5',{pos:[-40+m*6, mh-1, -170+rng()*20]});
      g.add(cap);
    }
    // castle banner flags animated
    for(var cf=0;cf<3;cf++){
      var cflag = new THREE.Mesh(new THREE.PlaneGeometry(1.2,0.8), new THREE.MeshBasicMaterial({map:makeBannerTex('CASTLE'),side:THREE.DoubleSide}));
      cflag.position.set(-4+cf*4,6,-30);
      cflag.userData.flagIdx=cf;
      g.add(cflag);
    }
    state.enhancements.push({type:'town',boat:boat,bunting:bunting,t:0});
  }

  // ---- animate ----
  function animate(dt){
    if(!state.group) return;
    state.t += (dt||0.016);
    var t=state.t;
    state.enhancements.forEach(function(e){
      if(e.type==='cover'){
        // cape segments wave
        e.hero.children.forEach(function(ch){
          if(ch.userData && ch.userData.capeIdx!=null){
            var i=ch.userData.capeIdx;
            ch.rotation.x = Math.sin(t*2+i*0.5)*0.15;
          }
        });
        // companion bob
        if(e.comp){ e.comp.position.y = 1.2 + Math.sin(t*2)*0.25; }
        // sparkles drift
        if(e.spGroup){ e.spGroup.children.forEach(function(s,i){ s.position.y = 0.5+ (i%5)*0.5 + Math.sin(t+i)*0.3; }); }
      }
      if(e.type==='boss'){
        if(e.ep){ e.ep.children.forEach(function(s,i){ s.position.y += 0.02; if(s.position.y>9) s.position.y=0; }); }
      }
      if(e.type==='town'){
        if(e.boat){ e.boat.rotation.z = Math.sin(t*0.8)*0.05; }
        // bunting flags
        if(e.bunting){ e.bunting.children.forEach(function(f,i){ f.rotation.y = Math.sin(t*3+i)*0.3; }); }
      }
      if(e.type==='mapinv'){
        if(e.sp){ e.sp.children.forEach(function(s,i){ s.position.y = 0.5 + Math.sin(t+i)*0.3; }); }
      }
    });
  }

  // init wrapper store
  function initWrap(){
    ensureWrap();
    if(orig.init) { /* already wrapped */ }
  }

  // expose
  HD.artV16 = {
    init: function(){ ensureWrap(); if(HD.artV15 && HD.artV15.init) return HD.artV15.init.apply(HD.artV15,arguments); },
    setupShot: function(mode){ ensureWrap(); if(HD.artV15 && HD.artV15.setupShot) return HD.artV15.setupShot.apply(HD.artV15,arguments); },
    update: function(dt){ ensureWrap(); if(HD.artV15 && HD.artV15.update) return HD.artV15.update.apply(HD.artV15,arguments); },
    state: state
  };

  // auto-wrap when artV15 present
  function tryWrap(){ if(HD.artV15 && !orig.init){ ensureWrap(); } }
  tryWrap();
  // retry a few times
  var retries=0;
  var iv=setInterval(function(){ retries++; tryWrap(); if(orig.init || retries>50) clearInterval(iv); },50);

  // ---- Cover hero builder (v16 appended) ----
  var _coverHeroGroups = [];
   function _coverParent(){
     var a15 = (typeof HD !== 'undefined' && HD.artV15) ? HD.artV15 : null;
     if(a15 && a15.state && a15.state.group) return a15.state.group;
     if(state.scene) return state.scene;
     return null;
   }
   function removePriorHeroGroups(){
     var parent = _coverParent();
     if(!parent) return;
     for(var i=0;i<_coverHeroGroups.length;i++){
       var g=_coverHeroGroups[i];
       try{ parent.remove(g); }catch(e){}
     }
     _coverHeroGroups = [];
     // also scan parent children tagged
     if(parent.children){
       for(var c=parent.children.length-1;c>=0;c--){
         var ch=parent.children[c];
         if(ch && ch.userData && (ch.userData.coverHero || ch.userData.coverCompanion)){ try{ parent.remove(ch); }catch(e){} }
       }
     }
   }

  function buildCoverHero(){
    if(!state.scene){ return null; }
    removePriorHeroGroups();
    var g = new THREE.Group();
    g.userData.coverHero = true;
    g.position.set(29,0,23);
    g.scale.set(1.15,1.15,1.15);
    g.rotation.y = Math.atan2(22-29, 34-23);

    // contact shadow
    var shadow = new THREE.Mesh(new THREE.CircleGeometry(1.4,24), new THREE.MeshBasicMaterial({color:0x000000,transparent:true,opacity:0.35}));
    shadow.rotation.x = -Math.PI/2;
    shadow.position.set(0,0.01,0);
    g.add(shadow);

    // boots
    g.add(box(0.4,0.28,0.45,'#1a1208',{pos:[-0.22,0.14,0]}));
    g.add(box(0.4,0.28,0.45,'#1a1208',{pos:[0.22,0.14,0]}));
    // legs thick
    g.add(box(0.34,0.95,0.34,'#1f4a6a',{pos:[-0.22,0.72,0]}));
    g.add(box(0.34,0.95,0.34,'#1f4a6a',{pos:[0.22,0.72,0]}));
    // skirt/tunic teal white gold
    g.add(box(0.85,0.55,0.55,'#0e6b6b',{pos:[0,1.45,0]}));
    g.add(box(0.88,0.18,0.58,'#ffffff',{pos:[0,1.72,0]}));
    g.add(box(0.9,0.12,0.6,'#d4af37',{pos:[0,1.18,0]}));
    // narrower torso
    g.add(box(0.58,1.05,0.42,'#0e6b6b',{pos:[0,2.25,0]}));
    g.add(box(0.78,0.14,0.48,'#d4af37',{pos:[0,2.78,0]}));
    // cape crimson behind
    for(var ci=0; ci<6; ci++){
      var seg = box(0.9,0.42,0.1,'#9b1c31',{pos:[0,2.0-ci*0.38,-0.32-ci*0.06]});
      seg.userData.capeIdx=ci;
      g.add(seg);
    }
    // arms angled down-out
    g.add(box(0.24,0.9,0.24,'#0e6b6b',{pos:[-0.55,2.15,0.1],rot:[0,0,-0.42]}));
    g.add(box(0.24,0.9,0.24,'#0e6b6b',{pos:[0.55,2.15,0.1],rot:[0,0,0.42]}));
    // cyan glowing sword raised right
    var sw = box(0.1,1.7,0.1,'#7fdfff',{pos:[0.78,3.0,0.35],rot:[0.2,0,0.6]});
    sw.material = mat('swcyan2',{color:'#7fdfff',emissive:'#7fdfff',emissiveIntensity:1.4,roughness:0.25});
    g.add(sw);
    // shield left
    var sh = box(0.62,0.85,0.14,'#1a7a6a',{pos:[-0.78,2.25,0.35]});
    g.add(sh);
    g.add(box(0.55,0.1,0.06,'#d4af37',{pos:[-0.78,2.68,0.42]}));
    g.add(box(0.55,0.1,0.06,'#d4af37',{pos:[-0.78,1.82,0.42]}));
    // head r0.55 skin
    g.add(sph(0.55,16,'#e8c4a0',{pos:[0,3.05,0.05]}));
    // face front local +z
    // eyes big white
    g.add(sph(0.14,10,'#ffffff',{pos:[-0.16,3.1,0.5]}));
    g.add(sph(0.14,10,'#ffffff',{pos:[0.16,3.1,0.5]}));
    // teal iris
    g.add(sph(0.085,10,'#1a9a8a',{pos:[-0.16,3.1,0.58]}));
    g.add(sph(0.085,10,'#1a9a8a',{pos:[0.16,3.1,0.58]}));
    // black pupil
    g.add(sph(0.045,8,'#0a1a1a',{pos:[-0.16,3.1,0.62]}));
    g.add(sph(0.045,8,'#0a1a1a',{pos:[0.16,3.1,0.62]}));
    // highlight
    g.add(sph(0.022,6,'#ffffff',{pos:[-0.13,3.14,0.64]}));
    g.add(sph(0.022,6,'#ffffff',{pos:[0.19,3.14,0.64]}));
    // brows
    g.add(box(0.16,0.04,0.06,'#3a2a1a',{pos:[-0.16,3.24,0.48]}));
    g.add(box(0.16,0.04,0.06,'#3a2a1a',{pos:[0.16,3.24,0.48]}));
    // nose
    g.add(cone(0.04,0.12,6,'#e0b090',{pos:[0,3.0,0.55],rot:[Math.PI/2,0,0]}));
    // smile
    var smile = torus(0.18,0.02,10,'#a05030',{pos:[0,2.88,0.5],rot:[Math.PI,0,0]});
    g.add(smile);
    // blush
    g.add(sph(0.08,6,'#ff9aa2',{pos:[-0.32,2.95,0.42]}));
    g.add(sph(0.08,6,'#ff9aa2',{pos:[0.32,2.95,0.42]}));
    // hair silver-teal cap across top, visible above head
    g.add(sph(0.56,14,'#9ad6d6',{pos:[0,3.62,-0.05],scale:[1,0.62,0.85]}));
    for(var si=0; si<7; si++){
      var ang = (si/7)*Math.PI*2;
      g.add(cone(0.07,0.34,5,'#9ad6d6',{pos:[Math.cos(ang)*0.42,3.8,Math.sin(ang)*0.28],rot:[0,0,ang]}));
    }
    // side locks
    g.add(box(0.1,0.42,0.1,'#9ad6d6',{pos:[-0.45,2.85,0.25],rot:[0,0,0.35]}));
    g.add(box(0.1,0.42,0.1,'#9ad6d6',{pos:[0.45,2.85,0.25],rot:[0,0,-0.35]}));
    // gold circlet gem
    g.add(torus(0.56,0.03,12,'#d4af37',{pos:[0,3.5,0],rot:[Math.PI/2,0,0]}));
    g.add(sph(0.06,8,'#7fdfff',{pos:[0,3.5,0.56]}));

    // companion small white sphere r0.35 big eyes ears halo at hero side (32,3.4,20)
    var comp = new THREE.Group();
    // place in scene coordinates separately
    comp.userData.coverCompanion = true;
    comp.add(sph(0.35,12,'#ffffff',{pos:[0,0,0]}));
    // big eyes
    comp.add(sph(0.12,8,'#2a2a4a',{pos:[-0.11,0.05,0.3]}));
    comp.add(sph(0.12,8,'#2a2a4a',{pos:[0.11,0.05,0.3]}));
    comp.add(sph(0.05,6,'#ffffff',{pos:[-0.08,0.08,0.36]}));
    comp.add(sph(0.05,6,'#ffffff',{pos:[0.14,0.08,0.36]}));
    // ears
    comp.add(cone(0.1,0.28,6,'#f0f0ff',{pos:[-0.28,0.32,0],rot:[0,0,-0.6]}));
    comp.add(cone(0.1,0.28,6,'#f0f0ff',{pos:[0.28,0.32,0],rot:[0,0,0.6]}));
    // halo
    comp.add(torus(0.45,0.025,12,'#ffd700',{pos:[0,0.6,0],rot:[Math.PI/2,0,0]}));
     comp.position.set(32,3.4,20);
     var _cp = _coverParent();
     if(_cp) _cp.add(comp);
     _coverHeroGroups.push(comp);
 
     var _gp = _coverParent();
     if(_gp) _gp.add(g);
     _coverHeroGroups.push(g);
    state.enhancements.push({type:'coverhero',hero:g,comp:comp,t:0});
    return g;
  }

  // ---- hook wrap again (chain previous wrapper) ----
  function chainCoverHero(){
    var a15 = HD.artV15;
    if(!a15 || !a15.setupShot) return false;
    if(a15._coverHeroWrapped) return true;
    var prev = a15.setupShot;
    a15.setupShot = function(mode){
      removePriorHeroGroups();
      var cam = prev.apply(this, arguments);
      state.mode = mode || state.mode;
      state.scene = (a15.state && a15.state.scene) || state.scene;
      state.camera = (a15.state && a15.state.camera) || state.camera;
      if(!state.scene && HD.scene) state.scene = HD.scene;
      if(mode === 'cover'){
        buildCoverHero();
      }
      return cam;
    };
    a15._coverHeroWrapped = true;
    // keep HD.artV16 in sync
    HD.artV16.setupShot = a15.setupShot;
    return true;
  }

  // attempt
  var retries2 = 0;
  var iv2 = setInterval(function(){ retries2++; if(chainCoverHero() || retries2>50) clearInterval(iv2); },50);
  try{ chainCoverHero(); }catch(e){}

  // animate cover hero cape
  var _origAnimate = animate;
  animate = function(dt){
    _origAnimate(dt);
    state.enhancements.forEach(function(e){
      if(e.type==='coverhero'){
        if(e.hero){
          e.hero.children.forEach(function(ch){
            if(ch.userData && ch.userData.capeIdx!=null){
              var i=ch.userData.capeIdx;
              ch.rotation.x = Math.sin(state.t*2+i*0.5)*0.15;
            }
          });
        }
        if(e.comp){ e.comp.position.y = 3.4 + Math.sin(state.t*2)*0.15; }
      }
    });
  };
  if(HD.artV16) HD.artV16.update = function(dt){ ensureWrap(); if(HD.artV15 && HD.artV15.update) return HD.artV15.update.apply(HD.artV15,arguments); };

})();
