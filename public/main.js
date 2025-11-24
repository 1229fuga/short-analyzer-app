// public/main.js

const form = document.getElementById("analyzeForm");
const loadingEl = document.getElementById("loading");
const resultEl = document.getElementById("result");
const submitBtn = document.getElementById("submitBtn");

// 結果表示用の要素
const summaryEl = document.getElementById("summary");
const problemsEl = document.getElementById("problems");
const currentHookEl = document.getElementById("currentHook");
const hookProblemsEl = document.getElementById("hookProblems");
const hookIdeasEl = document.getElementById("hookIdeas");
const structureListEl = document.getElementById("structureList");
const titleIdeasEl = document.getElementById("titleIdeas");
const hashtagIdeasEl = document.getElementById("hashtagIdeas");
const nextTemplatesEl = document.getElementById("nextTemplates");

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const platform = document.getElementById("platform").value;
  const videoUrl = document.getElementById("videoUrl").value.trim();
  const scriptText = document.getElementById("scriptText").value.trim();
  const targetAudience = document
    .getElementById("targetAudience")
    .value.trim();
  const goal = document.getElementById("goal").value.trim();
  const notes = document.getElementById("notes").value.trim();

  if (!videoUrl || !scriptText) {
    alert("動画URLと台本テキストは必須です。");
    return;
  }

  loadingEl.classList.remove("hidden");
  resultEl.classList.add("hidden");
  submitBtn.disabled = true;

  try {
    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        platform,
        videoUrl,
        scriptText,
        targetAudience,
        goal,
        notes,
      }),
    });

    const data = await res.json();

    if (!res.ok) {
      console.error("Error from server:", data);
      alert(data.error || "エラーが発生しました。");
      return;
    }

    renderResult(data);
  } catch (err) {
    console.error(err);
    alert("通信エラーが発生しました。サーバーが起動しているか確認してください。");
  } finally {
    loadingEl.classList.add("hidden");
    submitBtn.disabled = false;
  }
});

function renderList(el, arr) {
  el.innerHTML = "";
  if (!Array.isArray(arr) || arr.length === 0) {
    el.innerHTML = "<li>特になし</li>";
    return;
  }
  arr.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item;
    el.appendChild(li);
  });
}

function renderResult(json) {
  resultEl.classList.remove("hidden");

  summaryEl.textContent = json.summary || "（概要なし）";

  renderList(problemsEl, json.problems || []);

  if (json.hookAnalysis) {
    currentHookEl.textContent =
      json.hookAnalysis.currentHook || "（情報なし）";
    renderList(hookProblemsEl, json.hookAnalysis.problems || []);
    renderList(hookIdeasEl, json.hookAnalysis.improvedHookIdeas || []);
  } else {
    currentHookEl.textContent = "（情報なし）";
    hookProblemsEl.innerHTML = "<li>情報なし</li>";
    hookIdeasEl.innerHTML = "<li>情報なし</li>";
  }

  structureListEl.innerHTML = "";
  if (
    json.structureProposal &&
    Array.isArray(json.structureProposal.improvedStructure)
  ) {
    json.structureProposal.improvedStructure.forEach((block) => {
      const li = document.createElement("li");
      const label = document.createElement("strong");
      label.textContent = block.label || "構成ブロック";
      const desc = document.createElement("p");
      desc.textContent = block.description || "";
      const ex = document.createElement("p");
      if (Array.isArray(block.exampleLines)) {
        ex.textContent = "例：" + block.exampleLines.join(" / ");
      }

      li.appendChild(label);
      li.appendChild(desc);
      li.appendChild(ex);
      structureListEl.appendChild(li);
    });
  } else {
    structureListEl.innerHTML = "<li>構成案なし</li>";
  }

  titleIdeasEl.innerHTML = "";
  if (Array.isArray(json.titleIdeas)) {
    json.titleIdeas.forEach((t) => {
      const li = document.createElement("li");
      li.textContent = t;
      titleIdeasEl.appendChild(li);
    });
  } else {
    titleIdeasEl.innerHTML = "<li>タイトル案なし</li>";
  }

  if (Array.isArray(json.hashtagIdeas)) {
    hashtagIdeasEl.textContent = json.hashtagIdeas.join(" ");
  } else {
    hashtagIdeasEl.textContent = "（ハッシュタグ案なし）";
  }

  nextTemplatesEl.innerHTML = "";
  if (Array.isArray(json.nextShortTemplates)) {
    json.nextShortTemplates.forEach((tpl) => {
      const li = document.createElement("li");
      const name = document.createElement("strong");
      name.textContent = tpl.name || "テンプレ";
      const body = document.createElement("p");
      body.textContent = tpl.template || "";
      li.appendChild(name);
      li.appendChild(body);
      nextTemplatesEl.appendChild(li);
    });
  } else {
    nextTemplatesEl.innerHTML = "<li>テンプレなし</li>";
  }
}

// === PWA用 Service Worker 登録 ===
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/service-worker.js")
      .then((reg) => {
        console.log("Service Worker registered:", reg.scope);
      })
      .catch((err) => {
        console.log("Service Worker registration failed:", err);
      });
  });
}
