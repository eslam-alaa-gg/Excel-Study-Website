(() => {
  const bank = window.EXCEL_QUESTION_BANK;
  if (!bank || !Array.isArray(bank.questions)) return;
  const $ = id => document.getElementById(id);
  let timer = null;
  let handledQuestion = null;
  let allowManualNext = false;
  const statsKey = "excel-study-answer-stats-v1";
  let answerStats = {};
  try { answerStats = JSON.parse(localStorage.getItem(statsKey) || "{}") || {}; } catch (_) {}
  const saveStats = () => { try { localStorage.setItem(statsKey, JSON.stringify(answerStats)); } catch (_) {} };
  const statsRoot = document.createElement("section");
  statsRoot.id = "answerStatsDashboard";
  statsRoot.innerHTML = `
    <div class="stats-heading"><strong>إحصائيات إجاباتك</strong><span>تُحفظ على نفس الجهاز والمتصفح</span></div>
    <div class="stats-counters">
      <div class="stats-card stats-good"><span>إجابات صحيحة</span><b id="statsCorrect">0</b></div>
      <div class="stats-card stats-bad"><span>إجابات خاطئة</span><b id="statsWrong">0</b></div>
      <div class="stats-card"><span>إجمالي المحلول</span><b id="statsTotal">0</b></div>
    </div>
    <details class="stats-details"><summary>عرض الأسئلة التي أجبت عنها</summary>
      <div class="stats-lists"><div><b>صح</b><ol id="statsCorrectList"></ol></div><div><b>غلط</b><ol id="statsWrongList"></ol></div></div>
    </details>`;
  const renderStats = () => {
    const entries = Object.values(answerStats);
    const good = entries.filter(x => x.correct), bad = entries.filter(x => !x.correct);
    $("statsCorrect").textContent = good.length; $("statsWrong").textContent = bad.length; $("statsTotal").textContent = entries.length;
    const fill = (id, rows, empty) => { const list=$(id); list.replaceChildren(); if(!rows.length){const li=document.createElement("li");li.textContent=empty;list.appendChild(li);return;} rows.forEach(x=>{const li=document.createElement("li");li.textContent=x.question;list.appendChild(li);}); };
    fill("statsCorrectList",good,"لسه مفيش إجابات صحيحة مسجلة."); fill("statsWrongList",bad,"لسه مفيش إجابات خاطئة مسجلة.");
  };
  function mountStats() {
    if (statsRoot.isConnected) return;
    const anchor = $("questionText")?.closest("section,article,[class*='card'],[class*='panel']") || $("questionText")?.parentElement;
    if (anchor?.parentElement) anchor.parentElement.insertBefore(statsRoot,anchor); else document.body.prepend(statsRoot);
    renderStats();
  }
  function removeSearchUI() {
    document.querySelectorAll('input[type="search"],input[placeholder*="بحث" i],input[placeholder*="search" i],input[aria-label*="بحث" i],input[aria-label*="search" i],[id*="search" i],[class*="search" i]').forEach(el=>{
      if(el===statsRoot||el.closest("#answerStatsDashboard"))return;
      const wrapper=el.closest("form,[class*='search' i],[id*='search' i]")||el.parentElement;
      if(wrapper&&!wrapper.querySelector("#questionText,#answerChoices,#answerPanel"))wrapper.remove();else el.remove();
    });
  }

  const normalize = value => String(value || "").toLocaleLowerCase("ar")
    .replace(/[أإآ]/g, "ا").replace(/ى/g, "ي")
    .replace(/[ًٌٍَُِّْـ]/g, "").replace(/[.,،؛;:!?؟()\[\]{}]/g, "")
    .replace(/\s+/g, " ").trim();
  const currentQuestion = () => bank.questions.find(q => q.question === $("questionText")?.textContent);
  const expectedAnswer = q => q.reviewedAnswer ?? q.originalAnswer ?? "لا توجد إجابة مسجلة لهذا السؤال.";
  function showFeedback(q, selectedId, isCorrect) {
    if (!q || handledQuestion === q.id) return;
    handledQuestion = q.id;
    answerStats[q.id] = { correct: !!isCorrect, question: q.question || $("questionText")?.textContent || "سؤال بدون عنوان" };
    saveStats(); mountStats(); renderStats();
    if (timer) clearTimeout(timer);
    const panel = $("answerPanel");
    panel.classList.remove("hidden");
    $("answerText").textContent = expectedAnswer(q);
    const explanation = q.explanation || q.correction ||
      "لا يوجد تفسير تفصيلي محفوظ لهذا السؤال في بنك الأسئلة حتى الآن؛ لذلك نعرض الإجابة النموذجية دون اختلاق سبب غير موثّق.";
    $("correctionText").textContent = "لماذا؟ " + explanation;
    $("correctionText").classList.remove("hidden");
    let result = $("autoAnswerResult");
    if (!result) {
      result = document.createElement("div");
      result.id = "autoAnswerResult";
      result.className = "auto-answer-result";
      panel.insertBefore(result, $("answerText"));
    }
    result.textContent = isCorrect ? "✓ إجابتك صحيحة، أحسنت!" : "✕ إجابتك غير صحيحة. راجع الإجابة الصحيحة والتفسير.";
    result.className = "auto-answer-result " + (isCorrect ? "is-correct" : "is-wrong");
    if (q.choices?.length) {
      document.querySelectorAll("#answerChoices .choice").forEach(button => {
        const text = button.querySelector(".choice-text")?.textContent || "";
        const choice = q.choices.find(c => c.text === text);
        button.classList.toggle("correct", !!choice && choice.id === q.correctChoice);
        button.classList.toggle("incorrect", !!choice && choice.id === selectedId && !isCorrect);
        button.disabled = true;
      });
    }
    let next = $("autoNextQuestion");
    if (!next) {
      next = document.createElement("button");
      next.id = "autoNextQuestion";
      next.type = "button";
      next.className = "reveal-button auto-next-question";
      next.textContent = "السؤال التالي ←";
      next.addEventListener("click", () => {
        if (timer) clearTimeout(timer);
        timer = null;
        allowManualNext = true;
        $("nextButton").click();
        allowManualNext = false;
      });
      panel.appendChild(next);
    }
    next.classList.remove("hidden");
    // لا تنتقل تلقائياً بعد الإجابة؛ ينتقل المستخدم يدوياً بزر «السؤال التالي».
  }
  function ensureWrittenSubmit() {
    const q = currentQuestion();
    const area = $("writtenArea");
    if (!q || !area || area.classList.contains("hidden") || q.type === "mcq" || q.type === "true_false") return;
    if ($("autoWrittenSubmit")) return;
    const button = document.createElement("button");
    button.id = "autoWrittenSubmit";
    button.type = "button";
    button.className = "reveal-button";
    button.style.marginTop = "9px";
    button.textContent = "تصحيح إجابتي";
    $("answerChoices").appendChild(button);
    button.addEventListener("click", () => {
      const typed = $("writtenAnswer").value;
      const expected = expectedAnswer(q);
      const correct = !!typed.trim() && normalize(typed) === normalize(expected);
      $("writtenAnswer").disabled = true;
      showFeedback(q, null, correct);
    });
  }
  // Block scripted navigation after feedback; real user clicks remain allowed.
  document.addEventListener("click", event => {
    const nextButton = event.target.closest("#nextButton");
    if (nextButton && !event.isTrusted && !allowManualNext && !$("answerPanel")?.classList.contains("hidden")) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);

  document.addEventListener("click", event => {
    const choiceButton = event.target.closest("#answerChoices .choice");
    if (!choiceButton) return;
    const q = currentQuestion();
    if (!q || handledQuestion === q.id) return;
    const selectedText = choiceButton.querySelector(".choice-text")?.textContent || "";
    const selected = q.choices?.find(c => c.text === selectedText);
    if (!selected) return;
    setTimeout(() => {
      if (document.querySelector(".mode.active")?.dataset.mode === "exam") {
        const confirm = [...$("answerChoices").querySelectorAll("button")]
          .find(button => button.textContent.includes("تأكيد الاختيار"));
        if (confirm) confirm.click();
      }
      setTimeout(() => showFeedback(q, selected.id, selected.id === q.correctChoice), 30);
    }, 30);
  }, true);
  const observer = new MutationObserver(() => {
    const q = currentQuestion();
    if (q && handledQuestion !== q.id) {
      if (timer) clearTimeout(timer);
      timer = null;
    }
    ensureWrittenSubmit();
  });
  observer.observe($("answerChoices"), { childList: true, subtree: true });
  const pageObserver = new MutationObserver(() => { mountStats(); removeSearchUI(); });
  pageObserver.observe(document.body, { childList: true, subtree: true });
  mountStats(); removeSearchUI(); renderStats();
  ensureWrittenSubmit();
  const style = document.createElement("style");
  style.textContent = `
    #answerStatsDashboard{margin:0 auto 18px;padding:16px;border:1px solid rgba(180,185,192,.16);border-radius:16px;background:linear-gradient(145deg,#17191d,#101215);color:#f1f2f3;max-width:900px}
    #answerStatsDashboard .stats-heading{display:flex;justify-content:space-between;gap:10px;align-items:center;margin-bottom:12px}
    #answerStatsDashboard .stats-heading span{font-size:11px;color:#9298a0}
    #answerStatsDashboard .stats-counters{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:9px}
    #answerStatsDashboard .stats-card{padding:12px;border-radius:12px;background:#202328;border:1px solid #ffffff12;display:flex;flex-direction:column;gap:6px}
    #answerStatsDashboard .stats-card span{font-size:12px;color:#b8bdc4}
    #answerStatsDashboard .stats-card b{font-size:23px;color:#f4f5f6}
    #answerStatsDashboard .stats-good b{color:#86d6a9}#answerStatsDashboard .stats-bad b{color:#f09a9f}
    #answerStatsDashboard .stats-details{margin-top:12px;font-size:12px;color:#d9dce0}
    #answerStatsDashboard summary{cursor:pointer;padding:7px 0}
    #answerStatsDashboard .stats-lists{display:grid;grid-template-columns:1fr 1fr;gap:12px}
    #answerStatsDashboard ol{padding-right:20px;max-height:180px;overflow:auto;color:#c4c8ce}
    @media(max-width:520px){#answerStatsDashboard{padding:12px}#answerStatsDashboard .stats-counters{gap:6px}#answerStatsDashboard .stats-card{padding:9px}#answerStatsDashboard .stats-card span{font-size:10px}#answerStatsDashboard .stats-card b{font-size:19px}}

    .auto-answer-result{margin:12px 0;padding:11px 13px;border-radius:11px;font-size:12px;font-weight:800;line-height:1.8}
    .auto-answer-result.is-correct{background:#eaf7f0;color:#287653;border:1px solid #cce9d9}
    .auto-answer-result.is-wrong{background:#fff0f1;color:#a94452;border:1px solid #f0d0d4}
    .auto-next-question{margin-top:12px;min-width:145px}
  `;
  document.head.appendChild(style);
})();