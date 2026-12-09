(() => {
  const bank = window.EXCEL_QUESTION_BANK;
  if (!bank || !Array.isArray(bank.questions)) return;
  const $ = id => document.getElementById(id);
  let timer = null;
  let handledQuestion = null;
  const normalize = value => String(value || "").toLocaleLowerCase("ar")
    .replace(/[أإآ]/g, "ا").replace(/ى/g, "ي")
    .replace(/[ًٌٍَُِّْـ]/g, "").replace(/[.,،؛;:!?؟()\[\]{}]/g, "")
    .replace(/\s+/g, " ").trim();
  const currentQuestion = () => bank.questions.find(q => q.question === $("questionText")?.textContent);
  const expectedAnswer = q => q.reviewedAnswer ?? q.originalAnswer ?? "لا توجد إجابة مسجلة لهذا السؤال.";
  function showFeedback(q, selectedId, isCorrect) {
    if (!q || handledQuestion === q.id) return;
    handledQuestion = q.id;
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
        $("nextButton").click();
      });
      panel.appendChild(next);
    }
    next.classList.remove("hidden");
    timer = setTimeout(() => {
      timer = null;
      if (!$("nextButton").disabled) $("nextButton").click();
      else next.textContent = "انتهت الأسئلة";
    }, 5000);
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
  ensureWrittenSubmit();
  const style = document.createElement("style");
  style.textContent = `
    .auto-answer-result{margin:12px 0;padding:11px 13px;border-radius:11px;font-size:12px;font-weight:800;line-height:1.8}
    .auto-answer-result.is-correct{background:#eaf7f0;color:#287653;border:1px solid #cce9d9}
    .auto-answer-result.is-wrong{background:#fff0f1;color:#a94452;border:1px solid #f0d0d4}
    .auto-next-question{margin-top:12px;min-width:145px}
  `;
  document.head.appendChild(style);
})();