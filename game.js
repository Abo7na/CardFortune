(() => {
  const SUITS = ['♠','♥','♦','♣'];
  const RED = new Set(['♥','♦']);
  const $ = (id) => document.getElementById(id);
  let state, history = [], selected = null, moves = 0, seconds = 300, timerId = null, balanceCents = 200, activeView = 'lobby';

  const cardName = c => (c.rank === 1 ? 'A' : c.rank === 11 ? 'J' : c.rank === 12 ? 'Q' : c.rank === 13 ? 'K' : c.rank) + c.suit;
  const color = c => RED.has(c.suit) ? 'red' : 'black';
  const canStack = (a,b) => color(a) !== color(b) && a.rank === b.rank + 1;
  const clone = obj => JSON.parse(JSON.stringify(obj));
  function shuffledDeck() {
    const deck = [];
    for (const suit of SUITS) for (let rank=1; rank<=13; rank++) deck.push({suit,rank,id:suit+rank});
    for (let i=deck.length-1;i>0;i--) { const j=Math.floor(Math.random()*(i+1)); [deck[i],deck[j]]=[deck[j],deck[i]]; }
    return deck;
  }
  function newGame() {
    stopTimer(); const deck=shuffledDeck();
    state={free:[null,null,null,null],foundations:[[],[],[],[]],columns:Array.from({length:8},()=>[])};
    deck.forEach((card,i)=>state.columns[i%8].push(card));
    history=[];selected=null;moves=0;seconds=300;render();startTimer();showMessage('ابدأ بترتيب الأوراق تنازلياً مع التناوب بين الأحمر والأسود.');
  }
  function snapshot(){history.push({state:clone(state),moves});if(history.length>80)history.shift();}
  function startTimer(){stopTimer();timerId=setInterval(()=>{if(seconds>0){seconds--;updateStats()}else{stopTimer();showMessage('انتهى الوقت! يمكنك مراجعة توزيعك أو بدء تحدٍ جديد.')}},1000)}
  function stopTimer(){if(timerId)clearInterval(timerId);timerId=null}
  function updateStats(){
    $('timer').textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
    $('moveCount').textContent=moves;
    $('foundationCount').textContent=state.foundations.reduce((n,p)=>n+p.length,0)+' / 52';
  }
  function showMessage(msg){$('gameMessage').textContent=msg}
  function cardEl(card,extra=''){
    const el=document.createElement('button');el.className='playing-card '+color(card)+' '+extra;el.type='button';el.innerHTML='<span>'+cardName(card)+'</span><span class="suit">'+card.suit+'</span>';return el;
  }
  function render(){
    const free=$('freecells'),found=$('foundations'),tableau=$('tableau');free.innerHTML='<div class="pile-label">الخلايا الحرة</div>';found.innerHTML='<div class="pile-label">الأساسات</div>';tableau.innerHTML='';
    state.free.forEach((c,i)=>{const slot=document.createElement('div');slot.className='pile';slot.dataset.target='free';slot.dataset.index=i;if(c){const el=cardEl(c);el.addEventListener('click',e=>{e.stopPropagation();selectCard('free',i,0)});slot.append(el)}else slot.innerHTML='<span class="slot-hint">＋</span>';slot.addEventListener('click',()=>targetClick('free',i));free.append(slot)});
    state.foundations.forEach((pile,i)=>{const slot=document.createElement('div');slot.className='pile';slot.dataset.target='foundation';slot.dataset.index=i;const c=pile[pile.length-1];if(c)slot.append(cardEl(c));else slot.innerHTML='<span class="slot-hint">A</span>';slot.addEventListener('click',()=>targetClick('foundation',i));found.append(slot)});
    state.columns.forEach((col,i)=>{const column=document.createElement('div');column.className='column';column.dataset.target='column';column.dataset.index=i;col.forEach((c,j)=>{const el=cardEl(c,(selected&&selected.from==='column'&&selected.index===i&&selected.cardIndex===j)?'selected':'');el.style.top=(j*23)+'px';el.style.zIndex=String(j+1);el.addEventListener('click',e=>{e.stopPropagation();selectCard('column',i,j)});column.append(el)});column.addEventListener('click',()=>targetClick('column',i));tableau.append(column)});
    updateStats();
  }
  function getCard(from,index,cardIndex){return from==='free'?state.free[index]:from==='column'?state.columns[index][cardIndex]:null}
  function validRun(cards,start){for(let k=start;k<cards.length-1;k++){if(!canStack(cards[k],cards[k+1]))return false}return true}
  function selectCard(from,index,cardIndex){
    if(seconds<=0)return;
    const c=getCard(from,index,cardIndex);if(!c)return;
    if(from==='column'&&!validRun(state.columns[index],cardIndex)){showMessage('هذا التسلسل غير مرتب؛ اختر ورقة يبدأ بعدها تسلسل صحيح.');return}
    if(selected && selected.from===from && selected.index===index && selected.cardIndex===cardIndex){selected=null;render();return}
    if(from==='column' && cardIndex<state.columns[index].length-1){showMessage('يمكنك نقل تسلسل مرتب، لكن يجب تحديد ورقة يبدأ منها تسلسل صحيح.');}
    selected={from,index,cardIndex,card:c};render();
  }
  function removeSelected(){
    if(selected.from==='free'){const c=state.free[selected.index];state.free[selected.index]=null;return [c]}
    return state.columns[selected.index].splice(selected.cardIndex);
  }
  function targetClick(target,index){
    if(!selected)return;
    if(target==='free'){
      if(selected.from==='column' && selected.cardIndex!==state.columns[selected.index].length-1){showMessage('انقل ورقة واحدة فقط إلى الخلية الحرة.');return}
      if(state.free[index])return;
      snapshot();const cards=removeSelected();if(cards.length!==1){history.pop();return}state.free[index]=cards[0];finishMove();return;
    }
    if(target==='foundation'){
      if(selected.from==='column'&&selected.cardIndex!==state.columns[selected.index].length-1){showMessage('انقل الورقة العليا فقط إلى الأساس.');return}
      const card=selected.card, pile=state.foundations[index];
      if((pile.length===0&&card.rank!==1)||(pile.length&& (pile[pile.length-1].suit!==card.suit||pile[pile.length-1].rank!==card.rank-1))){showMessage('هذه الورقة لا تناسب هذا الأساس.');return}
      snapshot();const cards=removeSelected();if(cards.length!==1){history.pop();return}pile.push(cards[0]);finishMove();checkWin();return;
    }
    if(target==='column'){
      const dest=state.columns[index],moving=selected.from==='column'?state.columns[selected.index].slice(selected.cardIndex):[selected.card];
      if(selected.from==='column'&&selected.index===index)return;
      if(dest.length&&!canStack(dest[dest.length-1],moving[0])){showMessage('يجب وضع ورقة بلون مخالف ورقم أقل بواحد.');return}
      const freeCells=state.free.filter(Boolean).length,emptyCols=state.columns.filter((c,i)=>!c.length&&i!==selected.index).length;
      const capacity=(freeCells+1)*Math.pow(2,emptyCols);
      if(moving.length>capacity){showMessage('عدد الخلايا والأعمدة الفارغة لا يكفي لنقل هذا التسلسل دفعة واحدة.');return}
      snapshot();const cards=removeSelected();dest.push(...cards);finishMove();
    }
  }
  function finishMove(){moves++;selected=null;render();showMessage('حركة صحيحة. أحسنت!')}
  function checkWin(){if(state.foundations.every(p=>p.length===13)){stopTimer();showMessage('رائع! أكملت FreeCell بنجاح. هذه نتيجة تدريبية.');toast('اكتملت اللعبة بنجاح!')}}
  function undo(){if(!history.length){toast('لا توجد حركة للتراجع عنها.');return}const s=history.pop();state=s.state;moves=s.moves;selected=null;render();showMessage('تم التراجع عن آخر حركة.')}
  function autoMove(){
    let moved=false;
    for(let i=0;i<8&&!moved;i++){const c=state.columns[i].at(-1);if(c){const f=state.foundations.findIndex(p=>p.length===0?c.rank===1:p[0].suit===c.suit&&p.at(-1).rank===c.rank-1);if(f!==-1){snapshot();state.foundations[f].push(state.columns[i].pop());moved=true}}}
    for(let i=0;i<4&&!moved;i++){const c=state.free[i];if(c){const f=state.foundations.findIndex(p=>p.length===0?c.rank===1:p[0].suit===c.suit&&p.at(-1).rank===c.rank-1);if(f!==-1){snapshot();state.free[i]=null;state.foundations[f].push(c);moved=true}}}
    if(moved){moves++;render();checkWin();showMessage('نُقلت ورقة إلى الأساس تلقائياً.')}else toast('لا توجد ورقة مناسبة للنقل التلقائي الآن.')
  }
  function hint(){
    for(let i=0;i<8;i++){const c=state.columns[i].at(-1);if(c){if(c.rank===1||state.foundations.some(p=>p.length&&p[0].suit===c.suit&&p.at(-1).rank===c.rank-1)){showMessage('تلميح: جرّب نقل '+cardName(c)+' إلى الأساس.');return}for(let j=0;j<8;j++){if(i!==j&&state.columns[j].length&&canStack(state.columns[j].at(-1),c)){showMessage('تلميح: يمكن تجربة نقل '+cardName(c)+' إلى عمود آخر.');return}}}}
    showMessage('حاول إفراغ خلية حرة أو عمود لفتح خيارات جديدة.')
  }
  function toast(msg){const el=$('toast');el.textContent=msg;el.classList.add('show');clearTimeout(toast.timeout);toast.timeout=setTimeout(()=>el.classList.remove('show'),2300)}
  function showView(name){activeView=name;document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id===name));document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.view===name));if(name==='game')startTimer();else stopTimer();window.scrollTo({top:0,behavior:'smooth'})}
  function formatMoney(cents){return '$'+(cents/100).toFixed(2)}
  function updateWallet(){ $('walletBalance').textContent=formatMoney(balanceCents);$('walletPageBalance').textContent=formatMoney(balanceCents)}
  document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',()=>showView(b.dataset.view)));
  document.querySelectorAll('.mode-card').forEach(b=>b.addEventListener('click',()=>{toast(b.dataset.mode==='solo'?'تم اختيار التحديات الفردية التجريبية':'تم اختيار البطولات التجريبية');}));
  document.querySelectorAll('[data-join]').forEach(b=>b.addEventListener('click',()=>{const fee=20;if(balanceCents<fee){toast('رصيدك التجريبي لا يكفي لهذه الجولة.');return}balanceCents-=fee;updateWallet();newGame();showView('game')}));
  $('backLobby').addEventListener('click',()=>showView('lobby'));$('restartBtn').addEventListener('click',()=>{if(confirm('هل تريد بدء توزيع جديد؟'))newGame()});
  $('undoBtn').addEventListener('click',undo);$('autoBtn').addEventListener('click',autoMove);$('hintBtn').addEventListener('click',hint);
  $('depositBtn').addEventListener('click',()=>toast('الإيداع غير متاح في النسخة التجريبية.'));$('withdrawBtn').addEventListener('click',()=>toast('السحب وشام كاش غير مفعّلين في النسخة التجريبية.'));
  updateWallet();newGame();stopTimer();showView('lobby');
})();