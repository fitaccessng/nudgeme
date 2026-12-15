/* Small dependency-free browser SDK. All campaign strings are inserted as text, never parsed as HTML. */
(function () {
  "use strict";
  var script = document.currentScript;
  if (!script) {
    var scripts = document.getElementsByTagName("script");
    script = scripts[scripts.length - 1];
  }
  if (!script || !script.dataset.site || script.dataset.nudgeLoaded) return;
  script.dataset.nudgeLoaded = "true";

  var siteKey = script.dataset.site;
  var apiBase = script.dataset.api || script.src.replace(/\/widget\.js(?:\?.*)?$/, "");
  var analyticsConsent = script.dataset.consent === "granted" || window.nudgeConsent === true;
  var dismissed = Object.create(null);
  var root;
  var activeModal;
  var popupFonts = {
    serif: 'Georgia, "Times New Roman", serif',
    rounded: '"Trebuchet MS", "Arial Rounded MT Bold", sans-serif',
    sans: '"Inter", system-ui, sans-serif',
    mono: '"DM Mono", "Courier New", monospace'
  };

  function request(path, options) {
    var init = options || {};
    init.headers = Object.assign({ "Content-Type": "application/json" }, init.headers || {});
    return fetch(apiBase + path, init).then(function (response) {
      if (!response.ok) throw new Error("Nudge request failed");
      return response.status === 204 ? null : response.json();
    });
  }
  function event(campaign, variant, type) {
    if (!analyticsConsent) return Promise.resolve();
    var payload = { campaignId: campaign.id, type: type, consent: true };
    if (variant && variant.id) payload.variantId = variant.id;
    return request("/api/public/site/" + encodeURIComponent(siteKey) + "/events", {
      method: "POST",
      keepalive: true,
      body: JSON.stringify(payload)
    }).catch(function () {});
  }
  function storageKey(campaign) { return "nudge:" + siteKey + ":" + campaign.id; }
  function hasFrequencyBlock(campaign) {
    if (campaign.config.frequency === "always") return false;
    try {
      var store = campaign.config.frequency === "daily" ? window.localStorage : window.sessionStorage;
      var raw = store.getItem(storageKey(campaign));
      if (!raw) return false;
      var last = Number(raw);
      return campaign.config.frequency === "session" || Date.now() - last < 86400000;
    } catch (_) { return !!dismissed[campaign.id]; }
  }
  function markShown(campaign) {
    dismissed[campaign.id] = true;
    try {
      var store = campaign.config.frequency === "daily" ? window.localStorage : window.sessionStorage;
      store.setItem(storageKey(campaign), String(Date.now()));
    } catch (_) { /* storage may be disabled */ }
  }
  function deviceName() {
    var width = window.innerWidth || 1024;
    if (/iPad|Tablet/i.test(navigator.userAgent) || (width >= 768 && width <= 1024 && /Mobi/i.test(navigator.userAgent))) return "tablet";
    return /Mobi|Android/i.test(navigator.userAgent) || width < 768 ? "mobile" : "desktop";
  }
  function pathMatches(path, rules) {
    if (!rules || !rules.length) return false;
    return rules.some(function (rule) {
      if (rule.endsWith("*")) return path.indexOf(rule.slice(0, -1)) === 0;
      return path === rule || path.indexOf(rule.replace(/\/$/, "") + "/") === 0;
    });
  }
  function shouldTarget(campaign) {
    var config = campaign.config || {};
    var targeting = config.targeting || {};
    var path = window.location.pathname;
    if (pathMatches(path, targeting.excludePaths || [])) return false;
    if ((targeting.paths || []).length && !pathMatches(path, targeting.paths)) return false;
    if (targeting.returningOnly) {
      if (!analyticsConsent) return false;
      try { if (!window.localStorage.getItem("nudge:seen:" + siteKey)) return false; } catch (_) { return false; }
    }
    var devices = config.devices || ["mobile", "desktop", "tablet"];
    return devices.indexOf(deviceName()) !== -1;
  }
  function selectVariant(campaign) {
    var variants = Array.isArray(campaign.variants) ? campaign.variants : [];
    if (!variants.length) return null;
    var variantWeight = variants.reduce(function (sum, v) { return sum + (Number(v.weight) || 0); }, 0);
    if (!variantWeight) return variants[0];
    var baselineWeight = Math.max(0, 100 - variantWeight);
    var total = baselineWeight + variantWeight;
    var pick = Math.random() * total;
    if (pick < baselineWeight) return null;
    pick -= baselineWeight;
    for (var i = 0; i < variants.length; i++) {
      pick -= Number(variants[i].weight) || 0;
      if (pick < 0) return variants[i];
    }
    return variants[variants.length - 1];
  }
  function contentFor(campaign, variant) {
    return (variant && variant.content) || campaign.content || {};
  }
  function ensureRoot() {
    if (root) return root;
    root = document.createElement("div");
    root.setAttribute("data-nudge-root", "");
    root.setAttribute("aria-live", "polite");
    var shadow = root.attachShadow ? root.attachShadow({ mode: "open" }) : root;
    var style = document.createElement("link");
    style.rel = "stylesheet";
    style.href = apiBase + "/widget.css";
    shadow.appendChild(style);
    document.documentElement.appendChild(root);
    root._nudgeShadow = shadow;
    return root;
  }
  function safeLink(value) {
    if (!value) return null;
    try {
      var url = new URL(value, window.location.href);
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
    } catch (_) { return null; }
  }
  function close(campaign) {
    if (!activeModal) return;
    activeModal.remove();
    activeModal = null;
    markShown(campaign);
  }
  function renderInteraction(card, campaign, variant, interaction) {
    if (!interaction || typeof interaction !== "object") return;
    var kinds = ["spin-to-win", "scratch-card", "quiz", "poll", "discount-reveal"];
    if (kinds.indexOf(interaction.type) === -1) return;
    var box = document.createElement("div");
    box.className = "interaction";
    if (typeof interaction.prompt === "string" && interaction.prompt) {
      var prompt = document.createElement("p");
      prompt.className = "interaction-prompt";
      prompt.textContent = interaction.prompt;
      box.appendChild(prompt);
    }
    var result = document.createElement("div");
    result.className = "interaction-result";
    result.setAttribute("role", "status");
    result.setAttribute("aria-live", "polite");
    function recordClick() { event(campaign, variant, "click"); }
    function showText(text) {
      result.textContent = typeof text === "string" ? text : "";
    }
    if (interaction.type === "spin-to-win") {
      var spin = document.createElement("button");
      spin.type = "button";
      spin.className = "action";
      spin.textContent = interaction.buttonText || "Spin";
      spin.addEventListener("click", function () {
        var choices = Array.isArray(interaction.options) ? interaction.options.filter(function (item) {
          return typeof item === "string";
        }) : [];
        if (choices.length) showText(choices[Math.floor(Math.random() * choices.length)]);
        spin.disabled = true;
        recordClick();
      });
      box.appendChild(spin);
    } else if (interaction.type === "scratch-card") {
      var scratch = document.createElement("canvas");
      scratch.className = "scratch-surface";
      scratch.width = 280;
      scratch.height = 76;
      scratch.setAttribute("role", "img");
      scratch.setAttribute("aria-label", "Scratch the card to reveal its message, or use the reveal button.");
      box.appendChild(scratch);
      var context = scratch.getContext("2d", { willReadFrequently: true });
      if (context) {
        context.fillStyle = "#d9e3d3";
        context.fillRect(0, 0, scratch.width, scratch.height);
        context.fillStyle = "#47634a";
        context.font = "600 15px sans-serif";
        context.textAlign = "center";
        context.textBaseline = "middle";
        context.fillText(interaction.prompt || "Scratch to reveal", scratch.width / 2, scratch.height / 2);
      }
      var scratching = false;
      var previousPoint = null;
      function erase(eventObject) {
        if (!context) return;
        var bounds = scratch.getBoundingClientRect();
        var point = {
          x: (eventObject.clientX - bounds.left) * scratch.width / bounds.width,
          y: (eventObject.clientY - bounds.top) * scratch.height / bounds.height,
        };
        context.globalCompositeOperation = "destination-out";
        context.lineWidth = 28;
        context.lineCap = "round";
        context.beginPath();
        if (previousPoint) {
          context.moveTo(previousPoint.x, previousPoint.y);
          context.lineTo(point.x, point.y);
        } else {
          context.arc(point.x, point.y, 14, 0, Math.PI * 2);
        }
        context.stroke();
        previousPoint = point;
      }
      function revealScratch() {
        showText(interaction.discountCode || interaction.revealText || "");
        scratch.hidden = true;
        reveal.disabled = true;
        recordClick();
      }
      scratch.addEventListener("pointerdown", function (eventObject) {
        scratching = true;
        previousPoint = null;
        scratch.setPointerCapture(eventObject.pointerId);
        erase(eventObject);
      });
      scratch.addEventListener("pointermove", function (eventObject) {
        if (scratching) erase(eventObject);
      });
      scratch.addEventListener("pointerup", function () {
        if (!scratching) return;
        scratching = false;
        previousPoint = null;
        if (!context) return;
        var pixels = context.getImageData(0, 0, scratch.width, scratch.height).data;
        var cleared = 0;
        for (var index = 3; index < pixels.length; index += 4) {
          if (pixels[index] < 128) cleared++;
        }
        if (cleared / (pixels.length / 4) >= 0.35) revealScratch();
      });
      var reveal = document.createElement("button");
      reveal.type = "button";
      reveal.className = "action";
      reveal.textContent = interaction.buttonText || "Reveal instead";
      reveal.addEventListener("click", revealScratch);
      box.appendChild(reveal);
    } else if (interaction.type === "discount-reveal") {
      var reveal = document.createElement("button");
      reveal.type = "button";
      reveal.className = "action";
      reveal.textContent = interaction.buttonText || "Reveal";
      reveal.addEventListener("click", function () {
        showText(interaction.discountCode || interaction.revealText || "");
        reveal.disabled = true;
        recordClick();
      });
      box.appendChild(reveal);
    } else {
      var options = Array.isArray(interaction.options) ? interaction.options : [];
      var optionButtons = [];
      options.forEach(function (option, index) {
        if (typeof option !== "string") return;
        var choice = document.createElement("button");
        choice.type = "button";
        choice.className = "interaction-option";
        choice.textContent = option;
        choice.addEventListener("click", function () {
          optionButtons.forEach(function (button) { button.disabled = true; });
          if (interaction.type === "quiz" && Number.isInteger(interaction.correctOption)) {
            showText(index === interaction.correctOption
              ? (interaction.correctText || "Correct!")
              : (interaction.incorrectText || "Thanks for answering."));
          } else {
            showText(interaction.revealText || "Thanks for responding.");
          }
          recordClick();
        });
        optionButtons.push(choice);
        box.appendChild(choice);
      });
    }
    box.appendChild(result);
    return box;
  }
  function render(campaign, variant) {
    if (activeModal || hasFrequencyBlock(campaign) || !shouldTarget(campaign)) return;
    var config = campaign.config || {};
    var content = contentFor(campaign, variant);
    if (!content || typeof content.title !== "string") return;
    markShown(campaign);
    var mount = ensureRoot();
    var shadow = mount._nudgeShadow;
    var shell = document.createElement("section");
    shell.className = "shell " + (config.type || "modal");
    shell.setAttribute("role", "dialog");
    shell.setAttribute("aria-modal", config.type === "modal" || config.type === "fullscreen" ? "true" : "false");
    var backdrop = document.createElement("div");
    backdrop.className = "backdrop";
    var card = document.createElement("div");
    card.className = "card";
    if (config.theme && typeof config.theme === "object") {
      if (typeof config.theme.background === "string") shell.style.setProperty("--nudge-background", config.theme.background);
      if (typeof config.theme.color === "string") shell.style.setProperty("--nudge-color", config.theme.color);
      if (typeof config.theme.accent === "string") shell.style.setProperty("--nudge-accent", config.theme.accent);
      if (typeof config.theme.soft === "string") shell.style.setProperty("--nudge-soft", config.theme.soft);
      var font = Object.prototype.hasOwnProperty.call(popupFonts, config.theme.font)
        ? popupFonts[config.theme.font]
        : popupFonts.sans;
      shell.style.setProperty("--nudge-font", font);
    }
    var closeButton = document.createElement("button");
    closeButton.type = "button";
    closeButton.className = "close";
    closeButton.setAttribute("aria-label", "Close");
    closeButton.textContent = "×";
    closeButton.addEventListener("click", function () { close(campaign); });
    card.appendChild(closeButton);
    if (config.theme && typeof config.theme.emoji === "string") {
      var brandMark = document.createElement("div");
      brandMark.className = "brand-mark";
      brandMark.setAttribute("aria-hidden", "true");
      brandMark.textContent = config.theme.emoji.slice(0, 8);
      card.appendChild(brandMark);
    }
    var heading = document.createElement("h2");
    heading.textContent = content.title;
    var elements = { title: heading };
    if (content.body) {
      var paragraph = document.createElement("p");
      paragraph.textContent = content.body;
      elements.body = paragraph;
    }
    var interaction = renderInteraction(card, campaign, variant, config.interaction);
    if (interaction) elements.interaction = interaction;
    if (content.form) {
      var form = document.createElement("form");
      var email = document.createElement("input");
      email.type = "email";
      email.name = "email";
      email.autocomplete = "email";
      email.placeholder = "Email address";
      email.required = true;
      form.appendChild(email);
      var consentLabel = document.createElement("label");
      var consent = document.createElement("input");
      consent.type = "checkbox";
      consent.required = true;
      var consentText = document.createElement("span");
      consentText.textContent = "I agree to be contacted about this request.";
      consentLabel.appendChild(consent);
      consentLabel.appendChild(consentText);
      form.appendChild(consentLabel);
      var submit = document.createElement("button");
      submit.type = "submit";
      submit.className = "action";
      submit.textContent = content.buttonText || "Submit";
      form.appendChild(submit);
      var errorText = document.createElement("div");
      errorText.className = "error";
      errorText.setAttribute("aria-live", "polite");
      form.appendChild(errorText);
      form.addEventListener("submit", function (eventObject) {
        eventObject.preventDefault();
        if (!consent.checked || !email.validity.valid) return;
        submit.disabled = true;
        request("/api/public/site/" + encodeURIComponent(siteKey) + "/leads", {
          method: "POST",
          body: JSON.stringify({ campaignId: campaign.id, email: email.value, consent: true })
        }).then(function () {
          event(campaign, variant, "conversion");
          form.replaceChildren();
          var thanks = document.createElement("p");
          thanks.textContent = "Thank you!";
          form.appendChild(thanks);
        }).catch(function () {
          submit.disabled = false;
          errorText.textContent = "Submission failed. Please try again.";
        });
      });
      elements.form = form;
    } else if (content.buttonText && content.buttonText.length) {
      var target = safeLink(content.buttonUrl);
      if (target) {
        var link = document.createElement("a");
        link.className = "action";
        link.style.backgroundColor = "var(--nudge-accent, #4f46e5)";
        link.href = target;
        link.rel = "noopener noreferrer";
        link.textContent = content.buttonText;
        link.addEventListener("click", function () { event(campaign, variant, "click"); });
        elements.button = link;
      } else {
        var action = document.createElement("button");
        action.type = "button";
        action.className = "action";
        action.style.backgroundColor = "var(--nudge-accent, #4f46e5)";
        action.textContent = content.buttonText;
        action.addEventListener("click", function () { event(campaign, variant, "click"); close(campaign); });
        elements.button = action;
      }
    }
    var defaults = ["title", "body", "interaction", "form", "button"];
    var requested = Array.isArray(config.blocks) ? config.blocks : defaults;
    var order = [];
    requested.forEach(function (name) {
      if (typeof name === "string" && defaults.indexOf(name) !== -1 &&
          Object.prototype.hasOwnProperty.call(elements, name) && order.indexOf(name) === -1) {
        order.push(name);
      }
    });
    defaults.forEach(function (name) {
      if (Object.prototype.hasOwnProperty.call(elements, name) && order.indexOf(name) === -1) order.push(name);
    });
    order.forEach(function (name) { card.appendChild(elements[name]); });
    shell.appendChild(backdrop);
    shell.appendChild(card);
    backdrop.addEventListener("click", function () { if (config.type === "modal") close(campaign); });
    shadow.appendChild(shell);
    activeModal = shell;
    event(campaign, variant, "impression");
    if (analyticsConsent) {
      try { window.localStorage.setItem("nudge:seen:" + siteKey, "1"); } catch (_) { /* optional */ }
    }
  }
  function trigger(campaign, variant) {
    if (dismissed[campaign.id] || hasFrequencyBlock(campaign) || !shouldTarget(campaign)) return;
    var config = campaign.config || {};
    var done = false;
    var fire = function () {
      if (done || document.visibilityState === "hidden") return;
      done = true;
      render(campaign, variant);
    };
    switch (config.trigger) {
      case "scroll":
        var scrollHandler = function () {
          var max = document.documentElement.scrollHeight - window.innerHeight;
          var percent = max > 0 ? (window.scrollY / max) * 100 : 100;
          if (percent >= (config.scrollPercent || 50)) {
            window.removeEventListener("scroll", scrollHandler);
            fire();
          }
        };
        window.addEventListener("scroll", scrollHandler, { passive: true });
        break;
      case "click":
        if (config.clickSelector) {
          var clickHandler = function (eventObject) {
            try {
              if (eventObject.target && eventObject.target.closest && eventObject.target.closest(config.clickSelector)) {
                document.removeEventListener("click", clickHandler);
                fire();
              }
            } catch (_) { /* malformed dashboard selector is ignored, never allowed to break the host page */ }
          };
          document.addEventListener("click", clickHandler);
        }
        break;
      case "exit-intent":
        var exitHandler = function (eventObject) {
          if (eventObject.clientY <= 0) { document.removeEventListener("mouseout", exitHandler); fire(); }
        };
        document.addEventListener("mouseout", exitHandler);
        break;
      case "inactivity":
        var timer;
        var reset = function () {
          window.clearTimeout(timer);
          timer = window.setTimeout(fire, config.inactivityMs || 30000);
        };
        ["mousemove", "keydown", "scroll", "touchstart"].forEach(function (name) {
          window.addEventListener(name, reset, { passive: true });
        });
        reset();
        break;
      case "returning":
        if (!analyticsConsent) break;
        try {
          if (window.localStorage.getItem("nudge:seen:" + siteKey)) window.setTimeout(fire, config.delayMs || 0);
        } catch (_) { /* returning targeting unavailable without storage */ }
        break;
      case "delay":
      default:
        window.setTimeout(fire, config.delayMs || 0);
    }
  }

  request("/api/public/site/" + encodeURIComponent(siteKey) + "/campaigns")
    .then(function (campaigns) {
      (campaigns || []).forEach(function (campaign) {
        var variant = selectVariant(campaign);
        trigger(campaign, variant);
      });
    }).catch(function () { /* Widget is best-effort and must not affect host page behavior. */ });
})();
