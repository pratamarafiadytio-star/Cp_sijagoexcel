import { handleEdgeApiRequest, type EdgeEnv } from '../server/edgeHandler.js';

interface WorkerEnv extends EdgeEnv {
  ASSETS?: {
    fetch(request: Request): Promise<Response>;
  };
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      return handleEdgeApiRequest(request, env);
    }
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response('API Worker aktif. Hubungkan [assets] dist/ atau akses endpoint /api/*.', {
      status: 200,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  },
};
