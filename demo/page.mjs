import record from "../lab/observed.json" with { type: "json" };
import { initial, modes, present, versionText } from "./view.ts";

const code = "https://github.com/NikolaT24/Keyframe";
// The first recorded observation predates this standalone repository.
const project = "https://github.com/NikolaT24/nikola-topalov-portfolio";
const projected = record.observations.find((row) => row.stage === "projected");
if (![record.run, record.job, projected?.seconds].every(Number.isSafeInteger))
  throw new Error("Missing observation time or run identifiers");
const run = project + "/actions/runs/" + record.run + "/job/" + record.job;
const stages = {
  startup: ["Startup", "Start"],
  projected: ["File updated", "Datei aktualisiert"],
  reloaded: ["After SIGHUP", "Nach SIGHUP"],
  replaced: ["New pod", "Neuer Pod"],
};
// Read the actual kind observations. Model ticks are deliberately independent.
const observations = record.observations.map(
  ({ stage, seconds, volume, loaded, environment, subPath }) => [
    Number(seconds),
    ...stages[stage],
    ...[volume, loaded, environment, subPath].map((value) => {
      if (value !== "old" && value !== "new")
        throw new Error("Unrecognized cluster observation");
      return value === "old" ? 1 : 2;
    }),
  ],
);
export function keyframePage(language = "en") {
  if (language !== "de" && language !== "en")
    throw new Error("Unsupported locale");
  const de = language === "de";
  const t = (en, german) => (de ? german : en);
  const prose = (en, german) => versionText(t(en, german));
  const result = present(initial, de);
  const options = [
    t("Poll every 4 ticks", "Alle 4 Takte lesen"),
    t("Read per request", "Bei jeder Anfrage lesen"),
    t("C uses an environment variable", "C liest eine Umgebungsvariable"),
    t("C uses subPath", "C nutzt subPath"),
  ];
  const title = t(
    "Keyframe · Kubernetes Secret rotation",
    "Keyframe · Rotation von Kubernetes-Secrets",
  );
  const description = t(
    "Compare two Kubernetes Secret rotations that look identical on disk. Change one read to see why only one login fails.",
    "Zwei Rotationen eines Kubernetes-Secrets sehen auf der Festplatte gleich aus. Ein einziger Lesezeitpunkt entscheidet, ob die Anmeldung gelingt.",
  );
  const root = de ? "../" : "./";
  const live =
    "https://nikolatopalov.com/" + (de ? "de/" : "") + "work/keyframe/";
  return `<!doctype html>
<html lang="${language}">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${title} — Nikola Topalov</title>
    <meta name="description" content="${description}">
    <link rel="stylesheet" href="${root}keyframe.css">
    <script type="module" src="${root}demo/client.js"></script>
  </head>
  <body>
    <main id="main" class="kf-main"><div class="wrap kf-wrap">
      <nav class="kf-nav" aria-label="${t("Project navigation", "Projektnavigation")}">
        <a id="kf-live" href="${live}">Nikola Topalov · Portfolio</a>
        <a id="kf-language" lang="${t("de", "en")}" hreflang="${t("de", "en")}" href="${t("./de/", "../")}">${t("Deutsch", "English")}</a>
      </nav>
      <header class="kf-heading">
        <div><p class="kf-topic">${t("Kubernetes Secrets · Docker", "Kubernetes-Secrets · Docker")}</p>
        <h1>Key<em>frame</em></h1></div>
        <div class="kf-intro">
        <p><strong>${t("All three pods have the new file. Can we retire the old key?", "Alle drei Pods haben die neue Datei. Kann der alte Schlüssel weg?")}</strong> ${t("I built a model that changes one read to turn a successful login into a failure. Then I checked what a running container actually sees.", "Ich habe ein Modell gebaut, in dem ein einziger Lesezeitpunkt über die Anmeldung entscheidet. Dann habe ich geprüft, was ein laufender Container tatsächlich sieht.")}</p>
        <div class="kf-links"><a href="${code}">GitHub</a><a href="#cluster">${t("Cluster results", "Cluster-Ergebnisse")}</a><a href="${code}/archive/refs/heads/main.zip">${t("Download ZIP", "ZIP herunterladen")}</a></div>
        </div></header>
      <section id="experiment" class="kf-lab" aria-labelledby="kf-heading">
        <div class="kf-top"><h2 id="kf-heading">${t("Rotate the key", "Schlüssel wechseln")}</h2><p>${t("Simulation · 3 pods · 4,096 schedules", "Simulation · 3 Pods · 4.096 Abläufe")}</p></div>
        <div class="kf-layout">
          <div class="kf-controls" id="kf-controls" hidden>
            <div class="kf-slider">
              <label for="kf-cut"><span>${prose("Retire v1 at tick", "v1 sperren bei Takt")}</span> <span id="kf-tick" aria-hidden="true">4</span></label>
              <div id="kf-bars" aria-hidden="true">${result.bars}</div>
              <input type="range" id="kf-cut" min="0" max="10" step="1" value="4" aria-describedby="kf-bars-info">
              <div class="kf-bar-label"><span>0</span><span id="kf-bars-info">${t("Bar height = failures", "Balkenhöhe = Fehlerzahl")}</span><span>10</span></div>
            </div>
            <div role="group" id="kf-modes" aria-label="${t("How the pods read v2", "Wie die Pods v2 lesen")}">
              ${modes.map((mode, i) => `<button type="button" data-mode="${mode}" aria-pressed="${mode === "poll"}">${options[i]}</button>`).join("")}
            </div>
            <label class="kf-check"><input id="kf-rollout" type="checkbox">${t("Replace pods at 5, 6, 7", "Pods bei 5, 6, 7 ersetzen")}</label>
            <div class="kf-utilities"><button id="kf-reset">${t("Reset", "Zurücksetzen")}</button><a id="kf-link" href="?mode=poll&amp;cut=4&amp;rollout=0#experiment">${t("Link to this run", "Link zum Lauf")}</a></div>
          </div>
          <div class="kf-results">
            <p id="kf-message" role="status" hidden>${t("Invalid link settings. Showing the original example.", "Ungültige Einstellungen im Link. Das Ausgangsbeispiel wird angezeigt.")}</p>
            <div class="kf-summary" role="status" aria-atomic="true">
              <p id="kf-stat">${result.stat}</p><p id="kf-limit">${result.limit}</p>
            </div>
            <div class="kf-legend"><span><i class="kf-mount"></i><span>${prose("File gets v2", "Datei erhält v2")}</span></span><span><i class="kf-load"></i><span>${prose("App uses v2", "App nutzt v2")}</span></span><span><i class="kf-cut"></i><span>${prose("v1 retired", "v1 gesperrt")}</span></span></div>
            <div id="kf-runs">${result.panels}</div>
            <p id="kf-reason">${result.reason}</p>
            <button type="button" id="kf-bound" hidden>${t("Find the first safe tick", "Ersten sicheren Takt finden")}</button>
            <noscript><p>${t("This is the default example. Enable JavaScript to change the timing or use the downloadable CLI.", "Dies ist das Ausgangsbeispiel. Aktivieren Sie JavaScript oder nutzen Sie das herunterladbare CLI, um die Zeiten zu ändern.")}</p></noscript>
          </div>
        </div>
      </section>
      <div class="kf-under">
        <p>${prose("A run fails if any pod uses v1 for a fresh login after retirement. Each tick represents a step in the model.", "Ein Ablauf scheitert, wenn ein Pod nach der Sperrung eine neue Anmeldung mit v1 versucht. Jeder Takt steht für einen Schritt im Modell.")}</p>
        <details><summary>${t("How I counted the schedules", "Wie ich die Abläufe gezählt habe")}</summary>
          <p>${prose("I publish v2 at tick 0. Each pod has four possible delivery ticks (1–4) and four polling offsets (0–3). That gives 16³ = 4,096 combinations. I keep unused offsets in the count so every policy faces the same inputs. These counts do not estimate real-world failure rates.", "Bei Takt 0 veröffentliche ich v2. Pro Pod gibt es vier mögliche Zustellzeiten (1–4) und vier Lesephasen (0–3). Das ergibt 16³ = 4.096 Kombinationen. Auch ungenutzte Phasen zählen, damit jede Strategie dieselben Eingaben erhält. Daraus lässt sich keine reale Fehlerquote ableiten.")}</p>
          <p>${prose("Each tick delivers files, processes reads, replaces any scheduled pod, retires v1 if due and tests a new login. A poll at the exact moment of delivery sees v2. With polling, 10 of 16 choices per pod succeed by tick 4. That leaves 4,096 − 10³ = 3,096 failing schedules.", "Jeder Takt beginnt mit der Zustellung. Danach folgen Lesen, geplanter Pod-Ersatz, gegebenenfalls die Sperre von v1 und eine neue Anmeldung. Wer bei Zustellung liest, erhält v2. Bei periodischem Lesen funktionieren bis Takt 4 je Pod 10 von 16 Varianten. Damit scheitern 4.096 − 10³ = 3.096 Abläufe.")}</p>
          <p>${prose("In the last two modes, A and B keep polling. C has a separate full volume for observation but reads its credential from the environment or a subPath mount. Replacement starts A, B and C with v2 at ticks 5, 6 and 7. I assume instant replacement and exclude existing sessions, delayed shutdown and failed rollouts.", "In den letzten beiden Modi lesen A und B weiterhin alle vier Takte. C hat ein separates Volume zur Beobachtung, nutzt aber die Umgebungsvariable oder einen subPath-Mount. Die Ersatz-Pods A, B und C starten bei 5, 6 und 7 mit v2. Ich nehme einen sofortigen Wechsel an. Bestehende Sitzungen, verzögertes Herunterfahren und fehlgeschlagene Rollouts bleiben außen vor.")}</p>
          <p>${t("Replay these settings in the extracted ZIP with Node.js 24.3 or later.", "Mit Node.js ab 24.3 lässt sich der Lauf im entpackten ZIP wiederholen.")}</p><code id="kf-cli">node cli.mjs poll 4</code>
        </details>
      </div>
      <section class="kf-cluster" id="cluster" aria-labelledby="kf-cluster-title">
        <div><p class="kf-topic">${t("Docker · kind · Kubernetes", "Docker · kind · Kubernetes")}</p>
        <h2 id="kf-cluster-title">${t("One Secret, <em>four readers</em>", "Ein Secret, <em>vier Leser</em>")}</h2>
        <p>${prose(`I rotated a synthetic marker in a disposable cluster. After ${projected.seconds} seconds the file showed v2. My process still held v1 until it handled SIGHUP. Only the replacement pod saw v2 through all four readers.`, `Ich habe in einem temporären Cluster einen Testwert gewechselt. Nach ${projected.seconds} Sekunden zeigte die Datei v2. Mein Prozess behielt v1, bis er SIGHUP verarbeitete. Erst im Ersatz-Pod lieferten alle vier Zugriffe v2.`)}</p>
        <div class="kf-links"><a href="${run}">${t("Run log", "Laufprotokoll")}</a><a href="${code}/tree/main/lab">${t("Run the lab", "Labor ausführen")}</a></div></div>
        <div class="kf-observations">
        <table><caption class="sr">${t("Observed credential generations by reader", "Beobachtete Versionen nach Zugriff")}</caption><thead><tr><th scope="col">${t("Observation", "Beobachtung")}</th>${[t("File", "Datei"), "Cache", "Env", "subPath"].map((item) => `<th scope="col">${item}</th>`).join("")}</tr></thead>
        <tbody>${observations.map(([time, en, ger, ...values]) => `<tr><th scope="row"><span>+${time} s</span>${t(en, ger)}</th>${values.map((v) => `<td><span data-v="${v}">${versionText("v" + v)}</span></td>`).join("")}</tr>`).join("")}</tbody></table>
        <p>${t("Times show when this run observed each state. Kubernetes does not promise a fixed delivery time. The lab records versions only and never authenticates against a live service.", "Die Zeiten stammen aus diesem einen Versuch. Kubernetes garantiert keine feste Zustelldauer. Das Labor erfasst nur Versionen und meldet sich bei keinem externen Dienst an.")}</p></div>
      </section>
    </div></main>
  </body>
</html>`;
}
