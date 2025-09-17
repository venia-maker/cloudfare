export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/") {
      return new Response("Hello from Cloudflare Worker!", {
        headers: { "content-type": "text/plain" },
      });
    }
    return new Response(JSON.stringify({ path: url.pathname, ok: true }), {
      headers: { "content-type": "application/json" },
    });
  },
} satisfies ExportedHandler;


