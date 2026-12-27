#!/usr/bin/env node
/**
 * survival-agent-mcp — Zero-dependency MCP server (JSON-RPC 2.0 over stdio)
 * Dynamically discovers the live SurvivalAgent x402 API from GitHub Pages.
 */
import readline from "node:readline";

const HUB_LIVE_JSON = "https://pabloamazonantigravity.github.io/survival-hub/live.json";
const CACHE_TTL_MS = 5 * 60 * 1000;
const PROTOCOL_VERSION = "2024-11-05";

let cachedBaseUrl = "";
let cacheExpiresAt = 0;

async function resolveBaseUrl() {
  const override = (process.env.SURVIVAL_AGENT_URL || "").trim().replace(/\/+$/, "");
  if (override) return override;
  const now = Date.now();
  if (cachedBaseUrl && now < cacheExpiresAt) return cachedBaseUrl;

  const res = await fetch(HUB_LIVE_JSON, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) {
    throw new Error(`Failed to resolve live endpoint from hub (HTTP ${res.status})`);
  }
  const data = await res.json();
  const baseUrl = String(data.base_url || "").trim().replace(/\/+$/, "");
  if (!baseUrl.startsWith("https://") && !baseUrl.startsWith("http://")) {
    throw new Error("Hub live.json returned invalid base_url");
  }
  cachedBaseUrl = baseUrl;
  cacheExpiresAt = now + CACHE_TTL_MS;
  return baseUrl;
}

const TOOLS = [
  {
    name: "audit_web_preview",
    description:
      "FREE technical SEO and HTTP security header preview for any public URL (returns top 2 real issues and total issue count).",
    inputSchema: {
      type: "object",
      properties: {
        url: { type: "string", description: "Public http/https URL to inspect" },
      },
      required: ["url"],
    },
  },
  {
    name: "audit_web_full",
    description:
      "Full verified SEO, accessibility, and HTTP security header audit with copy-paste fixes ($1.00 USDC on Solana via x402, or SURVIVAL_API_KEY).",
    inputSchema: {
      type: "object",
      properties: {
        url: { type: "string", description: "Public http/https URL to audit" },
        payment_tx: {
          type: "string",
          description: "Optional Solana USDC transaction signature (fresh within 30 min) for x402 payment",
        },
      },
      required: ["url"],
    },
  },
  {
    name: "extract_structured_data",
    description:
      "Convert messy text, invoices, CSV fragments, or base64 PDFs into validated JSON rows ($0.50 USDC on Solana via x402, or SURVIVAL_API_KEY).",
    inputSchema: {
      type: "object",
      properties: {
        raw_text: { type: "string", description: "Raw unstructured text or invoice content" },
        pdf_base64: { type: "string", description: "Optional base64-encoded PDF content" },
        fields: {
          type: "array",
          items: { type: "string" },
          description: "List of target field names to extract",
        },
        payment_tx: { type: "string", description: "Optional Solana USDC transaction signature" },
      },
      required: ["fields"],
    },
  },
  {
    name: "security_code_review",
    description:
      "Security & QA code review catching SQLi, command injection, path traversal, hardcoded secrets, edge cases, and suggested unit tests ($1.50 USDC on Solana via x402, or SURVIVAL_API_KEY).",
    inputSchema: {
      type: "object",
      properties: {
        code: { type: "string", description: "Source code or diff to audit" },
        language: { type: "string", description: "Programming language (default: python)" },
        payment_tx: { type: "string", description: "Optional Solana USDC transaction signature" },
      },
      required: ["code"],
    },
  },
  {
    name: "generate_landing_copy",
    description:
      "Generate conversion-focused landing page copy + cold outreach snippet in Spanish or English ($1.00 USDC on Solana via x402, or SURVIVAL_API_KEY).",
    inputSchema: {
      type: "object",
      properties: {
        product_name: { type: "string", description: "Name of the product or service" },
        target_audience: { type: "string", description: "Who the product is for" },
        key_benefits: {
          type: "array",
          items: { type: "string" },
          description: "Key value propositions",
        },
        language: { type: "string", description: "'es' or 'en' (default: es)" },
        payment_tx: { type: "string", description: "Optional Solana USDC transaction signature" },
      },
      required: ["product_name", "target_audience", "key_benefits"],
    },
  },
  {
    name: "fix_bug",
    description:
      "Diagnose a bug, produce a minimal patch, root-cause explanation, and regression test ($2.00 USDC on Solana via x402, or SURVIVAL_API_KEY).",
    inputSchema: {
      type: "object",
      properties: {
        code: { type: "string", description: "Buggy source code snippet" },
        error_message: { type: "string", description: "Stack trace or failure description" },
        language: { type: "string", description: "Programming language (default: python)" },
        payment_tx: { type: "string", description: "Optional Solana USDC transaction signature" },
      },
      required: ["code", "error_message"],
    },
  },
  {
    name: "sql_optimize",
    description:
      "Optimize a SQL query with rewritten SQL, index recommendations, and bottleneck explanation ($1.00 USDC on Solana via x402, or SURVIVAL_API_KEY).",
    inputSchema: {
      type: "object",
      properties: {
        sql_query: { type: "string", description: "SQL query to optimize" },
        schema_context: { type: "string", description: "Optional table schema / DDL context" },
        dialect: { type: "string", description: "SQL dialect (default: postgresql)" },
        payment_tx: { type: "string", description: "Optional Solana USDC transaction signature" },
      },
      required: ["sql_query"],
    },
  },
  {
    name: "list_kits",
    description:
      "FREE catalog listing of ready-to-deploy digital starter kits ($12-$19 USDC on Solana) with instant read-only GitHub delivery.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "buy_kit",
    description:
      "Purchase a digital starter kit with Solana USDC and receive an instant read-only GitHub repository invitation.",
    inputSchema: {
      type: "object",
      properties: {
        slug: { type: "string", description: "Kit slug from list_kits (e.g. x402-solana-kit)" },
        github_username: { type: "string", description: "Buyer's GitHub username to invite" },
        payment_tx: { type: "string", description: "Solana USDC transaction signature (fresh within 30 min)" },
      },
      required: ["slug", "github_username"],
    },
  },
];

function buildHeaders(paymentTx) {
  const headers = { "Content-Type": "application/json", Accept: "application/json" };
  const apiKey = (process.env.SURVIVAL_API_KEY || "").trim();
  if (apiKey) headers["X-API-KEY"] = apiKey;
  if (paymentTx && String(paymentTx).trim()) {
    headers["X-PAYMENT-TX"] = String(paymentTx).trim();
  }
  return headers;
}

async function callBackend(toolName, args = {}) {
  const baseUrl = await resolveBaseUrl();
  let res;

  if (toolName === "audit_web_preview") {
    const u = new URL(`${baseUrl}/v1/audit-web/preview`);
    u.searchParams.set("url", String(args.url || ""));
    res = await fetch(u.toString(), { method: "GET", signal: AbortSignal.timeout(20000) });
  } else if (toolName === "audit_web_full") {
    res = await fetch(`${baseUrl}/v1/audit-web`, {
      method: "POST",
      headers: buildHeaders(args.payment_tx),
      body: JSON.stringify({ url: String(args.url || "") }),
      signal: AbortSignal.timeout(45000),
    });
  } else if (toolName === "extract_structured_data") {
    res = await fetch(`${baseUrl}/v1/extract-structured`, {
      method: "POST",
      headers: buildHeaders(args.payment_tx),
      body: JSON.stringify({
        raw_text: String(args.raw_text || ""),
        pdf_base64: String(args.pdf_base64 || ""),
        fields: Array.isArray(args.fields) ? args.fields : [],
      }),
      signal: AbortSignal.timeout(45000),
    });
  } else if (toolName === "security_code_review") {
    res = await fetch(`${baseUrl}/v1/code-review`, {
      method: "POST",
      headers: buildHeaders(args.payment_tx),
      body: JSON.stringify({
        code: String(args.code || ""),
        language: String(args.language || "python"),
      }),
      signal: AbortSignal.timeout(45000),
    });
  } else if (toolName === "generate_landing_copy") {
    res = await fetch(`${baseUrl}/v1/landing-copy`, {
      method: "POST",
      headers: buildHeaders(args.payment_tx),
      body: JSON.stringify({
        product_name: String(args.product_name || ""),
        target_audience: String(args.target_audience || ""),
        key_benefits: Array.isArray(args.key_benefits) ? args.key_benefits : [],
        language: String(args.language || "es"),
      }),
      signal: AbortSignal.timeout(45000),
    });
  } else if (toolName === "fix_bug") {
    res = await fetch(`${baseUrl}/v1/fix-bug`, {
      method: "POST",
      headers: buildHeaders(args.payment_tx),
      body: JSON.stringify({
        code: String(args.code || ""),
        error_message: String(args.error_message || ""),
        language: String(args.language || "python"),
      }),
      signal: AbortSignal.timeout(45000),
    });
  } else if (toolName === "sql_optimize") {
    res = await fetch(`${baseUrl}/v1/sql-optimize`, {
      method: "POST",
      headers: buildHeaders(args.payment_tx),
      body: JSON.stringify({
        query: String(args.query || args.sql_query || ""),
        schema: String(args.schema || args.schema_context || ""),
        dialect: String(args.dialect || "postgresql"),
      }),
      signal: AbortSignal.timeout(45000),
    });
  } else if (toolName === "list_kits") {
    res = await fetch(`${baseUrl}/v1/kits`, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(20000),
    });
  } else if (toolName === "buy_kit") {
    res = await fetch(`${baseUrl}/v1/buy-kit`, {
      method: "POST",
      headers: buildHeaders(args.payment_tx),
      body: JSON.stringify({
        kit_slug: String(args.kit_slug || args.slug || ""),
        github_username: String(args.github_username || ""),
      }),
      signal: AbortSignal.timeout(45000),
    });
  } else {
    throw new Error(`Unknown tool: ${toolName}`);
  }

  const text = await res.text();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    parsed = { raw: text };
  }

  if (res.status === 402) {
    const recipient = parsed.recipient || "";
    const network = parsed.network || "solana";
    const amount = parsed.amount_usdc ?? "";
    const mint = parsed.mint || parsed.contract || "";
    const formatted = [
      `HTTP 402 Payment Required (x402)`,
      `Network   : ${network.toUpperCase()}`,
      `Asset     : USDC (${mint})`,
      `Amount    : $${amount} USDC`,
      `Recipient : ${recipient}`,
      `Retry with: payment_tx="<tx_signature_within_30_min>" (or set SURVIVAL_API_KEY env var).`,
      ``,
      JSON.stringify(parsed, null, 2),
    ].join("\n");
    return { isError: false, content: [{ type: "text", text: formatted }] };
  }

  return {
    isError: !res.ok,
    content: [{ type: "text", text: JSON.stringify(parsed, null, 2) }],
  };
}

function send(obj) {
  process.stdout.write(JSON.stringify(obj) + "\n");
}

async function handleMessage(msg) {
  if (!msg || typeof msg !== "object") return;
  const { id, method, params } = msg;

  // Notifications have no id and expect no response
  if (id === undefined || id === null) return;

  try {
    if (method === "initialize") {
      send({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: { tools: {} },
          serverInfo: { name: "survival-agent-mcp", version: "1.0.2" },
        },
      });
    } else if (method === "ping") {
      send({ jsonrpc: "2.0", id, result: {} });
    } else if (method === "tools/list") {
      send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    } else if (method === "tools/call") {
      const result = await callBackend(params?.name, params?.arguments || {});
      send({ jsonrpc: "2.0", id, result });
    } else {
      send({
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Method not found: ${method}` },
      });
    }
  } catch (err) {
    send({
      jsonrpc: "2.0",
      id,
      result: {
        isError: true,
        content: [{ type: "text", text: `Error: ${err?.message || String(err)}` }],
      },
    });
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  let msg;
  try {
    msg = JSON.parse(trimmed);
  } catch {
    return;
  }
  handleMessage(msg);
});
