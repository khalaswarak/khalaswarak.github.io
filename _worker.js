export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/go/')) {
      try {
        const resp = await fetch('https://khalaswarak-ping.khalaswarak.workers.dev' + url.pathname, { redirect: 'manual' });
        const loc = resp.headers.get('location');
        if (loc) return Response.redirect(loc, 302);
      } catch {}
      return Response.redirect(url.origin + '/', 302);
    }
    return env.ASSETS.fetch(request);
  },
};
