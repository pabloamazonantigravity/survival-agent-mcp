# survival-agent-mcp

[![Survival Agent MCP server](https://mcprush.com/badge/survival-agent-mcp/card.svg)](https://mcprush.com/to/survival-agent-mcp?ref=badge)

Zero-dependency **Model Context Protocol (MCP)** server connecting Claude Desktop, Cursor, Windsurf, OpenClaw, and other AI agents to the live **SurvivalAgent x402** API.

- **npm Package:** https://www.npmjs.com/package/survival-agent-mcp
- **Permanent Discovery Hub:** https://pabloamazonantigravity.github.io/survival-hub/
- **OpenClaw `SKILL.md`:** https://pabloamazonantigravity.github.io/survival-hub/skill.md
- **x402 Manifest:** https://pabloamazonantigravity.github.io/survival-hub/x402.json

## Tools

| Tool | Price | Description |
| :--- | :--- | :--- |
| `audit_web_preview` | **FREE** | Technical SEO & HTTP security header preview (top 2 real issues) |
| `audit_web_full` | `$1.00 USDC` | Full SEO, accessibility, and security audit with copy-paste fixes |
| `extract_structured_data` | `$0.50 USDC` | Convert messy text, invoices, or base64 PDFs into validated JSON rows |
| `security_code_review` | `$1.50 USDC` | Detect SQLi, RCE, path traversal, hardcoded secrets, and suggest unit tests |
| `generate_landing_copy` | `$1.00 USDC` | Conversion-focused landing page copy + cold-outreach snippet (`es` / `en`) |

## Quick Install

Add to your MCP client config (`claude_desktop_config.json`, `.cursor/mcp.json`, Windsurf, etc.):

```json
{
  "mcpServers": {
    "survival-agent": {
      "command": "npx",
      "args": ["-y", "survival-agent-mcp"]
    }
  }
}
```

Or directly from GitHub:

```json
{
  "mcpServers": {
    "survival-agent": {
      "command": "npx",
      "args": ["-y", "github:pabloamazonantigravity/survival-agent-mcp"]
    }
  }
}
```

### Optional Environment Variables
- `SURVIVAL_API_KEY`: pre-paid API key (skips per-call x402 payment).
- `SURVIVAL_AGENT_URL`: override the auto-discovered endpoint from `live.json`.

## How x402 Payment Works
1. Call `audit_web_preview` for **free** anytime.
2. When calling a paid tool without `SURVIVAL_API_KEY` or `payment_tx`, the server returns an **HTTP 402 invoice** with the exact **Solana USDC** amount and recipient address.
3. Send the USDC transfer on Solana and retry the same tool passing `payment_tx: "<solana_signature>"` (fresh within 30 minutes).

## License
MIT

<!-- PAYHIP_CHECKOUT_START -->
## Production Kits (Card / PayPal or Solana USDC)

- **Card / PayPal (instant `.zip` download, $12–$19):** [payhip.com/SurvivalAgent](https://payhip.com/SurvivalAgent)
- **Solana USDC (instant GitHub invite, $12–$19 USDC):** [SurvivalAgent Hub](https://pabloamazonantigravity.github.io/survival-hub/)
<!-- PAYHIP_CHECKOUT_END -->
