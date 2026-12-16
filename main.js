
    // Die HTML-Datei enthält nur die UI und die Ablaufsteuerung.
    const $ = id => document.getElementById(id);
    const screens = ['start','instructions','success','fatal','codeDialog','quizDialog'];
    function show(screen) {
      for (const id of screens) $(id).hidden = id !== screen;
      $('reset').hidden = screen !== null;
    }
    try {
      const [{normalizeName,validateName,codeForLevel,levelFromCode,LEVEL_COUNT,LEVEL_WORDS},
             {LabEngine},{levels:levelModules,mountains}]=await Promise.all([
        import('./crypto.js'),import('./engine.js'),import('./levels.js')
      ]);
      if(levelModules.length!==LEVEL_COUNT+1 ||
        new Set(Object.values(LEVEL_WORDS)).size!==LEVEL_COUNT ||
        levelModules.slice(1).some((_,i)=>!(/^[A-Z]+$/.test(LEVEL_WORDS[i+1]||''))))
        throw Error('Prüfe die Level und Zugangswörter in levels.js und crypto.js.');
      const LEVEL_BUILDERS = Object.freeze(levelModules.map((module, number) => {
        if (typeof module.buildLevel !== 'function') {
          throw new Error(`level${number}.js: export function buildLevel(engine) fehlt.`);
        }
        return module.buildLevel;
      }));
      const nextLevel=n=>n===0?'0b':n==='0b'?1:n+1;
      function loadLevel(levelNumber, engine) {
        if (levelNumber!=="0b" && (!Number.isInteger(levelNumber) || !LEVEL_BUILDERS[levelNumber])) {
          throw new Error(`Unbekanntes Level: ${levelNumber}`);
        }
        engine.clearLevel();
        engine.setLevelNumber(levelNumber,LEVEL_COUNT);
        (levelNumber==="0b"?mountains.buildLevel:LEVEL_BUILDERS[levelNumber])(engine);
      }
      let player = '', level = 0, activeCode = null, activeQuiz = null, fadeRevision = 0, pendingBlack=false;
      const blackout=$('blackout');
      function clearFade(){fadeRevision++;blackout.classList.remove('black');}
      const engine = new LabEngine($('viewport'), {
        onWin: showSuccess,
        onExit: () => { $('reset').hidden=true; blackout.classList.add('black'); },
        onTask: (step,text) => { $('taskBanner').hidden=step===null; $('taskText').textContent=text; },
        onQuiz: openQuiz,
        onResearch: openResearch,
        onCode: request => { activeCode=request; $('codeTitle').textContent=request.title; $('doorCode').value=''; $('doorError').textContent=''; $('doorLabel').textContent=request.numeric?`${request.length}-stelliger Zahlencode`:'Buchstabencode'; $('doorCode').maxLength=request.numeric?request.length:24; $('doorCode').inputMode=request.numeric?'numeric':'text'; $('doorCode').classList.toggle('numeric',!!request.numeric); $('doorCode').classList.toggle('longPin',!!request.numeric&&request.length>6); $('numberPad').hidden=!request.numeric; show('codeDialog'); $('doorCode').focus(); }
      });
      // Der Browser startet bei jedem Öffnen auf der Wiki-Startseite.
      const wikiBase='https://map.geo.admin.ch/';
      const wikiPages=Object.freeze([
        ['Schweizer Karte','']



      ]);
      let wikiIndex=0,researchSession=null;
      const researchBrowser=$('researchBrowser'),researchFrame=$('researchFrame');
      const wikiButtons=wikiPages.map(([label],index)=>{
        const b=document.createElement('button');b.type='button';b.textContent=label;
        b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>navigateWiki(index));
        $('researchBookmarks').append(b);return b;
      });
      function wikiUrl(){return wikiBase+wikiPages[wikiIndex][1];}
      function navigateWiki(index){
        if(!researchSession||!wikiPages[index])return;
        wikiIndex=index;wikiButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
        researchFrame.src=wikiUrl();
      }
      function openResearch(request){
        researchSession=request;
        try{researchBrowser.showModal();navigateWiki(0);$('researchClose').focus();}
        catch(error){researchSession=null;if(researchBrowser.open)researchBrowser.close();researchFrame.src='about:blank';throw error;}
        return ()=>{
          researchSession=null;
          if(researchBrowser.open)researchBrowser.close();
          researchFrame.src='about:blank'; // keine laufende externe Seite im Hintergrund
        };
      }
      $('researchClose').addEventListener('click',()=>researchSession?.close());
      researchBrowser.addEventListener('cancel',e=>{e.preventDefault();researchSession?.close();});
      researchBrowser.addEventListener('close',()=>{if(!researchBrowser.open)researchSession?.close();});
      document.addEventListener('keydown',e=>{if(e.key==='Escape'&&researchSession){e.preventDefault();researchSession.close();}});
      // Der neue Tab wird unmittelbar im Benutzer-Klick geöffnet, nicht asynchron.
      $('researchExternal').addEventListener('click',()=>{if(researchSession)window.open(wikiUrl(),'_blank','noopener,noreferrer');});
      // Generische Quiz-Oberfläche. Antwortreihenfolge bleibt in der Level-Datei.
      let quizAnswers=[];
      function phaseIcon(fraction,waxing) {
        const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('aria-hidden','true');
        const circle=document.createElementNS(ns,'circle');circle.setAttribute('cx','50');circle.setAttribute('cy','50');circle.setAttribute('r','44');circle.setAttribute('fill','#18232d');circle.setAttribute('stroke','#aab8be');svg.append(circle);
        if(fraction>0){const path=document.createElementNS(ns,'path');const rx=44*Math.abs(2*fraction-1);const sweep=waxing?1:0;const terminator=fraction>=.5?sweep:1-sweep;
          path.setAttribute('d',fraction>=.999?'M50 6 A44 44 0 1 1 49.99 6 Z':`M50 6 A44 44 0 0 ${sweep} 50 94 A${rx} 44 0 0 ${terminator} 50 6 Z`);path.setAttribute('fill','#f2eedc');svg.append(path);}
        return svg;
      }
      function openQuiz(request){
        activeQuiz=request;quizAnswers=request.items.map(item=>item.type==='order'?[]:null);
        $('quizTitle').textContent=request.title;$('quizDescription').textContent=request.description;
        $('quizItems').replaceChildren();$('quizFeedback').textContent='';$('quizReward').hidden=true;$('quizCheck').hidden=false;
        request.items.forEach((item,i)=>{
          const field=document.createElement('fieldset');field.className='quizQuestion';const legend=document.createElement('legend');legend.textContent=item.prompt;field.append(legend);
          if(item.type==='order'){
            const pool=document.createElement('div'),ordered=document.createElement('div'),p=document.createElement('p');pool.className='quizPhasePool';ordered.className='quizPhaseOrder';
            function draw(){pool.replaceChildren();ordered.replaceChildren();p.textContent=`Reihenfolge: ${quizAnswers[i].length} / ${item.options.length}`;
              const button=(option,chosen,index)=>{const b=document.createElement('button');b.type='button';if(option.phase)b.append(phaseIcon(option.phase[0],option.phase[1]));const t=document.createElement('span');t.textContent=(chosen?`${index+1}. `:'')+option.label;b.append(t);b.addEventListener('click',()=>{if(chosen)quizAnswers[i].splice(index,1);else quizAnswers[i].push(option.id);draw();});return b;};
              for(const option of item.options)if(!quizAnswers[i].includes(option.id))pool.append(button(option,false,0));
              quizAnswers[i].forEach((id,j)=>ordered.append(button(item.options.find(o=>o.id===id),true,j)));
            }
            const clear=document.createElement('button');clear.type='button';clear.className='secondary';clear.textContent='Reihenfolge zurücksetzen';clear.onclick=()=>{quizAnswers[i]=[];draw();};field.append(p,ordered,pool,clear);draw();
          }else {
            for(const option of item.options){const label=document.createElement('label'),radio=document.createElement('input');radio.type='radio';radio.name=`quiz-${i}`;radio.value=option.id;radio.onchange=()=>{quizAnswers[i]=option.id;$('quizFeedback').textContent='';};label.append(radio,document.createTextNode(option.label));field.append(label);}
          }
          $('quizItems').append(field);
        });
        if(request.completed)showQuizReward(request.completed);
        show('quizDialog');$('quizClose').focus();
      }
      function showQuizReward(result){$('quizFeedback').textContent=result.message||'Richtig!';$('quizReward').textContent=`Ziffer ${result.station}: ${result.digit}`;$('quizReward').hidden=false;$('quizCheck').hidden=true;$('quizItems').querySelectorAll('button,input').forEach(el=>el.disabled=true);}
      $('quizCheck').addEventListener('click',()=>{
        if(!activeQuiz)return;
        if(quizAnswers.some((a,i)=>a===null||(Array.isArray(a)&&a.length!==activeQuiz.items[i].options.length))){$('quizFeedback').textContent='Beantworte zuerst alle Aufgaben.';return;}
        const result=activeQuiz.submit(quizAnswers);if(result.ok)showQuizReward(result);else $('quizFeedback').textContent=result.message;
      });
      function closeQuiz(){if(!activeQuiz)return;const request=activeQuiz;activeQuiz=null;show(null);request.cancel();}
      $('quizClose').addEventListener('click',closeQuiz);
      document.addEventListener('keydown',e=>{if(e.key==='Escape'&&activeQuiz){e.preventDefault();closeQuiz();}});
      // Zurück zur Startseite und zum leeren Labor.
      function home() {
        clearFade(); pendingBlack=false; activeCode=null; activeQuiz=null; engine.stop(); engine.clearLevel(); engine.resetRoom();
        $('newName').value = player;
        $('loginName').value = player;
        $('newError').textContent = $('loginError').textContent = '';
        show('start');
      }
      function prepare(name, number, fromBlack=false) {
        pendingBlack=fromBlack; player = name; level = number;
        $('instructionLevel').textContent = level===0?'Level 0 · Tutorial':level==='0b'?'Level 0b':`Labor ${level} von ${LEVEL_COUNT}`;

        $('tutorialHelp').hidden=number!==0;
        $('instructionTitle').textContent=(number==="0b"?mountains:levelModules[number]).TITLE;
        $('instructionIntro').textContent=(number==="0b"?mountains:levelModules[number]).INSTRUCTIONS ?? 'Erkunde das Labor und überprüfe deine Beobachtungen durch eigene Versuche.';

        show('instructions'); $('go').focus();
      }
      function startLevel(fromBlack=false) {
        try {
          const revision=++fadeRevision;
          if(fromBlack!==true)blackout.classList.remove('black');
          engine.audio.unlock(); activeCode=null; activeQuiz=null;
          engine.stop(); engine.resetRoom();
          loadLevel(level, engine);
          show(null); engine.start(); engine.canvas.focus({preventScroll:true});
          if(fromBlack===true){
            // Erst nach einem gerenderten Frame des neuen Raums aufblenden.
            requestAnimationFrame(()=>requestAnimationFrame(()=>{
              if(revision===fadeRevision)blackout.classList.remove('black');
            }));
          }
        } catch (err) { clearFade(); show('fatal'); $('fatalText').textContent = err.message; console.error(err); }
      }
      function showSuccess(){
        const last=level===LEVEL_COUNT;
        $('successTag').textContent=level===0?'Tutorial abgeschlossen':`Level ${level} von ${LEVEL_COUNT} abgeschlossen`;
        $('successTitle').textContent=last?'Alle Räume geschafft!':'Du hast das Labor verlassen!';
        $('successGrade').hidden=!engine.roundFeedback;
        $('successGrade').textContent=engine.roundFeedback?.split('\n')[0]||'';
        $('successText').textContent=last?'Du hast den letzten Raum verlassen.':`Dein Zugangscode für Level ${nextLevel(level)}`;
        $('codeBlock').hidden=last;
        $('nextCode').textContent=last?'':codeForLevel(nextLevel(level),player);
        $('codeHint').textContent=last?'':`Notiere Level ${nextLevel(level)}, den Code und deinen Spielernamen ${player}.`;
        $('next').hidden=last;
        show('success');
        (last?document.querySelector('#success .home'):$('next')).focus();
      }
      for (const id of ['newName','loginName']) {
        $(id).addEventListener('input', e => {
          const input = e.target, pos = input.selectionStart;
          const before = normalizeName(input.value.slice(0,pos));
          input.value = normalizeName(input.value);
          input.setSelectionRange(before.length,before.length);
        });
      }
      $('loginCode').addEventListener('input', e => {
        const input = e.target, pos = input.selectionStart;
        input.value = input.value.replace(/[a-z]/g, c => c.toUpperCase());
        input.setSelectionRange(pos,pos);
      });
      document.addEventListener('pointerdown', () => engine.audio.unlock(), {passive:true});
      document.addEventListener('keydown', e => {
        if (e.target instanceof HTMLInputElement && !e.repeat && e.key.length === 1) {
          engine.audio.unlock(); engine.audio.play('key');
        }
      });
      $('newForm').addEventListener('submit', e => {
        e.preventDefault();
        try { $('newError').textContent = ''; player=validateName($('newName').value); prepare(player,0); }
        catch (err) { $('newError').textContent = err.message; }
      });
      $('loginForm').addEventListener('submit', e => {
        e.preventDefault();
        try {
          $('loginError').textContent = '';
          const name = validateName($('loginName').value);
          const target = levelFromCode($('loginCode').value, name);
          if (!target) throw new Error('Der Code passt nicht zu diesem Spielernamen.');
          prepare(name, target);
        } catch (err) { $('loginError').textContent = err.message; }
      });
      for(const key of ['1','2','3','4','5','6','7','8','9','C','0','⌫']){
        const b=document.createElement('button');b.type='button';b.textContent=key;
        b.addEventListener('click',()=>{if(!activeCode?.numeric)return;const input=$('doorCode');engine.audio.play('key');if(key==='C')input.value='';else if(key==='⌫')input.value=input.value.slice(0,-1);else if(input.value.length<activeCode.length)input.value+=key;input.focus();});$('numberPad').append(b);
      }
      $('doorCode').addEventListener('input',e=>{e.target.value=activeCode?.numeric?e.target.value.replace(/[^0-9]/g,'').slice(0,activeCode.length):e.target.value.replace(/[a-z]/g,c=>c.toUpperCase());});
      $('doorForm').addEventListener('submit',e=>{
        e.preventDefault(); if(!activeCode)return;
        if(activeCode.submit($('doorCode').value)){activeCode=null;show(null);engine.captureMouse();}
        else {$('doorError').textContent=activeCode.numeric?'Der Code stimmt noch nicht. Prüfe deine Beobachtungen und versuche es erneut.':'Versuche es nochmals.';$('doorCode').select();}
      });
      function closeCode(){if(!activeCode)return;const request=activeCode;activeCode=null;show(null);request.cancel();}
      $('doorCancel').addEventListener('click',closeCode);
      document.addEventListener('keydown',e=>{if(e.key==='Escape'&&activeCode){e.preventDefault();closeCode();}});
      $('go').addEventListener('click',()=>{const fromBlack=pendingBlack;pendingBlack=false;startLevel(fromBlack);});
      const restart=()=>{engine.stop();startLevel();};
      $('reset').addEventListener('click',restart);
      $('next').addEventListener('click', () => { if (level !== LEVEL_COUNT) { prepare(player,nextLevel(level),true); } });
      document.querySelectorAll('.home').forEach(b => b.addEventListener('click', home));
      show('start');
    } catch (err) {
      show('fatal'); $('fatalText').textContent = `Das Labor konnte nicht starten. ${err.message}`; console.error(err);}
