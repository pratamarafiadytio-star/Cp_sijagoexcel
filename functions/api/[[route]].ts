import { handleEdgeApiRequest, type EdgeEnv } from '../../server/edgeHandler.js';

export const onRequest = async (context: {
  request: Request;
  env: EdgeEnv;
}): Promise<Response> => {
  return handleEdgeApiRequest(context.request, context.env);
};
