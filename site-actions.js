// Registers the Studio Desk's operations with the agent runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
// Each action wraps a method on App.page, the same one the page's own form uses.
import { App } from "./js/studio.js";
import { ASSETS, Brief } from "./js/studio-data.js";

/**
 * Describes the Studio Desk's operations as actions the agents can call.
 */
class SiteActions {
  /**
   * Register every site action with the runtime.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(SiteActions.studioInfoAction());
    actions.register(SiteActions.timelineAction());
    actions.register(SiteActions.readBriefAction());
    actions.register(SiteActions.updateBriefAction());
  }

  /**
   * Describe the read of the studio's public facts.
   *
   * :return: The action definition.
   */
  static studioInfoAction() {
    return {
      name: "get_studio_info",
      description: "Read Bharath's public studio facts: services with what each includes and how long it takes, availability, pricing policy, process, what he needs from clients, FAQ, past work with links, what he does not offer, and contact links. Changes nothing. Call it before answering any question about services, timing, prices, work or contact.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: SiteActions.studioInfo,
    };
  }

  /**
   * Return the studio's facts.
   *
   * :return: The facts.
   */
  static studioInfo() {
    return App.page.getStudioInfo();
  }

  /**
   * Describe the read that checks a launch date against a service's usual time.
   *
   * :return: The action definition.
   */
  static timelineAction() {
    return {
      name: "check_timeline",
      description: "Check whether a launch date leaves enough working days for a service, counted from today. Changes nothing. Call it whenever a launch date or deadline comes up, and report its note as it is.",
      effect: "read",
      inputSchema: SiteActions.timelineSchema(),
      execute: SiteActions.timeline,
    };
  }

  /**
   * The input of check_timeline, which the bridge's shared copy also uses.
   *
   * :return: The JSON schema.
   */
  static timelineSchema() {
    return {
      type: "object",
      additionalProperties: false,
      required: ["service"],
      properties: {
        service: { type: "string", enum: Brief.serviceIds(), description: "The service id from website_get_studio_info." },
        deadline: { type: "string", description: "The launch date as YYYY-MM-DD. Leave it out for the usual time only." },
      },
    };
  }

  /**
   * Check the timeline with the page's own rules.
   *
   * :param args: The validated arguments.
   * :return: The timeline, or {ok: false, reason}.
   */
  static timeline(args) {
    return App.page.checkTimeline(args.service, args.deadline || "");
  }

  /**
   * Describe the read of the visitor's brief on this page.
   *
   * :return: The action definition.
   */
  static readBriefAction() {
    return {
      name: "get_brief",
      description: "Read the project brief shown on this page: its fields, version, what is still missing, the timeline check and whether it is ready to send. The visitor can also edit it by hand, so call it again in each turn that needs it. Changes nothing.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: SiteActions.readBrief,
    };
  }

  /**
   * Return the brief's state.
   *
   * :return: The state.
   */
  static readBrief() {
    return App.page.getBrief();
  }

  /**
   * Describe the write that fills in the brief.
   *
   * :return: The action definition.
   */
  static updateBriefAction() {
    return {
      name: "update_brief",
      description: "Fill in or change fields of the project brief shown on this page, with only what the visitor said in this chat. Other fields stay as they are; an empty string clears a field. The visitor sees the change and can edit or undo it on the page. Returns the brief's new state, or ok false with a reason. It sends nothing: the visitor sends the brief with the buttons under it.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          brand: { type: "string", maxLength: Brief.MAX_TEXT, description: "The brand's name." },
          product: { type: "string", maxLength: Brief.MAX_TEXT, description: "What the brand sells, in a few words." },
          service: { type: "string", enum: [...Brief.serviceIds(), ""], description: "The service id from website_get_studio_info that fits what the visitor needs." },
          goal: { type: "string", maxLength: Brief.MAX_TEXT, description: "What the page must do, such as launch a product or get more orders, in the visitor's words." },
          assets: { type: "array", items: { type: "string", enum: ASSETS }, description: "Everything the visitor already has ready. Replaces the whole list." },
          deadline: { type: "string", description: "The launch date as YYYY-MM-DD, or \"\"." },
          currentSite: { type: "string", maxLength: Brief.MAX_TEXT, description: "The brand's current website as a full https:// address, or \"\"." },
          notes: { type: "string", maxLength: Brief.MAX_TEXT, description: "Anything else the visitor wants Bharath to know." },
        },
      },
      execute: SiteActions.updateBrief,
    };
  }

  /**
   * Change the brief through the page's own method.
   *
   * :param args: The validated fields.
   * :return: The brief's new state, or {ok: false, reason, field}.
   */
  static updateBrief(args) {
    return App.page.updateBrief(args, true);
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
export { SiteActions };
