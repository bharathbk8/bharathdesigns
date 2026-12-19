// The Studio Desk on the portfolio page: a project brief the visitor fills in by hand or
// with the assistant. The page's own form and the assistant's actions call the same
// methods on App.page, so both follow the same rules in js/studio-data.js.
import { ASSETS, BRIEF_FIELDS, Brief, LABELS, STUDIO } from "./studio-data.js";

/**
 * The brief on the page: its state, its form and the send buttons.
 */
export class StudioPage {
  /**
   * Find the brief form's elements and wire them up.
   */
  constructor() {
    this.brief = Brief.empty();
    this.version = 0;
    this.form = document.getElementById("brief-form");
    this.inputs = {};
    for (const field of BRIEF_FIELDS) {
      if (field !== "assets") {
        this.inputs[field] = document.getElementById(`brief-${field}`);
      }
    }
    this.assetBoxes = {};
    for (const item of ASSETS) {
      this.assetBoxes[item] = document.getElementById(`brief-asset-${item}`);
    }
    this.progress = document.getElementById("brief-progress");
    this.meter = document.getElementById("brief-meter");
    this.missingLine = document.getElementById("brief-missing");
    this.timelineLine = document.getElementById("brief-timeline");
    this.errorLine = document.getElementById("brief-error");
    this.sendWhatsapp = document.getElementById("brief-send-whatsapp");
    this.sendEmail = document.getElementById("brief-send-email");
    this.clearButton = document.getElementById("brief-clear");
    this.agentNote = document.getElementById("brief-agent-note");
    for (const field of Object.keys(this.inputs)) {
      this.inputs[field].addEventListener("change", this.onFieldChange.bind(this, field));
    }
    for (const item of ASSETS) {
      this.assetBoxes[item].addEventListener("change", this.onAssetsChange.bind(this));
    }
    this.clearButton.addEventListener("click", this.onClear.bind(this));
    this.form.addEventListener("submit", StudioPage.stopSubmit);
    this.render([]);
  }

  /**
   * The form has no submit: the send buttons are links.
   *
   * :param event: The submit event.
   */
  static stopSubmit(event) {
    event.preventDefault();
  }

  /**
   * Return the studio's public facts.
   *
   * :return: A copy of the studio's facts.
   */
  getStudioInfo() {
    return structuredClone(STUDIO);
  }

  /**
   * Return the brief and what follows from it.
   *
   * :return: The brief, its version, the missing fields, the timeline and, when the brief
   *   is ready, the send links.
   */
  getBrief() {
    const today = Brief.clock();
    const missing = Brief.missing(this.brief);
    const state = {
      today: today,
      version: this.version,
      brief: structuredClone(this.brief),
      missing: missing.map((field) => LABELS[field]),
      ready: missing.length === 0,
      timeline: Brief.timeline(this.brief.service, this.brief.deadline, today),
    };
    if (state.ready) {
      state.send = "The visitor sends the brief with the WhatsApp or email button under the brief. Nothing is sent from this page.";
    }
    return state;
  }

  /**
   * Change fields of the brief, by hand or from the assistant.
   *
   * :param changes: Fields to set; "" clears one.
   * :param fromAgent: True when the assistant made the change, which the page marks.
   * :return: The brief's new state, or {ok: false, reason, field} with nothing changed.
   */
  updateBrief(changes, fromAgent = false) {
    const result = Brief.apply(this.brief, changes);
    if (!result.ok) {
      this.showError(result.reason);
      return result;
    }
    this.brief = result.brief;
    this.version += 1;
    this.showError("");
    this.render(fromAgent ? Object.keys(changes) : []);
    return { ok: true, ...this.getBrief() };
  }

  /**
   * Empty the brief.
   *
   * :return: The brief's new state.
   */
  clearBrief() {
    this.brief = Brief.empty();
    this.version += 1;
    this.showError("");
    this.render([]);
    return { ok: true, ...this.getBrief() };
  }

  /**
   * Work out the timeline for a service and a launch date, without changing the brief.
   *
   * :param serviceId: The service id.
   * :param deadline: The launch date, YYYY-MM-DD, or "".
   * :return: The timeline, or {ok: false, reason}.
   */
  checkTimeline(serviceId, deadline) {
    return Brief.checkTimeline(serviceId, deadline, Brief.clock());
  }

  /**
   * Apply a visitor's edit of one text field.
   *
   * :param field: The field name.
   */
  onFieldChange(field) {
    const result = this.updateBrief({ [field]: this.inputs[field].value });
    if (!result.ok) {
      this.inputs[field].value = this.brief[field];
      this.showError(result.reason);
    }
  }

  /**
   * Apply a visitor's change of the asset boxes.
   */
  onAssetsChange() {
    this.updateBrief({ assets: ASSETS.filter((item) => this.assetBoxes[item].checked) });
  }

  /**
   * Empty the brief when the visitor presses "Start over".
   */
  onClear() {
    this.clearBrief();
  }

  /**
   * Show or hide the line that explains a refused change.
   *
   * :param text: The reason, or "" to hide the line.
   */
  showError(text) {
    this.errorLine.textContent = text;
    this.errorLine.hidden = !text;
  }

  /**
   * Show the brief in the form, its progress, the timeline and the send buttons.
   *
   * :param changed: Fields the assistant just changed, which get a short highlight.
   */
  render(changed) {
    // A highlight shows only the assistant's latest change.
    for (const target of [...Object.values(this.inputs), document.getElementById("brief-assets")]) {
      target.removeAttribute("data-agent-filled");
    }
    if (!changed.length) {
      this.agentNote.hidden = true;
    }
    for (const [field, input] of Object.entries(this.inputs)) {
      input.value = this.brief[field];
    }
    for (const item of ASSETS) {
      this.assetBoxes[item].checked = this.brief.assets.includes(item);
    }
    for (const field of changed) {
      const target = field === "assets" ? document.getElementById("brief-assets") : this.inputs[field];
      if (target) {
        target.setAttribute("data-agent-filled", String(this.version));
      }
    }
    if (changed.length) {
      this.agentNote.textContent = `The assistant filled in: ${changed.map((field) => LABELS[field]).join(", ")}.`;
      this.agentNote.hidden = false;
    }
    const state = this.getBrief();
    const done = 4 - state.missing.length;
    this.progress.textContent = state.ready ? "Ready to send" : `${done} of 4 essentials`;
    this.meter.style.width = `${done * 25}%`;
    this.missingLine.textContent = state.ready ? "Everything needed is here. Add a launch date for a timeline check." : `Still needed: ${state.missing.join(", ")}.`;
    if (state.ready && this.brief.deadline) {
      this.missingLine.textContent = "Everything needed is here.";
    }
    this.timelineLine.textContent = state.timeline.note;
    this.timelineLine.setAttribute("data-fit", state.timeline.fit);
    const links = Brief.sendLinks(this.brief, state.today);
    for (const [button, href] of [[this.sendWhatsapp, links.whatsapp], [this.sendEmail, links.email]]) {
      if (state.ready) {
        button.setAttribute("href", href);
        button.removeAttribute("aria-disabled");
      } else {
        button.removeAttribute("href");
        button.setAttribute("aria-disabled", "true");
      }
    }
  }
}

/**
 * Holds the one page object that the page, site.js and site-actions.js share.
 */
export class App {
  static page = new StudioPage();
}
