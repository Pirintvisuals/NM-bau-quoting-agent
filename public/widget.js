(function () {
  // Configuration with defaults for local development
  const config = window.NMBAU_CONFIG || window.KAZAN_CONFIG || {};
  const apiUrl = config.apiUrl || "/api/faq-agent";
  const assetsUrl = config.assetsUrl || ""; // e.g. "https://your-app.vercel.app"
  const PHONE = "+36 20 254 6624";
  const BRAND = "NM Bau";

  // --- Language sync with the host site -----------------------------------
  // The NM Bau site (assets/i18n.js) sets <html lang> and localStorage "nmlang"
  // to hu|en|de when the visitor clicks the HU/EN/DE buttons. We read the same
  // value so the chatbot speaks the site's language, and watch <html lang> to
  // follow live switches with no extra click. An embed can also force a fixed
  // language with window.NMBAU_CONFIG.lang = "en".
  function normLang(l) {
    l = String(l || "").toLowerCase().slice(0, 2);
    return l === "en" || l === "de" ? l : "hu";
  }
  function detectLang() {
    if (config.lang) return normLang(config.lang);
    try { const s = localStorage.getItem("nmlang"); if (s) return normLang(s); } catch (e) {}
    return normLang(document.documentElement.getAttribute("lang"));
  }
  // SITE_LANG is what the host page is set to; LANG is what the CONVERSATION is
  // actually in. They start equal, but the backend switches LANG when the
  // customer types in another language (write in German, get answered in
  // German). They must be tracked separately: comparing the site's language
  // against LANG would see that switch as a site change and wipe the chat.
  let SITE_LANG = detectLang();
  let LANG = SITE_LANG;

  const STRINGS = {
    hu: {
      teasers: [
        "Mennyibe kerül a felújításom?",
        "Kérjen ingyenes árajánlatot 1 perc alatt!",
        "Pár kérdés, és máris látja a várható árat.",
        "Lakást, fürdőt vagy konyhát újítana fel?",
        "Kíváncsi a felújítás reális árára?",
        "Kulcsrakész felújítás - kérjen kalkulációt!",
        "Teljes lakásfelújítást tervez? Számoljunk!",
        "Fürdő, konyha, ház - mutatjuk az árát is!",
        "Ingyenes helyszíni felmérés - kezdje itt!",
        "Felújítana? Kérdezzen tőlünk bátran!",
      ],
      launcherAria: "Csevegés megnyitása - NM Bau",
      bubbleClose: "Buborék bezárása",
      chatClose: "Csevegés bezárása",
      sendAria: "Küldés",
      callAria: "Hívás",
      status: "Azonnal válaszol",
      placeholder: "Írja be a válaszát – vagy kérdezzen bátran…",
      inputAria: "Írja be a válaszát vagy kérdését",
      dialogAria: "NM Bau árajánló asszisztens",
      greeting: `Üdvözlöm az **${BRAND}** **felújítási** árajánló asszisztensénél! Néhány kérdés alapján elkészítem az **előzetes árajánlatát**. \n\n**Bármit megkérdezhet** – árakról, anyagokról, határidőkről, vagy bármi másról!`,
      exampleQuestions: [
        "Mennyibe kerül egy fürdőszoba felújítás?",
        "Mennyi ideig tart egy teljes lakásfelújítás?",
        "Milyen anyagokat használtok?",
      ],
      questionHint: "Kérdezzen bátran – pl. árakról, anyagokról, határidőkről",
      conceptNotice: "Ez egy előzetes, tájékoztató jellegű koncepció-kalkuláció, NEM végleges árajánlat. A pontos ár a helyszíni felméréssel alakul ki.",
      kickoff: "Szeretnék árajánlatot egy felújításra.",
      estLabel: "Becsült ár",
      estPartial: "pontosítással szűkül (ÁFA-mentes)",
      estFinal: "véglegesített sáv (ÁFA-mentes)",
      estFloor: "induló ár (ÁFA-mentes)",
      fromPrice: (s) => s + "-tól",
      approx: "kb.",
      million: "millió Ft",
      emailYes: "Kérem e-mailben is",
      emailNo: "Köszönöm, nem",
      declineMsg: "Rendben, köszönjük a megkeresést! Hamarosan keressük. Ha sürgős, hívjon: " + PHONE,
      errGeneric: "Elnézést, hiba történt. Kérjük, próbálja újra később.",
      errConnect: "Elnézést, nem sikerült kapcsolódni a szerverhez.",
      emailSent: "Elküldtük az árajánlatot a megadott e-mail címre.",
      emailFail: "Sajnos most nem sikerült e-mailt küldeni. Kérjük, próbálja később.",
    },
    en: {
      teasers: [
        "How much will my renovation cost?",
        "Get a free quote in 1 minute!",
        "A few questions and you'll see the likely price.",
        "Renovating a flat, bathroom or kitchen?",
        "Curious about a realistic renovation price?",
        "Turnkey renovation - get a calculation!",
        "Planning a full flat renovation? Let's calculate!",
        "Bathroom, kitchen, house - we'll show the price too!",
        "Free on-site survey - start here!",
        "Renovating? Ask us anything!",
      ],
      launcherAria: "Open chat - NM Bau",
      bubbleClose: "Close bubble",
      chatClose: "Close chat",
      sendAria: "Send",
      callAria: "Call",
      status: "Replies instantly",
      placeholder: "Type your answer – or ask us anything…",
      inputAria: "Type your answer or question",
      dialogAria: "NM Bau quote assistant",
      greeting: `Welcome to the **${BRAND}** **renovation** quote assistant! Based on a few questions I'll prepare your **preliminary quote**.\n\n**Feel free to ask anything** – about prices, materials, timelines, or anything else!`,
      exampleQuestions: [
        "How much does a bathroom renovation cost?",
        "How long does a full flat renovation take?",
        "What materials do you use?",
      ],
      questionHint: "Ask us anything – e.g. about prices, materials, timelines",
      conceptNotice: "This is a preliminary, indicative concept calculation, NOT a final quote. The exact price is set after an on-site survey.",
      kickoff: "I'd like a quote for a renovation.",
      estLabel: "Estimated price",
      estPartial: "narrows as you refine (VAT-free)",
      estFinal: "finalised range (VAT-free)",
      estFloor: "starting price (VAT-free)",
      fromPrice: (s) => "from " + s,
      approx: "approx.",
      million: "million Ft",
      emailYes: "Yes, e-mail it to me",
      emailNo: "No, thanks",
      declineMsg: "Alright, thank you for reaching out! We'll be in touch soon. If it's urgent, call: " + PHONE,
      errGeneric: "Sorry, something went wrong. Please try again later.",
      errConnect: "Sorry, we couldn't connect to the server.",
      emailSent: "We've sent the quote to the e-mail address provided.",
      emailFail: "Sorry, we couldn't send the e-mail right now. Please try again later.",
    },
    de: {
      teasers: [
        "Was kostet meine Renovierung?",
        "Holen Sie sich in 1 Minute ein kostenloses Angebot!",
        "Ein paar Fragen und Sie sehen den voraussichtlichen Preis.",
        "Wohnung, Bad oder Küche renovieren?",
        "Neugierig auf einen realistischen Renovierungspreis?",
        "Schlüsselfertige Renovierung - jetzt kalkulieren!",
        "Komplette Wohnungsrenovierung geplant? Rechnen wir!",
        "Bad, Küche, Haus - wir zeigen auch den Preis!",
        "Kostenlose Vor-Ort-Besichtigung - hier starten!",
        "Renovieren? Fragen Sie uns alles!",
      ],
      launcherAria: "Chat öffnen - NM Bau",
      bubbleClose: "Blase schließen",
      chatClose: "Chat schließen",
      sendAria: "Senden",
      callAria: "Anrufen",
      status: "Antwortet sofort",
      placeholder: "Geben Sie Ihre Antwort ein – oder fragen Sie uns…",
      inputAria: "Geben Sie Ihre Antwort oder Frage ein",
      dialogAria: "NM Bau Angebotsassistent",
      greeting: `Willkommen beim **${BRAND}** **Renovierungs**-Angebotsassistenten! Anhand einiger Fragen erstelle ich Ihr **vorläufiges Angebot**.\n\n**Fragen Sie uns gerne alles** – zu Preisen, Materialien, Zeitrahmen oder was auch immer!`,
      exampleQuestions: [
        "Was kostet eine Badsanierung?",
        "Wie lange dauert eine komplette Wohnungsrenovierung?",
        "Welche Materialien verwendet ihr?",
      ],
      questionHint: "Fragen Sie uns alles – z. B. zu Preisen, Materialien, Zeitrahmen",
      conceptNotice: "Dies ist eine vorläufige, unverbindliche Konzept-Kalkulation, KEIN endgültiges Angebot. Der genaue Preis wird nach einer Vor-Ort-Besichtigung festgelegt.",
      kickoff: "Ich hätte gerne ein Angebot für eine Renovierung.",
      estLabel: "Geschätzter Preis",
      estPartial: "wird durch Angaben enger (ohne MwSt.)",
      estFinal: "endgültige Spanne (ohne MwSt.)",
      estFloor: "Einstiegspreis (ohne MwSt.)",
      fromPrice: (s) => "ab " + s,
      approx: "ca.",
      million: "Mio. Ft",
      emailYes: "Ja, bitte per E-Mail",
      emailNo: "Nein, danke",
      declineMsg: "In Ordnung, danke für Ihre Anfrage! Wir melden uns bald. Bei dringenden Fällen rufen Sie an: " + PHONE,
      errGeneric: "Entschuldigung, etwas ist schiefgelaufen. Bitte versuchen Sie es später erneut.",
      errConnect: "Entschuldigung, die Verbindung zum Server ist fehlgeschlagen.",
      emailSent: "Wir haben das Angebot an die angegebene E-Mail-Adresse gesendet.",
      emailFail: "Leider konnten wir die E-Mail gerade nicht senden. Bitte versuchen Sie es später erneut.",
    },
  };
  function t() { return STRINGS[LANG] || STRINGS.hu; }
  function curTeasers() { return t().teasers; }

  // --- Analytics (PostHog) -------------------------------------------------
  // Drop-in usage tracking. ALL events are tagged with `client` so a single
  // PostHog project gives you a per-client breakdown (this widget is embedded
  // on many sites). Nothing the customer types (name / e-mail / phone / address)
  // is ever sent as an event property or shown in a session replay - see the
  // PII masking in initAnalytics() and addMessage().
  //
  // Setup: create a free EU project at https://eu.posthog.com, copy the
  // "Project API Key" (starts with phc_), and either paste it below or set
  // window.NMBAU_CONFIG.posthogKey before loading this script. Until a real key
  // is set, analytics simply stays off and the widget works exactly as before.
  const POSTHOG_KEY = config.posthogKey || "phc_v8Kz9YKBCizrjV3vLzRxdiqvikGJpYy4FMET92Z8htpP";
  const POSTHOG_HOST = config.posthogHost || "https://eu.i.posthog.com";
  // Identifies which client/site this embed belongs to. Set per client via
  // window.NMBAU_CONFIG.client = "clientname"; falls back to the host name.
  const CLIENT_ID = config.client || (location.hostname || "unknown");
  const WIDGET_VERSION = "2026-10-21";
  // Session replay is on by default (you asked for it). Set
  // window.NMBAU_CONFIG.sessionReplay = false to turn it off for a client.
  const SESSION_REPLAY = config.sessionReplay !== false;
  // Optional consent wiring: when the host page sets
  // window.NMBAU_CONFIG.consentKey (a localStorage key that holds "accepted" once
  // the visitor agreed on the site's cookie bar), PostHog keeps nothing in the
  // browser (memory only) and session replay runs only with consent. The page
  // announces later choices with a "nmbau:consent" event ({ detail: { granted } }).
  // Without consentKey the widget behaves exactly as before.
  const CONSENT_KEY = config.consentKey || "";
  function replayAllowed() {
    if (!SESSION_REPLAY) return false;
    if (!CONSENT_KEY) return true;
    try { return localStorage.getItem(CONSENT_KEY) === "accepted"; } catch (e) { return false; }
  }

  // Fire an analytics event. No-ops safely if PostHog isn't loaded / no key set.
  function track(event, props, options) {
    try {
      if (window.posthog && typeof window.posthog.capture === "function") {
        window.posthog.capture(event, props || {}, options);
      }
    } catch (e) {}
  }

  function analyticsEnabled() {
    return POSTHOG_KEY && POSTHOG_KEY.indexOf("REPLACE") === -1;
  }

  function initAnalytics() {
    if (!analyticsEnabled()) return; // no key yet -> stay off, widget unaffected
    // Official PostHog loader snippet (async-loads array.js from the CDN).
    !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="init capture register register_once register_for_session unregister unregister_for_session getFeatureFlag getFeatureFlagPayload isFeatureEnabled reloadFeatureFlags updateEarlyAccessFeatureEnrollment getEarlyAccessFeatures on onFeatureFlags onSessionId getSurveys getActiveMatchingSurveys renderSurvey canRenderSurvey getNextSurveyStep identify setPersonProperties group resetGroups setPersonPropertiesForFlags resetPersonPropertiesForFlags setGroupPropertiesForFlags resetGroupPropertiesForFlags reset get_distinct_id getGroups get_session_id get_session_replay_url alias set_config startSessionRecording stopSessionRecording sessionRecordingStarted captureException loadToolbar get_property getSessionProperty createPersonProfile opt_in_capturing opt_out_capturing has_opted_in_capturing has_opted_out_capturing clear_opt_in_out_capturing debug getPageViewId".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);
    try {
      window.posthog.init(POSTHOG_KEY, Object.assign({
        api_host: POSTHOG_HOST,
        capture_pageview: false, // it's an embedded widget, not a page view
        autocapture: false,      // we send our own clean, named events instead
        disable_session_recording: !replayAllowed(),
        session_recording: {
          maskAllInputs: true, // never record what the customer types (PII)
          // also mask the customer's own chat bubbles (they contain name /
          // address / etc.); bot bubbles + the price are left visible.
          maskTextSelector: ".faq-msg.user .faq-bubble, .ph-no-capture",
        },
      }, CONSENT_KEY ? { persistence: "memory" } : {}));
      window.posthog.register({
        client: CLIENT_ID,
        widget_version: WIDGET_VERSION,
        language: navigator.language || "",
      });
      if (CONSENT_KEY && SESSION_REPLAY) {
        document.addEventListener("nmbau:consent", function (e) {
          try {
            if (e.detail && e.detail.granted) window.posthog.startSessionRecording();
            else window.posthog.stopSessionRecording();
          } catch (err) {}
        });
      }
    } catch (e) {}
  }

  let chatOpen = false;
  let chatWindow = null;
  let messagesContainer = null;
  let inputElement = null;
  let sending = false;
  let conversationHistory = []; // [{ role: "user"|"assistant", content: "..." }]
  let convState = {}; // accumulated answer-state, carried turn-to-turn (chips/quote rely on it)
  let started = false;
  let lastLead = null; // { sel, quote } - held so the customer can request the e-mail
  let thinkingEl = null;
  let progressFillEl = null, progressLabelEl = null, progressBarEl = null;
  let estimateBarEl = null; // live "becsült ár" banner (full flat/house only)
  let lastProgress = 0, lastProgressTotal = 0; // for drop-off analytics
  let quoteDone = false; // so quote_completed fires once per conversation
  let filledFields = [];  // field NAMES answered so far (never the values)
  let lastField = null;   // most recently answered field -> "where they stopped"
  let turns = 0;          // messages the customer sent

  function funnelSnapshot() {
    return { last_field: lastField, fields_answered: filledFields.length, answered: lastProgress, total: lastProgressTotal, turns, completed: quoteDone };
  }
  // Names of fields newly filled between two answer-states.
  function newlyFilled(prev) {
    const ok = (o, k) => o && o[k] != null && String(o[k]).trim() !== "";
    return Object.keys(convState || {}).filter((k) => ok(convState, k) && !ok(prev, k) && filledFields.indexOf(k) === -1);
  }
  let leftSent = false;
  function trackLeave() {
    if (leftSent || !started) return;
    leftSent = true;
    track("widget_left", funnelSnapshot(), { transport: "sendBeacon" });
  }

  let container = null;

  // --- Survive a page reload ------------------------------------------------
  // A refresh (or clicking to another page of the site) used to wipe a half-
  // finished quote. Everything needed to put the chat back exactly as it was
  // is kept in sessionStorage: per tab, gone when the tab closes, never shared.
  // The analytics counters ride along, so a restored chat carries on counting
  // instead of starting a second funnel.
  const STORE_KEY = "nmbau_chat_v1";
  let viewLog = [];      // [sender, text] of every bubble on screen, in order
  let pendingUI = null;  // what sits under the last bubble: {chips} | {form, errors} | {email}
  let restoring = false; // replaying a saved chat: no saving, no analytics
  let savedSession = null;

  function saveSession() {
    if (restoring || !started) return;
    try {
      sessionStorage.setItem(STORE_KEY, JSON.stringify({
        v: 1, site: SITE_LANG, lang: LANG, open: chatOpen,
        history: conversationHistory, state: convState, view: viewLog, ui: pendingUI,
        sessionId, transcriptSends, transcriptSentAt, quoteDone, lastLead,
        lastProgress, lastProgressTotal, lastEstimate, filledFields, lastField, turns,
      }));
    } catch (e) {}
  }

  function loadSession() {
    try {
      const s = JSON.parse(sessionStorage.getItem(STORE_KEY) || "null");
      // A site-language switch between the two page loads starts over, same as
      // a live switch does (see resetConversation).
      if (s && s.v === 1 && s.site === SITE_LANG && Array.isArray(s.history) && Array.isArray(s.view) && s.view.length) return s;
    } catch (e) {}
    return null;
  }

  function clearSession() {
    try { sessionStorage.removeItem(STORE_KEY); } catch (e) {}
  }

  // Put the saved variables back. The window itself is rebuilt by openChat.
  function adoptSession(s) {
    LANG = normLang(s.lang || SITE_LANG);
    conversationHistory = s.history;
    convState = s.state && typeof s.state === "object" ? s.state : {};
    viewLog = s.view;
    pendingUI = s.ui || null;
    sessionId = s.sessionId || sessionId;
    transcriptSends = s.transcriptSends || 0;
    transcriptSentAt = s.transcriptSentAt || 0;
    quoteDone = !!s.quoteDone;
    lastLead = s.lastLead || null;
    lastProgress = s.lastProgress || 0;
    lastProgressTotal = s.lastProgressTotal || 0;
    lastEstimate = s.lastEstimate || null;
    filledFields = Array.isArray(s.filledFields) ? s.filledFields : [];
    lastField = s.lastField || null;
    turns = s.turns || 0;
    started = true;
    savedSession = s;
    if (convState.projectType && window.posthog) {
      try { window.posthog.register({ project_type: convState.projectType }); } catch (e) {}
    }
  }

  // Redraw the saved bubbles into a freshly built window, then whatever was
  // waiting under them. If the reload cut a request off mid-flight, the
  // customer's last message never got its reply: send it again.
  function replaySession() {
    // The window is still animating open and the avatars are still loading, so
    // a scroll made now lands short. Scroll again once the layout has settled.
    setTimeout(() => messagesContainer && scrollToBottom(), 350);
    restoring = true;
    try {
      viewLog.forEach((m) => addMessage(m[0], m[1]));
      if (lastProgressTotal) updateProgress(lastProgress, lastProgressTotal);
      if (lastEstimate) updateEstimate(lastEstimate);
    } finally {
      restoring = false;
    }

    const last = conversationHistory[conversationHistory.length - 1];
    if (last && last.role === "user" && last.via !== "form" && !quoteDone) {
      conversationHistory.pop();
      const shown = !!last.via; // the hidden kickoff has no bubble
      if (shown) {
        const bubbles = messagesContainer.querySelectorAll(".faq-msg.user");
        const b = bubbles[bubbles.length - 1];
        if (b) b.remove();
        if (viewLog.length && viewLog[viewLog.length - 1][0] === "user") viewLog.pop();
      }
      sendMessage(last.content, !shown, { replay: true, via: last.via });
      return;
    }

    restoring = true;
    try {
      if (pendingUI && pendingUI.email && lastLead) renderEmailOffer();
      else if (pendingUI && pendingUI.form) renderContactForm(pendingUI.form, pendingUI.errors || undefined);
      else if (pendingUI && pendingUI.chips) renderChips(pendingUI.chips);
    } finally {
      restoring = false;
    }
  }

  // --- Owner transcript copy ------------------------------------------------
  // The backend only e-mails the owner when a quote is FINISHED. Most visitors
  // stop before that, so we also push the whole conversation to the owner when
  // it ends WITHOUT a quote: chat closed, page closed/hidden, or 3 minutes idle.
  // A chip click is an ordinary user message, so a click-only conversation is
  // captured exactly like a typed one.
  const TRANSCRIPT_IDLE_MS = 3 * 60 * 1000; // "they've stopped answering"
  const TRANSCRIPT_CLOSE_MS = 20 * 1000;    // grace period after closing the chat
  const TRANSCRIPT_MAX_SENDS = 3;           // cap so one visitor can't spam the inbox
  let sessionId = newSessionId();
  let transcriptSends = 0;
  let transcriptSentAt = 0; // conversationHistory.length at the last copy sent
  let idleTimer = null, closeTimer = null;

  function newSessionId() {
    try { if (window.crypto && crypto.randomUUID) return crypto.randomUUID().slice(0, 8); } catch (e) {}
    return Math.random().toString(36).slice(2, 10);
  }

  // Send the owner everything said so far. Safe to call repeatedly - it skips
  // when there's nothing new, when the quote already went out (that e-mail
  // carries its own transcript), or when the visitor never actually answered.
  function flushTranscript(reason) {
    if (quoteDone) return;
    if (transcriptSends >= TRANSCRIPT_MAX_SENDS) return;
    // 1 user message = the hidden kickoff line only, i.e. they opened the chat
    // and did nothing. From one real answer (typed OR clicked) upwards, send it.
    const userTurns = conversationHistory.filter((m) => m.role === "user").length;
    if (userTurns < 2) return;
    if (conversationHistory.length <= transcriptSentAt) return;

    const payload = JSON.stringify({
      action: "transcript",
      history: conversationHistory.slice(-40), // backend caps history at 40 msgs
      state: convState,
      lang: LANG,
      sessionId: sessionId,
      pageUrl: location.href,
      reason: reason || "",
      update: transcriptSends > 0,
    });
    transcriptSends++;
    transcriptSentAt = conversationHistory.length;

    // sendBeacon is the only thing that reliably survives the page closing.
    // text/plain keeps it a "simple" request so it never needs a CORS preflight
    // (a beacon can't do one) - the backend parses a string body as JSON for
    // exactly this reason. fetch+keepalive is the fallback.
    try {
      if (navigator.sendBeacon) {
        const blob = new Blob([payload], { type: "text/plain;charset=UTF-8" });
        if (navigator.sendBeacon(apiUrl, blob)) return;
      }
    } catch (e) {}
    try {
      fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    } catch (e) {}
  }

  function armIdleFlush() {
    if (idleTimer) clearTimeout(idleTimer);
    idleTimer = setTimeout(() => flushTranscript("3 perc tétlenség"), TRANSCRIPT_IDLE_MS);
  }

  // Leaving the page is final - send immediately, no grace period.
  function watchPageExit() {
    window.addEventListener("pagehide", () => { trackLeave(); flushTranscript("oldal elhagyva"); });
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") { trackLeave(); flushTranscript("lap háttérbe került"); }
      else leftSent = false; // came back: allow a fresh snapshot next time
    });
  }

  // Rotating teaser questions shown in the always-on bubble next to the launcher.
  // Varied angles (price, speed, specific trades, CTA) so it stays interesting
  // and invites a click. The actual text comes from STRINGS[LANG].teasers.
  const TEASER_ROTATE_MS = 9000; // how long each question stays before swapping
  const TEASER_DISMISS_KEY = "nmbau_teaser_dismissed";
  let teaserIdx = Math.floor(Math.random() * curTeasers().length); // start varied
  let teaserTimer = null;       // rotation interval
  // Once the user closes the bubble with ×, it stays gone - remembered across
  // page loads/visits via localStorage (falls back to in-memory if unavailable).
  let teaserDismissed = false;
  try { teaserDismissed = localStorage.getItem(TEASER_DISMISS_KEY) === "1"; } catch (e) {}

  // --- Inline SVG icons (no emojis used as UI icons) ---
  const ICON = {
    chat: '<svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"/></svg>',
    phone: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/></svg>',
    send: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>',
    mail: '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 5L2 7"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
  };

  function logoSrc() {
    return assetsUrl ? `${assetsUrl}/logo.png` : "logo.png";
  }

  // Inject the widget stylesheet so it works on any site it's embedded on,
  // not just the demo page.
  function injectStyles() {
    if (document.getElementById("faq-agent-styles")) return;
    const link = document.createElement("link");
    link.id = "faq-agent-styles";
    link.rel = "stylesheet";
    link.href = assetsUrl ? `${assetsUrl}/style.css` : "style.css";
    document.head.appendChild(link);
  }

  function createContainer() {
    container = document.createElement("div");
    container.id = "faq-agent-container";
    document.body.appendChild(container);
  }

  function createLauncher() {
    if (!container) createContainer();

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "faq-chat-launcher";
    btn.setAttribute("aria-label", t().launcherAria);
    btn.innerHTML = `<span class="faq-launcher-ring" aria-hidden="true"></span>${ICON.chat}<span class="faq-launcher-dot" aria-hidden="true"></span>`;
    btn.onclick = toggleChat;
    container.appendChild(btn);

    const tooltip = document.createElement("div");
    tooltip.className = "faq-chat-tooltip";
    tooltip.setAttribute("role", "button");
    tooltip.setAttribute("tabindex", "0");
    tooltip.innerHTML = `<span class="faq-tooltip-text">${curTeasers()[teaserIdx % curTeasers().length]}</span>`;

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "faq-tooltip-close";
    closeBtn.setAttribute("aria-label", t().bubbleClose);
    closeBtn.innerHTML = '<svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><line x1="5" y1="5" x2="19" y2="19"/><line x1="19" y1="5" x2="5" y2="19"/></svg>';
    closeBtn.onclick = (e) => {
      e.stopPropagation();
      teaserDismissed = true; // user explicitly closed it → stay gone for good
      try { localStorage.setItem(TEASER_DISMISS_KEY, "1"); } catch (err) {}
      hideTeaser();
    };

    tooltip.appendChild(closeBtn);
    const openFromTooltip = () => {
      hideTeaser();
      if (!chatOpen) toggleChat();
    };
    tooltip.onclick = openFromTooltip;
    tooltip.onkeydown = (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openFromTooltip(); } };

    container.appendChild(tooltip);
    // Show shortly after load, then keep rotating through the varied questions.
    setTimeout(() => showTeaser(), 1600);
  }

  function teaserEl() { return document.querySelector(".faq-chat-tooltip"); }

  // Fade the current question out, swap in the next one, give a tiny attention
  // bounce. Keeps the bubble feeling alive so people notice and click.
  function rotateTeaser() {
    const tip = teaserEl();
    if (!tip || !tip.classList.contains("show")) return;
    const textEl = tip.querySelector(".faq-tooltip-text");
    if (!textEl) return;
    tip.classList.add("swapping");
    setTimeout(() => {
      teaserIdx = (teaserIdx + 1) % curTeasers().length;
      textEl.textContent = curTeasers()[teaserIdx];
      tip.classList.remove("swapping");
      tip.classList.add("attention");
      setTimeout(() => tip.classList.remove("attention"), 650);
    }, 260);
  }

  function showTeaser() {
    if (teaserDismissed || chatOpen) return;
    const tip = teaserEl();
    if (!tip) return;
    tip.classList.remove("hidden");
    // reflow so the entrance transition replays after being hidden
    void tip.offsetWidth;
    tip.classList.add("show");
    if (!teaserTimer) teaserTimer = setInterval(rotateTeaser, TEASER_ROTATE_MS);
  }

  function hideTeaser() {
    const tip = teaserEl();
    if (teaserTimer) { clearInterval(teaserTimer); teaserTimer = null; }
    if (!tip) return;
    tip.classList.remove("show");
    setTimeout(() => tip.classList.add("hidden"), 300);
  }

  // silent: reopening a chat that was open before a page reload - not a new
  // open by the visitor, so it isn't tracked as one.
  function toggleChat(silent) {
    const launcher = document.querySelector(".faq-chat-launcher");

    if (chatOpen) {
      // Close: animate, then HIDE (keep in DOM so the conversation persists).
      const w = chatWindow;
      w.classList.add("closing");
      setTimeout(() => {
        if (w) { w.style.display = "none"; w.classList.remove("closing"); }
      }, 180);
      chatOpen = false;
      if (launcher) launcher.classList.remove("active");
      track("chat_closed", funnelSnapshot());
      // Closing usually means "I'm done" - send the owner the conversation after
      // a short grace period, cancelled below if they reopen it.
      if (closeTimer) clearTimeout(closeTimer);
      closeTimer = setTimeout(() => flushTranscript("csevegés bezárva"), TRANSCRIPT_CLOSE_MS);
      // Bring the rotating teaser back so the launcher never sits there silent.
      setTimeout(() => showTeaser(), 400);
    } else {
      hideTeaser();
      if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; } // they came back
      if (!chatWindow) {
        openChat(); // build once (also fires the greeting + first question)
      } else {
        // Re-show the existing window with its messages intact.
        chatWindow.style.display = "flex";
        chatWindow.style.animation = "none";
        void chatWindow.offsetWidth; // force reflow so the open animation replays
        chatWindow.style.animation = "";
        scrollToBottom();
        setTimeout(() => inputElement && inputElement.focus(), 120);
      }
      chatOpen = true;
      if (launcher) launcher.classList.add("active");
      if (silent !== true) track("chat_opened");
    }
    saveSession();
  }

  function openChat() {
    chatWindow = document.createElement("div");
    chatWindow.className = "faq-chat-window";
    chatWindow.setAttribute("role", "dialog");
    chatWindow.setAttribute("aria-label", t().dialogAria);

    // ---- Header ----
    const header = document.createElement("div");
    header.className = "faq-chat-header";

    const logo = document.createElement("img");
    logo.src = logoSrc();
    logo.alt = BRAND;
    logo.className = "faq-header-logo";

    const textBlock = document.createElement("div");
    textBlock.className = "faq-header-text";
    textBlock.innerHTML =
      `<span class="faq-header-title">${BRAND}</span>` +
      `<span class="faq-header-status"><span class="faq-status-dot" aria-hidden="true"></span>${t().status}</span>`;

    const actions = document.createElement("div");
    actions.className = "faq-header-actions";

    const phone = document.createElement("a");
    phone.className = "faq-header-phone";
    phone.href = `tel:${PHONE.replace(/\s/g, "")}`;
    phone.setAttribute("aria-label", `${t().callAria}: ${PHONE}`);
    phone.innerHTML = `${ICON.phone}<span>${PHONE}</span>`;

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "faq-header-close";
    closeBtn.setAttribute("aria-label", t().chatClose);
    closeBtn.innerHTML = ICON.close;
    closeBtn.onclick = toggleChat;

    actions.appendChild(phone);
    actions.appendChild(closeBtn);

    header.appendChild(logo);
    header.appendChild(textBlock);
    header.appendChild(actions);

    // ---- Concept/demo disclaimer (always visible - this is NOT a final quote) ----
    const conceptBanner = document.createElement("div");
    conceptBanner.className = "faq-concept-banner";
    conceptBanner.textContent = t().conceptNotice;

    // ---- Progress bar (how far through the questions) ----
    const progress = document.createElement("div");
    progress.className = "faq-progress";
    progress.innerHTML =
      '<div class="faq-progress-track"><div class="faq-progress-fill"></div></div>' +
      '<span class="faq-progress-label"></span>';
    progressBarEl = progress;
    progressFillEl = progress.querySelector(".faq-progress-fill");
    progressLabelEl = progress.querySelector(".faq-progress-label");

    // ---- Live estimate banner (shown once there's enough to estimate) ----
    estimateBarEl = document.createElement("div");
    estimateBarEl.className = "faq-estimate";
    estimateBarEl.style.cssText =
      "display:none;align-items:center;justify-content:space-between;gap:8px;" +
      "padding:10px 14px;background:#1C1917;color:#fff;border-bottom:2px solid #B8860B;" +
      "font-family:inherit;";
    estimateBarEl.innerHTML =
      `<span style="font-size:12px;color:#D6D3D1">${t().estLabel}</span>` +
      '<span class="faq-estimate-val" style="font-size:15px;font-weight:700;color:#fff"></span>' +
      '<span class="faq-estimate-note" style="font-size:10px;color:#A8A29E;text-align:right;flex:0 0 auto"></span>';

    // ---- Messages ----
    messagesContainer = document.createElement("div");
    messagesContainer.className = "faq-chat-messages";
    messagesContainer.setAttribute("role", "log");
    messagesContainer.setAttribute("aria-live", "polite");

    // ---- Input ----
    const inputBar = document.createElement("form");
    inputBar.className = "faq-chat-input";
    inputBar.onsubmit = (e) => { e.preventDefault(); sendMessage(); };

    inputElement = document.createElement("input");
    inputElement.type = "text";
    inputElement.className = "faq-input-field";
    inputElement.setAttribute("aria-label", t().inputAria);
    inputElement.placeholder = t().placeholder;
    inputElement.autocomplete = "off";

    const sendBtn = document.createElement("button");
    sendBtn.type = "submit";
    sendBtn.className = "faq-send-btn";
    sendBtn.setAttribute("aria-label", t().sendAria);
    sendBtn.innerHTML = ICON.send;

    // ---- Question hint bar ----
    const hintBar = document.createElement("div");
    hintBar.className = "faq-question-hint";
    hintBar.textContent = t().questionHint;

    inputBar.appendChild(inputElement);
    inputBar.appendChild(sendBtn);

    chatWindow.appendChild(header);
    chatWindow.appendChild(conceptBanner);
    chatWindow.appendChild(progress);
    chatWindow.appendChild(estimateBarEl);
    chatWindow.appendChild(messagesContainer);
    chatWindow.appendChild(hintBar);
    chatWindow.appendChild(inputBar);

    container.appendChild(chatWindow);
    setTimeout(() => inputElement && inputElement.focus(), 150);

    if (!started) {
      started = true;
      track("quote_started");
      addMessage("bot", t().greeting);
      // Show clickable example questions so visitors immediately see they can ask anything
      if (t().exampleQuestions) {
        const exWrap = document.createElement("div");
        exWrap.className = "faq-chips faq-example-questions";
        t().exampleQuestions.forEach((q) => {
          const chip = makeChip(q);
          chip.onclick = () => { exWrap.remove(); sendMessage(q); };
          exWrap.appendChild(chip);
        });
        messagesContainer.appendChild(exWrap);
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
      }
      sendMessage(t().kickoff, true);
    } else if (savedSession) {
      savedSession = null;
      replaySession();
    }
  }

  function renderMarkdown(text) {
    const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    // Only allow safe URL schemes in links - blocks javascript:/data: injection
    // even if a customer's own echoed text contains link markup.
    const safeUrl = (u) => (/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(u) ? u : "#");
    const inline = (s) =>
      esc(s)
        .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (m, label, url) =>
          `<a href="${safeUrl(url.trim())}" target="_blank" rel="noopener noreferrer">${label}</a>`)
        .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");

    // Build clean block elements (bullets, headers, paragraphs) for readability.
    let html = "";
    for (const raw of text.split("\n")) {
      const line = raw.trim();
      if (line === "") { html += '<div class="faq-sp"></div>'; continue; }
      if (line.startsWith("•")) { html += '<div class="faq-li">' + inline(line.replace(/^•\s*/, "")) + "</div>"; continue; }
      if (/^\*\*.*\*\*:?$/.test(line)) { html += '<div class="faq-h">' + inline(line) + "</div>"; continue; }
      html += '<div class="faq-p">' + inline(line) + "</div>";
    }
    return html;
  }


  // --- Contact form --------------------------------------------------------
  // The tail of the flow is admin, not consultation: name, location, e-mail,
  // phone and an optional budget. Asking them one bubble at a time is four
  // extra round trips and reads like an interrogation, so the backend hands
  // over a form and the customer fills it in one go. The quote renders straight
  // after, because budget travels with it.
  let formEl = null;

  function clearContactForm() {
    if (formEl) { formEl.remove(); formEl = null; }
  }

  function renderContactForm(form, errors) {
    clearChips();
    clearContactForm();
    if (!errors && !restoring) track("contact_form_shown", funnelSnapshot());
    pendingUI = { form: form, errors: errors || null };
    saveSession();

    const wrap = document.createElement("form");
    wrap.className = "faq-form";
    wrap.noValidate = true;

    if (form.title) {
      const h = document.createElement("div");
      h.className = "faq-form-title";
      h.textContent = form.title;
      wrap.appendChild(h);
    }

    const inputs = {};
    (form.fields || []).forEach((f) => {
      // A line above a group of fields, e.g. "phone OR e-mail, at least one".
      if (f.hint) {
        const hint = document.createElement("div");
        hint.className = "faq-form-hint";
        hint.textContent = f.hint;
        wrap.appendChild(hint);
      }
      const row = document.createElement("label");
      row.className = "faq-form-row";

      const lab = document.createElement("span");
      lab.className = "faq-form-label";
      lab.textContent = f.label;
      row.appendChild(lab);

      const input = document.createElement("input");
      input.type = f.type || "text";
      input.className = "faq-form-input ph-no-capture"; // never record PII in replay
      input.placeholder = f.placeholder || "";
      input.value = f.value || "";
      if (f.autocomplete) input.autocomplete = f.autocomplete;
      // inputmode gets the right phone keypad on mobile without a type change
      if (f.key === "phone") input.inputMode = "tel";
      row.appendChild(input);

      const err = document.createElement("span");
      err.className = "faq-form-err";
      row.appendChild(err);

      inputs[f.key] = { input: input, err: err, row: row };
      wrap.appendChild(row);
    });

    // Budget: a select, so it takes one tap. Required like every other field,
    // so it also gets an error slot the server can mark.
    let budgetSel = null;
    if (form.budget && form.budget.options && form.budget.options.length) {
      const row = document.createElement("label");
      row.className = "faq-form-row";
      const lab = document.createElement("span");
      lab.className = "faq-form-label";
      lab.textContent = form.budget.label;
      row.appendChild(lab);
      budgetSel = document.createElement("select");
      budgetSel.className = "faq-form-input ph-no-capture";
      const blank = document.createElement("option");
      blank.value = "";
      blank.textContent = "-";
      budgetSel.appendChild(blank);
      form.budget.options.forEach((o) => {
        const opt = document.createElement("option");
        opt.value = o;
        opt.textContent = o;
        if (form.budget.value === o) opt.selected = true;
        budgetSel.appendChild(opt);
      });
      row.appendChild(budgetSel);

      const bErr = document.createElement("span");
      bErr.className = "faq-form-err";
      row.appendChild(bErr);

      inputs[form.budget.key || "budget"] = { input: budgetSel, err: bErr, row: row };
      wrap.appendChild(row);
    }

    const btn = document.createElement("button");
    btn.type = "submit";
    btn.className = "faq-form-submit";
    btn.textContent = form.submit || "OK";
    wrap.appendChild(btn);

    if (form.why) {
      const why = document.createElement("div");
      why.className = "faq-form-why";
      why.textContent = form.why;
      wrap.appendChild(why);
    }

    // Mark whatever the server rejected, and put the cursor in the first one.
    if (errors) {
      let focused = false;
      Object.keys(errors).forEach((k) => {
        const f = inputs[k];
        if (!f) return;
        f.row.classList.add("faq-form-row--bad");
        f.err.textContent = errors[k].replace(/\*\*/g, "");
        if (!focused) { try { f.input.focus(); } catch (e) {} focused = true; }
      });
    }

    wrap.onsubmit = (e) => {
      e.preventDefault();
      if (sending) return;
      const values = {};
      Object.keys(inputs).forEach((k) => { values[k] = String(inputs[k].input.value || "").trim(); });
      submitContactForm(values, form);
    };

    messagesContainer.appendChild(wrap);
    formEl = wrap;
    scrollToBottom();
    try { const first = wrap.querySelector("input"); if (first && !errors) first.focus(); } catch (e) {}
  }

  // Send the whole form in one request. On rejection the form comes back with
  // the bad fields marked; on success the reply (normally the quote) renders.
  async function submitContactForm(values, form) {
    if (sending) return;
    sending = true;

    // What they typed, echoed back as their own message once it is ACCEPTED.
    // A rejected submission must leave no trace: the form simply comes back with
    // the bad fields marked, so a typo does not litter the transcript (and the
    // owner's copy of it) with a half-wrong set of contact details.
    const shown = (form.fields || [])
      .map((f) => values[f.key])
      .filter(Boolean)
      .join(" · ");
    let prevFormState = {};
    try { prevFormState = Object.assign({}, convState); } catch (e) {}
    clearContactForm();
    addThinking();

    try {
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contact: values, history: conversationHistory, state: convState, lang: LANG }),
      });
      removeThinking();
      if (!res.ok) { track("widget_error", { kind: "http", status: res.status, after_field: lastField }); addMessage("bot", t().errGeneric); sending = false; return; }
      const data = await res.json();
      adoptReplyLang(data.lang);
      if (data.state && typeof data.state === "object") convState = data.state;
      if (typeof data.progress === "number" && typeof data.progressTotal === "number") {
        updateProgress(data.progress, data.progressTotal);
        lastProgress = data.progress;
        lastProgressTotal = data.progressTotal;
      }
      if ("estimate" in data) updateEstimate(data.estimate);

      // Rejected: put the form back with the offending fields marked, and leave
      // the conversation itself untouched.
      if (data.formErrors && data.form) {
        track("contact_form_invalid", { fields: Object.keys(data.formErrors || {}) });
        renderContactForm(data.form, data.formErrors);
        sending = false;
        return;
      }

      // The form fills several fields at once (name, e-mail, phone...): log each
      // one, so "where they stopped" moves past the contact step. Names only.
      try {
        newlyFilled(prevFormState).forEach((field) => {
          filledFields.push(field);
          lastField = field;
          track("question_answered", { field, step: filledFields.length, answered: lastProgress, total: lastProgressTotal, via: "form" });
        });
      } catch (e) {}
      track("contact_form_submitted", funnelSnapshot());
      // Tell the host page a lead came in (contact details accepted), once per
      // page, so it can count it as a Google Ads conversion. No contact data in it.
      if (!window.__faqLeadSignalled) {
        window.__faqLeadSignalled = true;
        try { window.dispatchEvent(new CustomEvent("faq-widget:lead", { detail: { client: CLIENT_ID } })); } catch (e) {}
      }
      // Accepted - now it is worth showing.
      if (shown) {
        addMessage("user", shown);
        conversationHistory.push({ role: "user", content: shown, via: "form" });
      }

      if (data.lead && !quoteDone) {
        quoteDone = true;
        const st = data.lead.sel || {}, q = data.lead.quote || {};
        track("quote_completed", {
          project_type: st.projectType, size: st.size, tier: st.tier,
          quote_low: q.low, quote_high: q.high, fields_answered: filledFields.length, turns,
          starting_price: !!(data.estimate && data.estimate.floor),
        });
      }

      const parts = String(data.answer || "").split("[[SPLIT]]").map((x) => x.trim()).filter(Boolean);
      parts.forEach((x) => addMessage("bot", x));
      if (parts.length) conversationHistory.push({ role: "assistant", content: parts.join("\n\n") });

      if (data.emailOffer && data.lead) { lastLead = data.lead; renderEmailOffer(); }
      else if (data.form) renderContactForm(data.form, data.formErrors);
      else renderChips(data.chips);
      armIdleFlush();
    } catch (err) {
      console.error(err);
      removeThinking();
      addMessage("bot", t().errConnect);
    } finally {
      sending = false;
      saveSession();
    }
  }

  function clearChips() {
    messagesContainer.querySelectorAll(".faq-chips").forEach((c) => c.remove());
  }

  function makeChip(label) {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "faq-chip";
    chip.textContent = label;
    return chip;
  }

  function renderChips(chips) {
    clearChips();
    pendingUI = chips && chips.length ? { chips: chips } : null;
    saveSession();
    if (!chips || !chips.length) return;
    const wrap = document.createElement("div");
    wrap.className = "faq-chips";
    chips.forEach((label) => {
      const chip = makeChip(label);
      chip.onclick = () => { clearChips(); sendMessage(label); };
      wrap.appendChild(chip);
    });
    messagesContainer.appendChild(wrap);
    scrollToBottom();
  }

  // After the quote is shown, offer to e-mail it to the customer.
  function renderEmailOffer() {
    clearChips();
    pendingUI = { email: true };
    saveSession();
    const wrap = document.createElement("div");
    wrap.className = "faq-chips";

    const yes = document.createElement("button");
    yes.type = "button";
    yes.className = "faq-chip faq-chip-primary";
    yes.innerHTML = `${ICON.mail}<span>${t().emailYes}</span>`;
    yes.onclick = () => { clearChips(); pendingUI = null; saveSession(); track("email_requested"); requestEmail(); };

    const no = makeChip(t().emailNo);
    no.onclick = () => {
      clearChips();
      pendingUI = null;
      track("email_declined");
      addMessage("bot", t().declineMsg);
    };

    wrap.appendChild(yes);
    wrap.appendChild(no);
    messagesContainer.appendChild(wrap);
    scrollToBottom();
  }

  async function requestEmail() {
    if (sending || !lastLead) return;
    sending = true;
    addThinking();
    try {
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "email_customer", lead: lastLead, lang: LANG }),
      });
      removeThinking();
      const data = await res.json();
      addMessage("bot", data.answer || t().emailSent);
    } catch (e) {
      removeThinking();
      addMessage("bot", t().emailFail);
    } finally {
      sending = false;
    }
  }

  function scrollToBottom() {
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  function addMessage(sender, text) {
    const msg = document.createElement("div");
    msg.className = "faq-msg " + sender;

    if (sender === "bot") {
      const avatar = document.createElement("img");
      avatar.className = "faq-avatar";
      avatar.src = logoSrc();
      avatar.alt = "";
      avatar.setAttribute("aria-hidden", "true");
      msg.appendChild(avatar);
    }

    const bubble = document.createElement("div");
    bubble.className = "faq-bubble";
    if (sender === "bot") bubble.innerHTML = renderMarkdown(text);
    else { bubble.textContent = text; bubble.classList.add("ph-no-capture"); } // mask customer text in replay

    msg.appendChild(bubble);
    messagesContainer.appendChild(msg);
    scrollToBottom();
    if (!restoring) { viewLog.push([sender, text]); saveSession(); }
    return msg;
  }

  function addThinking() {
    const msg = document.createElement("div");
    msg.className = "faq-msg bot";
    msg.innerHTML =
      `<img class="faq-avatar" src="${logoSrc()}" alt="" aria-hidden="true">` +
      `<div class="faq-bubble faq-typing"><span></span><span></span><span></span></div>`;
    messagesContainer.appendChild(msg);
    scrollToBottom();
    thinkingEl = msg;
  }

  function removeThinking() {
    if (thinkingEl) { thinkingEl.remove(); thinkingEl = null; }
  }

  // Money formatter matching the backend (e.g. "7 800 000 Ft").
  function fmtHuf(n) {
    return Math.round(n).toLocaleString("hu-HU") + " Ft";
  }

  // Friendlier range: big sums in "millió Ft" (e.g. "5,3 – 6,6 millió Ft"),
  // smaller ones in full forints. Much more scannable than 8-digit numbers.
  // The backend decides the currency from the conversation language (Hungarian
  // = Ft off the Hungarian price list, English/German = EUR off the Austrian
  // one) and stamps it on the estimate, so the banner just follows.
  function fmtRange(low, high, cur) {
    if (cur === "eur") {
      const e = (n) => Math.round(n).toLocaleString("de-AT");
      return `${e(low)} – ${e(high)} EUR`;
    }
    if (high >= 1000000) {
      const m = (n) => (Math.round(n / 100000) / 10).toLocaleString("hu-HU", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
      return `${m(low)} – ${m(high)} ${t().million}`;
    }
    return `${fmtHuf(low)} – ${fmtHuf(high)}`;
  }

  // One amount, in the same style as fmtRange.
  function fmtAmount(n, cur) {
    if (cur === "eur") return `${Math.round(n).toLocaleString("de-AT")} EUR`;
    if (n >= 1000000) {
      return `${(Math.round(n / 100000) / 10).toLocaleString("hu-HU", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${t().million}`;
    }
    return fmtHuf(n);
  }

  // Banner value + note. floor = the customer answered "Nem tudom" somewhere,
  // so the finished quote is a starting price, not a range.
  function estimateText(est) {
    if (est.floor) return t().fromPrice(fmtAmount(est.low, est.currency));
    return t().approx + " " + fmtRange(est.low, est.high, est.currency);
  }
  function estimateNote(est) {
    return est.floor ? t().estFloor : est.partial ? t().estPartial : t().estFinal;
  }

  let lastEstimateText = null; // so we only pulse when the value actually changes
  let lastEstimate = null;     // kept so the bar can be redrawn in another language

  // Update the live "Becsült ár" banner from the backend's running estimate.
  // partial = still refining (wider range); false = final, locked-in range.
  function updateEstimate(est) {
    if (!estimateBarEl) return;
    if (!est || est.low == null || est.high == null) { estimateBarEl.style.display = "none"; lastEstimateText = null; lastEstimate = null; return; }
    lastEstimate = est;
    const wasVisible = estimateBarEl.style.display !== "none";
    estimateBarEl.style.display = "flex";
    const val = estimateBarEl.querySelector(".faq-estimate-val");
    const note = estimateBarEl.querySelector(".faq-estimate-note");
    const text = estimateText(est);
    if (val) val.textContent = text;
    if (note) note.textContent = estimateNote(est);
    // Pulse the banner when the number changes (and it was already on screen) so
    // people SEE it move/tighten - the main reason they keep answering.
    if (wasVisible && text !== lastEstimateText) {
      estimateBarEl.classList.remove("faq-estimate--pulse");
      void estimateBarEl.offsetWidth; // restart the animation
      estimateBarEl.classList.add("faq-estimate--pulse");
      setTimeout(() => estimateBarEl && estimateBarEl.classList.remove("faq-estimate--pulse"), 650);
    }
    lastEstimateText = text;
  }

  // Update the progress bar from the backend's answered/total counts.
  function updateProgress(done, total) {
    if (!progressFillEl || !total) return;
    const pct = Math.max(0, Math.min(100, Math.round((done / total) * 100)));
    progressFillEl.style.width = pct + "%";
    if (progressLabelEl) progressLabelEl.textContent = pct + "%";
    if (progressBarEl) {
      progressBarEl.classList.add("visible");
      progressBarEl.classList.toggle("complete", done >= total);
    }
  }

  // text: message to send. hidden: don't show as a user bubble (the kickoff).
  // opts.replay: re-sending a message a page reload cut off - it was already
  // counted, so it isn't counted again; opts.via keeps how it was first given.
  async function sendMessage(presetText, hidden, opts) {
    opts = opts || {};
    if (sending) return;
    const text = (presetText !== undefined ? presetText : (inputElement.value || "")).trim();
    if (!text) return;

    clearChips();
    if (!hidden) addMessage("user", text);
    if (presetText === undefined) inputElement.value = "";
    sending = true;

    // `via` records HOW they answered: typed into the box, or a quick-answer
    // chip. The owner reads typed answers to see what the bot misunderstood.
    // The hidden kickoff is neither, so it carries no `via`.
    const entry = { role: "user", content: text };
    if (!hidden) entry.via = opts.via || (presetText === undefined ? "typed" : "chip");
    conversationHistory.push(entry);
    saveSession(); // so a reload mid-request knows this message is unanswered
    if (!hidden && !opts.replay) { turns++; track("message_sent", { via: entry.via, after_field: lastField }); }
    let prevState = {};
    try { prevState = Object.assign({}, convState); } catch (e) {}
    addThinking();

    try {
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: text, history: conversationHistory, state: convState, lang: LANG }),
      });

      removeThinking();

      if (!res.ok) {
        track("widget_error", { kind: "http", status: res.status, after_field: lastField });
        addMessage("bot", t().errGeneric);
        sending = false;
        return;
      }

      const data = await res.json();
      // The backend answers in whatever language the customer is writing in;
      // follow it so the widget's own strings match the reply.
      adoptReplyLang(data.lang);
      if (data.state && typeof data.state === "object") convState = data.state;
      if (typeof data.progress === "number" && typeof data.progressTotal === "number") {
        updateProgress(data.progress, data.progressTotal);
        // Tag every event from here on with the chosen project type, so the
        // whole dashboard can be sliced by flat / bath / kitchen / etc.
        if (convState && convState.projectType && window.posthog) {
          try { window.posthog.register({ project_type: convState.projectType }); } catch (e) {}
        }
        // One event per answered question -> "how many questions they answer",
        // and the last value reached drives the drop-off funnel. No PII: we send
        // counts and the field just answered, never the typed text.
        lastProgress = data.progress;
        lastProgressTotal = data.progressTotal;
      }
      if (!hidden) try {
        const fresh = newlyFilled(prevState);
        fresh.forEach((field) => {
          filledFields.push(field);
          lastField = field;
          track("question_answered", {
            field,
            step: filledFields.length,
            answered: lastProgress,
            total: lastProgressTotal,
            project_type: convState && convState.projectType,
          });
        });
        if (!fresh.length && !data.lead) track("message_unmatched", { after_field: lastField, answered: lastProgress });
      } catch (e) {} // analytics only - never interrupts the quote
      if ("estimate" in data) updateEstimate(data.estimate);

      // Completion: backend returns `lead` only when the quote is ready. Send
      // ONLY non-personal fields (project / size / tier / price range).
      if (data.lead && !quoteDone) {
        quoteDone = true;
        const s = data.lead.sel || {}, q = data.lead.quote || {};
        track("quote_completed", {
          project_type: s.projectType,
          size: s.size,
          tier: s.tier,
          quote_low: q.low,
          quote_high: q.high,
          fields_answered: filledFields.length,
          turns,
          starting_price: !!(data.estimate && data.estimate.floor),
        });
      }
      const botResponse = data.answer || "Elnézést, nem találtam választ.";
      // A response may contain [[SPLIT]] markers → render as separate bubbles
      // for readability (e.g. the final quote: price / note / recap).
      const parts = botResponse.split("[[SPLIT]]").map(s => s.trim()).filter(Boolean);
      parts.forEach(p => addMessage("bot", p));
      conversationHistory.push({ role: "assistant", content: parts.join("\n\n") });

      if (data.emailOffer && data.lead) {
        lastLead = data.lead;
        renderEmailOffer();
      } else if (data.form) {
        renderContactForm(data.form);
      } else {
        renderChips(data.chips);
      }
      // Restart the "they stopped answering" clock after every exchange.
      armIdleFlush();
    } catch (err) {
      console.error(err);
      removeThinking();
      addMessage("bot", t().errConnect);
    } finally {
      sending = false;
      saveSession();
    }
  }

  // Animation for the live estimate banner (kept inline so it works on any host
  // page regardless of the external stylesheet).
  function injectEstimateStyles() {
    if (document.getElementById("faq-estimate-anim")) return;
    const s = document.createElement("style");
    s.id = "faq-estimate-anim";
    s.textContent =
      ".faq-estimate{transition:background-color .4s ease}" +
      ".faq-estimate .faq-estimate-val{display:inline-block;transition:transform .25s ease}" +
      ".faq-estimate--pulse{animation:faqEstFlash .65s ease}" +
      ".faq-estimate--pulse .faq-estimate-val{animation:faqEstPop .5s ease}" +
      "@keyframes faqEstFlash{0%,55%{background:#3d320c}100%{background:#1C1917}}" +
      "@keyframes faqEstPop{0%{transform:scale(1)}40%{transform:scale(1.13)}100%{transform:scale(1)}}";
    document.head.appendChild(s);
  }

  // Wipe the running conversation and tear down the chat window so it rebuilds
  // fresh. Already-rendered bubbles are in the OLD language and can't be
  // retranslated in place - the only correct fix on a language switch is to
  // start the conversation over in the new language.
  function resetConversation() {
    const wasOpen = chatOpen;
    // A language switch throws the conversation away - send it to the owner
    // first, otherwise everything the visitor already said is lost.
    flushTranscript("nyelvváltás");
    if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; }
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
    clearSession();
    viewLog = [];
    pendingUI = null;
    savedSession = null;
    sessionId = newSessionId();
    transcriptSends = 0;
    transcriptSentAt = 0;
    conversationHistory = [];
    convState = {};
    formEl = null;
    started = false;
    lastLead = null;
    quoteDone = false;
    lastProgress = 0;
    lastProgressTotal = 0;
    lastEstimateText = null;
    lastEstimate = null;
    sending = false;
    thinkingEl = null;
    if (chatWindow) chatWindow.remove();
    chatWindow = null;
    messagesContainer = null;
    inputElement = null;
    progressFillEl = null;
    progressLabelEl = null;
    progressBarEl = null;
    estimateBarEl = null;
    chatOpen = false;
    const launcher = document.querySelector(".faq-chat-launcher");
    if (launcher) launcher.classList.remove("active");
    // If it was open, reopen it now so the user immediately sees the greeting +
    // first question in the new language. If it was closed, the next open builds
    // it fresh anyway.
    if (wasOpen) toggleChat();
  }

  // Follow a live language switch on the host site. The always-visible launcher
  // bits are updated in place; the conversation itself is reset (and reopened if
  // it was open) so it re-renders entirely in the new language.
  function applyLang() {
    const next = detectLang();
    // Compare against the SITE language, not the conversation language. The
    // <html lang> observer also fires when the attribute is rewritten to the
    // same value, and a conversation that switched to German on its own must
    // not be mistaken for a site switch and thrown away.
    if (next === SITE_LANG) return;
    SITE_LANG = next;
    LANG = next;
    updateLauncherStrings();
    if (chatWindow) resetConversation();
  }

  // Adopt the language the backend decided the conversation is in (it follows
  // what the customer types). Unlike a host-site switch this must NOT reset the
  // conversation - the customer is mid-flow and the backend has already answered
  // in the new language. Only the widget's own strings need re-rendering; the
  // bubbles already on screen stay as they were said.
  function adoptReplyLang(next) {
    if (!next) return;
    next = normLang(next);
    if (next === LANG) return;
    LANG = next;
    updateLauncherStrings();
    updateChromeStrings();
  }

  // Re-label the parts of the open chat window that are drawn once when it is
  // built (header, banners, input, hints). Message bubbles are deliberately left
  // alone: they are a record of what was actually said.
  function updateChromeStrings() {
    if (!chatWindow) return;
    const set = (sel, text) => { const el = chatWindow.querySelector(sel); if (el) el.textContent = text; };
    chatWindow.setAttribute("aria-label", t().dialogAria);
    set(".faq-header-status", t().status);
    set(".faq-concept-banner", t().conceptNotice);
    set(".faq-question-hint", t().questionHint);
    const st = chatWindow.querySelector(".faq-header-status");
    if (st) st.insertAdjacentHTML("afterbegin", '<span class="faq-status-dot" aria-hidden="true"></span>');
    const estLabel = estimateBarEl && estimateBarEl.firstElementChild;
    if (estLabel) estLabel.textContent = t().estLabel;
    if (lastEstimate) {
      const val = chatWindow.querySelector(".faq-estimate-val");
      const note = chatWindow.querySelector(".faq-estimate-note");
      if (val) { lastEstimateText = estimateText(lastEstimate); val.textContent = lastEstimateText; }
      if (note) note.textContent = estimateNote(lastEstimate);
    }
    const closeBtn = chatWindow.querySelector(".faq-header-close");
    if (closeBtn) closeBtn.setAttribute("aria-label", t().chatClose);
    const sendBtn = chatWindow.querySelector(".faq-send-btn");
    if (sendBtn) sendBtn.setAttribute("aria-label", t().sendAria);
    const phoneLink = chatWindow.querySelector(".faq-header-phone");
    if (phoneLink) phoneLink.setAttribute("aria-label", t().callAria + ": " + PHONE);
    if (inputElement) {
      inputElement.placeholder = t().placeholder;
      inputElement.setAttribute("aria-label", t().inputAria);
    }
  }

  function updateLauncherStrings() {
    const launcher = document.querySelector(".faq-chat-launcher");
    if (launcher) launcher.setAttribute("aria-label", t().launcherAria);
    const tipText = document.querySelector(".faq-chat-tooltip .faq-tooltip-text");
    if (tipText) tipText.textContent = curTeasers()[teaserIdx % curTeasers().length];
  }

  // Watch the host site's language signal: <html lang> (set by assets/i18n.js on
  // every HU/EN/DE click) and the localStorage write (covers other tabs).
  function watchSiteLang() {
    try {
      const obs = new MutationObserver(applyLang);
      obs.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    } catch (e) {}
    window.addEventListener("storage", (e) => { if (!e || e.key === "nmlang") applyLang(); });
  }

  function init() {
    initAnalytics();
    injectStyles();
    injectEstimateStyles();
    createLauncher();
    watchSiteLang();
    watchPageExit();
    // A chat from before a reload: restore it, and reopen it if it was open.
    // If it was closed, the next click on the launcher rebuilds it from the save.
    const saved = loadSession();
    if (saved) {
      adoptSession(saved);
      updateLauncherStrings();
      if (saved.open) toggleChat(true);
    }
    // Manual test hook. Have a short conversation (clicking the options is
    // enough), then run NMBAU.sendTranscriptNow() in the browser console - the
    // owner copy goes out straight away instead of waiting for the idle timer.
    window.NMBAU = window.NMBAU || {};
    window.NMBAU.sendTranscriptNow = function () {
      transcriptSends = 0;
      transcriptSentAt = 0;
      flushTranscript("kézi teszt");
      return "Beszélgetés elküldve - nézd meg a postafiókot (a spam mappát is).";
    };
    window.NMBAU.getHistory = function () { return conversationHistory.slice(); };
    // Fires once per page where the widget loads -> "how many people see it".
    track("widget_loaded");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
