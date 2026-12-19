# Studio Desk

An open agentic "hire a designer" desk for a freelancer's portfolio, built for the
[Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/).

Live: https://bharathbk8.github.io/bharathdesigns/#desk
Network URL (for other agent sites): `https://bharathbk8.github.io/bharathdesigns/studio_desk`

## What it does

A small brand owner lands on the portfolio and tells the Studio Desk about their project
in plain words. The assistant:

- answers from the studio's real facts: services, what each includes, how long it takes,
  availability, past work, what is not offered, and that pricing is quote-only;
- fills in the **project brief** beside the chat as they talk, field by field, with a
  highlight on what it just filled. The visitor can edit any field by hand;
- checks a launch date against the service's usual time in working days, with code, not
  the model, and says whether it is comfortable, tight or too soon;
- asks a second agent, the **brief reviewer**, to read the brief like a senior designer
  before a kickoff call and return the two or three questions that matter most;
- when the brief has the four essentials, turns on **Send on WhatsApp** and **Send by
  email**, which open the visitor's own app with the brief written out. Nothing is sent
  from the page.

Other agent sites can call the same network. A "find me a designer" assistant anywhere
on the web can ask what Bharath offers and whether a launch date works, through two
read-only actions the action bridge shares with every site, then send its visitor to the
desk to send the brief.

## How it is built

| Part | File |
| --- | --- |
| Studio facts and brief rules (pure, shared by page and bridge) | `js/studio-data.js` |
| The brief on the page (the form and the assistant call the same methods) | `js/studio.js` |
| Agent network source / published network | `studio_desk.hocon` / `studio_desk.network.json` |
| Manifest and discovery files | `agent-manifest.json`, `links.json`, `agent-mcp.json`, `.well-known/` |
| Page actions: `get_studio_info`, `check_timeline`, `get_brief`, `update_brief` | `site-actions.js` |
| Reads shared with every agent site: `get_studio_info`, `check_timeline` | `bridge/bridge-actions.js` |
| Mounts the browser runtime with a bring-your-own-key chat | `site.js`, `desk.css` |
| Browser runtime from the challenge's agentify-website skill, unchanged | `runtime/` |
| Tests with a scripted model | `tests/studio_desk.test.mjs` |

Agents: `studio_desk` (front agent: facts, timeline, brief) and `brief_reviewer`
(reviews the brief, reads only the studio facts). No server, no stored data, and the
visitor's own LLM key, so the site owner pays nothing for model calls.

Grounding: prices, dates and past clients are never invented. Service ids are an enum,
so the model cannot fill in a service that does not exist, and every brief change goes
through the same rule check as the visitor's own typing.

## Run and test

```shell
node <agentify-website skill>/scripts/build_network.mjs studio_desk.hocon --manifest agent-manifest.json
node --test "tests/*.test.mjs"
node <agentify-website skill>/scripts/serve_site.mjs . --port 8080
node <agentic-web repo>/conformance/check_site.mjs http://localhost:8080/ --local-site
```

## Reuse it on your own portfolio

1. Copy `js/`, `site-actions.js`, `site.js`, `desk.css`, `bridge/bridge-actions.js`,
   `studio_desk.hocon`, `agent-manifest.json`, `links.json` and `runtime/` into your site.
2. Change `STUDIO` in `js/studio-data.js` to your services, process, work and links.
3. Paste the `#desk` section from `index.html` into your page, and change the service
   options to your service ids.
4. Change the name in `studio_desk.hocon`, rebuild, and publish over HTTPS.
