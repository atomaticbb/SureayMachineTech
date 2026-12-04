import { handleInquiryRequest } from "../staging/worker.mjs";

// The production mail service is provisioned separately from public site routing.
export default {
  fetch(request, env, ctx) {
    if (new URL(request.url).pathname === "/api/contact") {
      return handleInquiryRequest(request, env, ctx);
    }
    return new Response(null, { status: 404 });
  },
};
