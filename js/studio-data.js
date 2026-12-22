// Studio Desk data and rules. Plain data and pure functions, with no page access, so the
// page, its assistant and other agent sites (through bridge/bridge-actions.js) all use the
// same facts and the same rules.
//
// To reuse Studio Desk on your own portfolio, change STUDIO below to your own services,
// process, work and contact links. Keep the facts the same as your page says.

/**
 * The public facts of the studio, as the portfolio page shows them.
 */
export const STUDIO = {
  designer: "Bharath Kumar",
  role: "UI designer for small D2C brands",
  location: "Chennai, India",
  site: "https://bharathbk8.github.io/bharathdesigns/",
  availability: "Taking 2 new projects this January",
  replyTime: "Replies to every message within a day",
  pricing: "Every project gets its own quote after a short chat. There are no fixed prices on this site.",
  services: [
    {
      id: "landing_design",
      name: "Landing page design",
      summary: "One page designed in Figma, ready for your developer.",
      includes: ["Desktop and mobile", "Section plan and copy polish", "2 rounds of changes"],
      time: "About a week",
      workingDays: 5,
    },
    {
      id: "design_build",
      name: "Design + build",
      summary: "Everything in design, built and live on your domain.",
      includes: ["Built in Framer or code, whichever suits you", "Contact form and basic SEO", "Video on editing it yourself"],
      time: "About a week for design, and a few more days for the build",
      workingDays: 8,
      recommended: true,
    },
    {
      id: "ux_audit",
      name: "UX audit",
      summary: "A clear look at what's stopping visitors from buying.",
      includes: ["Recorded walkthrough of your site", "Fixes ranked by impact", "Delivered in 2 days"],
      time: "2 days",
      workingDays: 2,
    },
  ],
  process: [
    { step: "Call", detail: "15 minutes on your product, your customer and what the page must do." },
    { step: "Structure", detail: "A simple wireframe and copy outline. You approve it before any design." },
    { step: "Design", detail: "Desktop and mobile in Figma, with two rounds of changes." },
    { step: "Launch", detail: "Built in Framer or code and live on your domain, plus a short handover video." },
  ],
  needsFromClient: "Your logo, product photos, and a 15-minute call about who buys from you.",
  faq: [
    { q: "Do you write the copy?", a: "I plan the page and polish the words you have. If you need copy from scratch, we can add that." },
    { q: "Can I edit the site myself later?", a: "Yes. I build it so you can edit text and images without code, and send a short video showing how." },
    { q: "What do you need from me?", a: "Your logo, product photos, and a 15-minute call about who buys from you." },
    { q: "How long does it take?", a: "About a week for design, and a few more days for the build." },
  ],
  work: [
    { title: "Carlo Rino: a calmer, easier handbag store", kind: "E-commerce home page concept (unofficial)", team: "Solo", link: "carlo-rino.html" },
    { title: "Unus: one app for every smart device at home", kind: "Mobile app, 48-hour UI/UX hackathon winner", team: "Team of 4", link: "unus.html" },
    { title: "Design Review for Jira: a design check before and after the build", kind: "Jira app, Codegeist 2026 hackathon entry", team: "Direction and review by Bharath, built with Claude", link: "design-review.html" },
    { title: "ZuvaFit: a fitness app that keeps your day in one place", kind: "Mobile app, Design-O-Thon winner", team: "Team of 3", link: "zuvafit.html" },
    { title: "1Track: a simple app for teams that sell in the field", kind: "Mobile app, product design", team: "Solo", link: "onetrack.html" },
  ],
  notOffered: [
    "logo or brand identity design",
    "full e-commerce stores with checkout and payments",
    "native mobile app development",
    "product photography",
    "ads, SEO campaigns or social media management",
  ],
  contact: {
    whatsapp: "https://wa.me/917395988666",
    email: "bharathsport8@gmail.com",
    linkedin: "https://www.linkedin.com/in/bharath-kumar-b263b6217/",
  },
};

/**
 * The fields of a project brief, in the order the page shows them.
 */
export const BRIEF_FIELDS = ["brand", "product", "service", "goal", "assets", "deadline", "currentSite", "notes"];

/**
 * The fields a brief needs before it can be sent.
 */
export const REQUIRED_FIELDS = ["brand", "product", "service", "goal"];

/**
 * What a client may already have ready.
 */
export const ASSETS = ["logo", "product_photos", "copy", "brand_colours"];

/**
 * Readable names for the brief's fields and assets.
 */
export const LABELS = {
  brand: "Brand name",
  product: "What you sell",
  service: "Service",
  goal: "What the page must do",
  assets: "What you have ready",
  deadline: "Launch date",
  currentSite: "Current website",
  notes: "Anything else",
  logo: "Logo",
  product_photos: "Product photos",
  copy: "Copy (the words)",
  brand_colours: "Brand colours",
};

/**
 * The brief's rules: checking input, what is missing, the timeline and the message.
 */
export class Brief {
  /**
   * The longest text a field may hold.
   */
  static MAX_TEXT = 400;

  /**
   * Return an empty brief.
   *
   * :return: A brief with every field empty.
   */
  static empty() {
    return { brand: "", product: "", service: "", goal: "", assets: [], deadline: "", currentSite: "", notes: "" };
  }

  /**
   * Return the ids of the studio's services.
   *
   * :return: The service ids.
   */
  static serviceIds() {
    return STUDIO.services.map((service) => service.id);
  }

  /**
   * Find a service by id.
   *
   * :param id: The service id.
   * :return: The service, or undefined.
   */
  static service(id) {
    return STUDIO.services.find((service) => service.id === id);
  }

  /**
   * Check changes to a brief, and return the brief with them, without changing the input.
   *
   * :param brief: The current brief.
   * :param changes: Fields to set. An empty string clears a field.
   * :return: {ok: true, brief} or {ok: false, reason, field}.
   */
  static apply(brief, changes) {
    const next = { ...brief, assets: [...brief.assets] };
    for (const [field, value] of Object.entries(changes)) {
      if (!BRIEF_FIELDS.includes(field)) {
        return { ok: false, reason: `The brief has no field called ${field}.`, field: field };
      }
      if (field === "assets") {
        if (!Array.isArray(value) || value.some((item) => !ASSETS.includes(item))) {
          return { ok: false, reason: `Assets must be a list of: ${ASSETS.join(", ")}.`, field: field };
        }
        next.assets = ASSETS.filter((item) => value.includes(item));
        continue;
      }
      if (typeof value !== "string") {
        return { ok: false, reason: `${LABELS[field]} must be text.`, field: field };
      }
      const text = value.trim();
      if (text.length > Brief.MAX_TEXT) {
        return { ok: false, reason: `${LABELS[field]} is too long. Keep it under ${Brief.MAX_TEXT} characters.`, field: field };
      }
      if (field === "service" && text && !Brief.service(text)) {
        return { ok: false, reason: `Choose one of the services: ${Brief.serviceIds().join(", ")}.`, field: field };
      }
      if (field === "deadline" && text && !Brief.isDate(text)) {
        return { ok: false, reason: "Give the launch date as YYYY-MM-DD.", field: field };
      }
      if (field === "currentSite" && text && !/^https?:\/\/[^\s]+\.[^\s]+$/i.test(text)) {
        return { ok: false, reason: "Give the current website as a full address, such as https://yourbrand.in.", field: field };
      }
      next[field] = text;
    }
    return { ok: true, brief: next };
  }

  /**
   * Tell whether a text is a real calendar date in YYYY-MM-DD form.
   *
   * :param text: The text.
   * :return: True for a real date.
   */
  static isDate(text) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) {
      return false;
    }
    const date = new Date(`${text}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
  }

  /**
   * List the required fields the brief still lacks.
   *
   * :param brief: The brief.
   * :return: Field names.
   */
  static missing(brief) {
    return REQUIRED_FIELDS.filter((field) => !brief[field]);
  }

  /**
   * Count working days (Monday to Friday) after one date, up to and including another.
   *
   * :param from: The first date, YYYY-MM-DD, not counted.
   * :param to: The last date, YYYY-MM-DD.
   * :return: The number of working days, or 0 when to is not after from.
   */
  static workingDaysBetween(from, to) {
    const day = new Date(`${from}T00:00:00Z`);
    const end = new Date(`${to}T00:00:00Z`);
    let count = 0;
    while (day < end) {
      day.setUTCDate(day.getUTCDate() + 1);
      const weekday = day.getUTCDay();
      if (weekday !== 0 && weekday !== 6) {
        count += 1;
      }
    }
    return count;
  }

  /**
   * Work out the timeline for a service and a launch date.
   *
   * :param serviceId: The service id, or "".
   * :param deadline: The launch date, YYYY-MM-DD, or "".
   * :param today: Today's date, YYYY-MM-DD.
   * :return: The usual time, the working days it takes, the working days until the launch
   *   date and a fit of "comfortable", "tight", "too_soon", "past" or "unknown".
   */
  static timeline(serviceId, deadline, today) {
    const service = Brief.service(serviceId);
    if (!service) {
      return { fit: "unknown", note: "Choose a service to see the usual timeline." };
    }
    const result = { usual: service.time, workingDaysNeeded: service.workingDays };
    if (!deadline) {
      return { ...result, fit: "unknown", note: `${service.name} usually takes ${service.time.toLowerCase()}, counted from the call.` };
    }
    if (deadline <= today) {
      return { ...result, fit: "past", workingDaysAvailable: 0, note: "That launch date is today or already past. Pick a later date." };
    }
    // One working day is kept for the 15-minute call and approving the structure.
    const available = Brief.workingDaysBetween(today, deadline);
    const needed = service.workingDays + 1;
    result.workingDaysAvailable = available;
    if (available >= needed + 3) {
      return { ...result, fit: "comfortable", note: `${available} working days until launch. ${service.name} usually needs about ${needed}, so there is room for changes.` };
    }
    if (available >= needed) {
      return { ...result, fit: "tight", note: `${available} working days until launch, and ${service.name} usually needs about ${needed}. It can work if feedback comes quickly.` };
    }
    return { ...result, fit: "too_soon", note: `Only ${available} working days until launch, and ${service.name} usually needs about ${needed}. Mention the date so Bharath can say what is possible.` };
  }

  /**
   * Write the brief as a message the visitor can send.
   *
   * :param brief: The brief.
   * :param today: Today's date, YYYY-MM-DD.
   * :return: The message text.
   */
  static message(brief, today) {
    const lines = ["Hi Bharath, here is my project brief from your website."];
    for (const field of BRIEF_FIELDS) {
      let value = brief[field];
      if (field === "service" && value) {
        value = Brief.service(value).name;
      }
      if (field === "assets") {
        value = brief.assets.map((item) => LABELS[item]).join(", ");
      }
      if (value) {
        lines.push(`${LABELS[field]}: ${value}`);
      }
    }
    const plan = Brief.timeline(brief.service, brief.deadline, today);
    if (plan.fit !== "unknown") {
      lines.push(`Timeline check: ${plan.note}`);
    }
    return lines.join("\n");
  }

  /**
   * Build the links that open the visitor's own WhatsApp or email with the brief filled in.
   * Nothing is sent until the visitor presses send there.
   *
   * :param brief: The brief.
   * :param today: Today's date, YYYY-MM-DD.
   * :return: {whatsapp, email} links.
   */
  static sendLinks(brief, today) {
    const text = Brief.message(brief, today);
    const subject = `Project brief: ${brief.brand || "new project"}`;
    return {
      whatsapp: `${STUDIO.contact.whatsapp}?text=${encodeURIComponent(text)}`,
      email: `mailto:${STUDIO.contact.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`,
    };
  }

  /**
   * Today's local date as YYYY-MM-DD. Tests replace Brief.clock to pin the date.
   *
   * :return: Today's date.
   */
  static clock() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${now.getFullYear()}-${month}-${day}`;
  }

  /**
   * Check the input and work out the timeline for a service and a launch date.
   *
   * :param serviceId: The service id.
   * :param deadline: The launch date, YYYY-MM-DD, or "".
   * :param today: Today's date, YYYY-MM-DD.
   * :return: {ok: true, service, today, ...timeline} or {ok: false, reason}.
   */
  static checkTimeline(serviceId, deadline, today) {
    if (!Brief.service(serviceId)) {
      return { ok: false, reason: `Choose one of the services: ${Brief.serviceIds().join(", ")}.` };
    }
    if (deadline && !Brief.isDate(deadline)) {
      return { ok: false, reason: "Give the launch date as YYYY-MM-DD." };
    }
    return { ok: true, service: Brief.service(serviceId).name, today: today, ...Brief.timeline(serviceId, deadline || "", today) };
  }
}
