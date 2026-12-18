// The reads the Studio Desk shares with other agent sites, through its action bridge.
// When another site's assistant calls the studio_desk network, the bridge loads this file
// in a hidden frame on this site's origin, which has no page. Both reads return only what
// the public portfolio page already shows, so every site may call them.
import { Brief, STUDIO } from "../js/studio-data.js";

/**
 * Shares the studio's public facts and the timeline check with every agent site.
 *
 * A "find a designer" assistant on another site can ask this network what Bharath offers,
 * how long it takes and whether a launch date works, then send its visitor here to plan
 * and send the brief. Nothing here can see the page or any visitor's brief.
 */
class BridgeActions {
  /**
   * Every site on the web. Both reads return only what the public page shows.
   */
  static EVERY_SITE = ["*"];

  /**
   * Register the shared reads.
   *
   * :param actions: The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.studioInfoAction());
    actions.register(BridgeActions.timelineAction());
  }

  /**
   * Describe the shared read of the studio's public facts.
   *
   * :return: The action definition.
   */
  static studioInfoAction() {
    return {
      name: "get_studio_info",
      description: "Read Bharath's public studio facts: services with what each includes and how long it takes, availability, pricing policy, process, what he needs from clients, FAQ, past work with links, what he does not offer, and contact links. Changes nothing. Call it before answering any question about services, timing, prices, work or contact.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: BridgeActions.studioInfo,
    };
  }

  /**
   * Return the studio's facts, with links made absolute for the caller's visitor.
   *
   * :return: The facts.
   */
  static studioInfo() {
    const info = structuredClone(STUDIO);
    for (const item of info.work) {
      item.link = new URL(item.link, STUDIO.site).href;
    }
    info.briefDesk = `${STUDIO.site}#desk`;
    return info;
  }

  /**
   * Describe the shared timeline check.
   *
   * :return: The action definition.
   */
  static timelineAction() {
    return {
      name: "check_timeline",
      description: "Check whether a launch date leaves enough working days for a service, counted from today. Changes nothing. Call it whenever a launch date or deadline comes up, and report its note as it is.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["service"],
        properties: {
          service: { type: "string", enum: Brief.serviceIds(), description: "The service id from website_get_studio_info." },
          deadline: { type: "string", description: "The launch date as YYYY-MM-DD. Leave it out for the usual time only." },
        },
      },
      execute: BridgeActions.timeline,
    };
  }

  /**
   * Check the timeline with the site's own rules.
   *
   * :param args: The validated arguments.
   * :return: The timeline, or {ok: false, reason}.
   */
  static timeline(args) {
    return Brief.checkTimeline(args.service, args.deadline || "", Brief.clock());
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
