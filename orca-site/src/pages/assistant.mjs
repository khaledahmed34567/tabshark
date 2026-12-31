const L = (lang, en, ar) => (lang === "ar" ? ar : en);

export function assistantPage(lang) {
  return `<section class="band" style="padding-bottom:18px">
  <div class="wrap" style="max-width:820px">
    <span class="eyebrow">${L(lang, "Beta · assistant", "بيتا · المساعد")}</span>
    <h1 style="font-size:clamp(28px,3.6vw,44px);margin:8px 0 8px">${L(lang, "Ask about Orca while you learn it.", "اسأل عن أوركا وإنت بتتعلمها.")}</h1>
    <p class="lead" style="color:var(--ink-2);margin:0 0 6px">${L(
      lang,
      "It reads the lesson you are on and answers in short, plain words. It is a beta: it stays with what the lessons say and tells you when something is outside what it knows.",
      "بيقرأ الدرس اللي إنت فيه ويرد بكلام قصير ومباشر. لسه بيتا: بيلتزم باللي الدروس بتقوله، وبيقلك لما الحاجة تكون بره اللي يعرفه."
    )}</p>
    <p class="fine" style="margin:0 0 22px">${L(
      lang,
      "There is a limit on how much you can ask, and it comes back on its own after a while. The lessons and the book stay open either way.",
      "فيه حد لعدد الأسئلة، وبيرجع لوحده بعد شوية. الدروس والكتاب مفتوحين على أي حال."
    )}</p>
    <div class="asst" data-assistant data-page="1" data-lang="${lang}">
      <div class="asst-log" data-asst-log>
        <div class="asst-hint" data-asst-hint>${L(
          lang,
          "Pick one below, or write your own question.",
          "اختار واحد من تحت، أو اكتب سؤالك."
        )}</div>
      </div>
      <form class="asst-form" data-asst-form>
        <textarea name="message" rows="2" placeholder="${L(lang, "Write your question", "اكتب سؤالك")}" aria-label="${L(lang, "Your question", "سؤالك")}"></textarea>
        <button class="btn sm" type="submit">${L(lang, "Ask", "اسأل")}</button>
      </form>
      <div class="asst-meter" data-asst-meter><i style="width:100%;background:#1F9D55"></i></div>
      <p class="fine asst-note" data-asst-note></p>
    </div>
  </div>
</section>`;
}
