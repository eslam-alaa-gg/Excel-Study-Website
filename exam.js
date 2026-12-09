(() => {
  "use strict";
  const bank=window.EXCEL_QUESTION_BANK;
  if(!bank||!Array.isArray(bank.questions)||!bank.questions.length)return;
  const SIZE=20, HISTORY="excel-study-exam-history-v1";
  const norm=v=>String(v??"").toLocaleLowerCase("ar").replace(/[أإآ]/g,"ا").replace(/ى/g,"ي").replace(/[ًٌٍَُِّْـ]/g,"").replace(/[.,،؛;:!?؟()\[\]{}]/g,"").replace(/\s+/g," ").trim();
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  let qs=[],answers={},index=0,submitted=false,overlay=null;
  function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  function expected(q){return q.reviewedAnswer??q.originalAnswer??q.correctAnswer??q.answer??"";}
  function type(q){if(q.type==="mcq"||(Array.isArray(q.choices)&&q.choices.length))return "choice";if(["true_false","true-false","tf"].includes(q.type))return "boolean";return "written";}
  function ensure(){
    if(overlay)return;
    overlay=document.createElement("div");overlay.className="exam-overlay";overlay.id="excelExamOverlay";overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");overlay.setAttribute("aria-label","امتحان Microsoft Excel");
    overlay.innerHTML='<div class="exam-window"><div class="exam-head"><div><span class="exam-eyebrow">اختبار عشوائي</span><h2>امتحان Microsoft Excel</h2></div><button class="exam-close" type="button" aria-label="إغلاق الامتحان">×</button></div><div class="exam-body" id="examBody"></div></div>';
    document.body.appendChild(overlay);
    overlay.addEventListener("click",e=>{if(e.target===overlay)close();});
    overlay.querySelector(".exam-close").addEventListener("click",close);
    document.addEventListener("keydown",e=>{if(e.key==="Escape")close();});
  }
  function open(){ensure();overlay.classList.add("is-open");document.body.classList.add("exam-open");intro();overlay.querySelector(".exam-close").focus();}
  function close(){if(overlay){overlay.classList.remove("is-open");document.body.classList.remove("exam-open");}}
  function intro(){
    const n=Math.min(SIZE,bank.questions.length);
    document.getElementById("examBody").innerHTML='<section class="exam-intro"><div class="exam-intro-icon">✦</div><h3>جاهز تختبر مستواك؟</h3><p>امتحان جديد بأسئلة مختارة عشوائيًا من بنك الأسئلة الأصلي.</p><div class="exam-facts"><div><strong>'+n+'</strong><span>سؤال</span></div><div><strong>عشوائي</strong><span>ترتيب الأسئلة</span></div><div><strong>بعد التسليم</strong><span>تصحيح النتيجة</span></div></div><button class="exam-primary" id="examStart">ابدأ الامتحان <span>←</span></button></section>';
    document.getElementById("examStart").addEventListener("click",start);
  }
  function start(){qs=shuffle(bank.questions).slice(0,Math.min(SIZE,bank.questions.length));answers={};index=0;submitted=false;render();}
  function saveWritten(){const f=document.getElementById("examWrittenAnswer");if(f&&qs[index])answers[qs[index].id]=f.value;}
  function render(){
    const q=qs[index],t=type(q),total=qs.length,pct=((index+1)/total)*100;
    let options="";
    if(t==="choice"){
      options='<div class="exam-options">'+(q.choices||[]).map((c,i)=>{const id=c.id??i,txt=c.text??c.label??c.value??"",sel=String(answers[q.id]??"")===String(id);return '<button type="button" class="exam-option'+(sel?" selected":"")+'" data-choice-id="'+esc(id)+'"><span class="exam-option-key">'+String.fromCharCode(65+i)+'</span><span>'+esc(txt)+'</span><i>'+(sel?"✓":"")+'</i></button>';}).join("")+'</div>';
    }else if(t==="boolean"){
      options='<div class="exam-options exam-binary">'+["صح","خطأ"].map(v=>{const sel=answers[q.id]===v;return '<button type="button" class="exam-option'+(sel?" selected":"")+'" data-bool="'+v+'"><span>'+v+'</span><i>'+(sel?"✓":"")+'</i></button>';}).join("")+'</div>';
    }else{
      options='<label class="exam-answer-label" for="examWrittenAnswer">اكتب إجابتك</label><textarea id="examWrittenAnswer" class="exam-written" rows="3" placeholder="اكتب إجابتك هنا...">'+esc(answers[q.id]??"")+'</textarea>';
    }
    const label=t==="choice"?"اختيار من متعدد":t==="boolean"?"صح أم خطأ":"سؤال مباشر";
    let dots=qs.map((item,i)=>'<button type="button" aria-label="السؤال '+(i+1)+'" class="'+(i===index?"active ":"")+(answers[item.id]!==undefined&&String(answers[item.id]).trim()?"answered":"")+'" data-jump="'+i+'"></button>').join("");
    document.getElementById("examBody").innerHTML='<div class="exam-progress-line"><span style="width:'+pct+'%"></span></div><div class="exam-meta"><span>السؤال '+(index+1)+' من '+total+'</span><span>'+Object.keys(answers).filter(k=>String(answers[k]).trim()).length+' إجابة</span></div><article class="exam-question"><div class="exam-question-tag">'+label+'</div><h3>'+esc(q.question)+'</h3>'+options+'</article><div class="exam-controls"><button type="button" class="exam-secondary" id="examPrev" '+(index===0?"disabled":"")+'>السابق</button>'+(index<total-1?'<button type="button" class="exam-primary" id="examNext">السؤال التالي ←</button>':'<button type="button" class="exam-primary" id="examSubmit">تسليم الامتحان</button>')+'</div><div class="exam-dots">'+dots+'</div>';
    const body=document.getElementById("examBody");
    body.querySelectorAll("[data-choice-id]").forEach(b=>b.addEventListener("click",()=>{answers[q.id]=b.dataset.choiceId;render();}));
    body.querySelectorAll("[data-bool]").forEach(b=>b.addEventListener("click",()=>{answers[q.id]=b.dataset.bool;render();}));
    const field=body.querySelector("#examWrittenAnswer");if(field)field.addEventListener("input",()=>{answers[q.id]=field.value;});
    body.querySelector("#examPrev")?.addEventListener("click",()=>{saveWritten();index--;render();});
    body.querySelector("#examNext")?.addEventListener("click",()=>{saveWritten();index++;render();});
    body.querySelector("#examSubmit")?.addEventListener("click",()=>{saveWritten();results();});
    body.querySelectorAll("[data-jump]").forEach(b=>b.addEventListener("click",()=>{saveWritten();index=Number(b.dataset.jump);render();}));
  }
  function correct(q){
    const val=answers[q.id];if(val===undefined||String(val).trim()==="")return false;
    if(type(q)==="choice"){
      if(q.correctChoice!==undefined&&q.correctChoice!==null)return String(val)===String(q.correctChoice);
      const c=(q.choices||[]).find((x,i)=>String(x.id??i)===String(val));
      return !!c&&norm(c.text??c.label??c.value)===norm(expected(q));
    }
    return norm(val)===norm(expected(q));
  }
  function results(){
    submitted=true;const good=qs.filter(correct).length,total=qs.length,pct=Math.round(good/total*100);
    try{const h=JSON.parse(localStorage.getItem(HISTORY)||"[]");h.unshift({date:new Date().toISOString(),correct:good,total:total,percent:pct});localStorage.setItem(HISTORY,JSON.stringify(h.slice(0,30)));}catch(_){}
    document.getElementById("examBody").innerHTML='<section class="exam-results"><div class="exam-result-ring" style="--score:'+pct+'"><strong>'+pct+'%</strong></div><h3>'+(pct>=85?"ممتاز! أداء رائع":pct>=60?"نتيجة جيدة، كمل تدريب":"استمر في المراجعة وهتتحسن")+'</h3><p>دي نتيجتك في الامتحان:</p><div class="exam-result-stats"><div><strong>'+good+'</strong><span>إجابات صحيحة</span></div><div><strong>'+(total-good)+'</strong><span>إجابات خاطئة</span></div><div><strong>'+total+'</strong><span>إجمالي الأسئلة</span></div></div><button class="exam-primary" id="examReview">راجع الإجابات</button><button class="exam-secondary" id="examAgain">امتحان عشوائي جديد</button></section>';
    document.getElementById("examReview").addEventListener("click",review);document.getElementById("examAgain").addEventListener("click",start);
  }
  function review(){
    const rows=qs.map((q,i)=>{
      const ok=correct(q),v=answers[q.id];let given=v??"لم تتم الإجابة";
      if(type(q)==="choice"&&v!==undefined){const c=(q.choices||[]).find((x,j)=>String(x.id??j)===String(v));given=c?.text??c?.label??given;}
      return '<article class="exam-review-card '+(ok?"good":"bad")+'"><div class="exam-review-top"><b>السؤال '+(i+1)+'</b><span>'+(ok?"إجابة صحيحة":"إجابة خاطئة")+'</span></div><p>'+esc(q.question)+'</p><small>إجابتك: '+esc(given)+'</small><small>الإجابة الصحيحة: '+esc(expected(q)||"غير محددة في بنك الأسئلة")+'</small>'+(q.explanation||q.correction?'<small class="exam-explanation">'+esc(q.explanation||q.correction)+'</small>':"")+'</article>';
    }).join("");
    document.getElementById("examBody").innerHTML='<div class="exam-review-heading"><h3>مراجعة إجاباتك</h3><span>'+qs.length+' سؤال</span></div><div class="exam-review-list">'+rows+'</div><button class="exam-primary exam-full" id="examReviewDone">إغلاق المراجعة</button>';
    document.getElementById("examReviewDone").addEventListener("click",close);
  }
  document.addEventListener("click",e=>{
    const trigger=e.target.closest("button,a,[role='button'],[tabindex]");if(!trigger||trigger.closest("#excelExamOverlay"))return;
    const label=norm(trigger.innerText||trigger.textContent);if(!label||!label.includes("الامتحان"))return;
    e.preventDefault();e.stopPropagation();e.stopImmediatePropagation();open();
  },true);
})();