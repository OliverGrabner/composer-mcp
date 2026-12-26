<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg" />
    <img src="assets/logo-light.svg" alt="Composer" width="280" />
  </picture>
</p>

<p align="center">MCP server that lets your coding agent draw your codebase as an architecture diagram and keep it up to date.</p>

<p align="center"><img src="demo.gif" alt="Claude Code draws a repo in Composer. Asked to send emails in the background, it adds a queue, and the queue appears on the diagram." /></p>

<p align="center">
  <a href="https://github.com/OliverGrabner/composer-mcp"><img src="https://img.shields.io/github/stars/OliverGrabner/composer-mcp?style=flat-square&amp;color=E5B650&amp;logo=github&amp;label=Stars" alt="GitHub stars" /></a>
  <a href="https://modelcontextprotocol.io"><img src="https://img.shields.io/badge/MCP-compatible-0891B2?style=flat-square&amp;logo=modelcontextprotocol&amp;logoColor=white" alt="MCP compatible" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-22C55E?style=flat-square" alt="MIT license" /></a>
  <a href="#set-up"><img src="https://img.shields.io/badge/works_with-Claude_Code_%7C_Codex_%7C_Cursor_%7C_Copilot_%7C_Windsurf_%7C_OpenCode_%7C_Antigravity-D4694A?style=flat-square" alt="Works with Claude Code, Codex, Cursor, GitHub Copilot, Windsurf, OpenCode and Antigravity" /></a>
</p>

[Open an example](https://www.usecomposer.com/s/lsecSRb8YLZwc_6oQXJ_2w), no account needed.

## Set up

Paste this into your coding agent:

```
Draw this repo in Composer: use curl to read https://www.usecomposer.com/agents.md, then send the architecture to usecomposer.com: its parts, their tech, endpoints, tables and file paths, and how they connect. No source code or secrets.
```

Your agent gives you a link and draws your repo while you watch, no account needed. Select "Keep it" to sign in and save the diagram. Otherwise it expires in a week.

<details>
<summary>Set it up yourself</summary>

**Claude Code**

```bash
claude plugin marketplace add OliverGrabner/composer-mcp
claude plugin install composer@usecomposer
```

Then run `/mcp`, select **composer** and choose **Authenticate**. The plugin also reminds Claude of the diagram while it writes code, and `/composer` gives you the link.

**Codex**

```bash
codex mcp add composer --url https://mcp.usecomposer.com
codex mcp login composer
```

**Other agents**

Add `https://mcp.usecomposer.com` as a remote MCP server. There are steps for [Cursor](https://www.usecomposer.com/docs/connect/cursor), [VS Code](https://www.usecomposer.com/docs/connect/vscode), [Windsurf](https://www.usecomposer.com/docs/connect/windsurf), [OpenCode](https://www.usecomposer.com/docs/connect/opencode) and [the Claude app](https://www.usecomposer.com/docs/connect/claude).

Then ask your agent: "Draw this repo in Composer".

</details>

Once your agent is connected, just keep working. When a task changes the system, your agent updates the diagram and tells you what is new.

If it forgets, add this to your `CLAUDE.md` or `AGENTS.md`:

```
The architecture diagram of this repo is in Composer. When a task adds, removes or
reconnects components, or changes what one does, call Composer's update_diagram before
your last answer, and end it with the line it returns.
```

## Tools

| Tool | What your agent does with it |
| --- | --- |
| `create_diagram` | Starts a diagram for a repo |
| `get_diagram` | Reads the system and its latest changes before planning a new one |
| `update_diagram` | Draws what a task changed, and why |
| `check_code` | Finds where the code and the diagram disagree |
| `show_diagram` | Shows the diagram in the chat, where the app supports it |
| `list_diagrams` | Finds your diagrams |

## Your code

Your agent reads it, and sends Composer only the drawing: names, descriptions, endpoints, tables, connections and file paths.

[Composer](https://www.usecomposer.com) is hosted, and free while in beta. Something broken or missing? [Open an issue](https://github.com/OliverGrabner/composer-mcp/issues).
