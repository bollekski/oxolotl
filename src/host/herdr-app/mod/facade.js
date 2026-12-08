// The pane's client of the UI facade that `oxo ui` serves over HTTP (src/host/ui-server/): a view
// sends the same requests as its HTML view. The app's `fetch` answers a whole body only and reads
// no stream, so the facade's events (`GET /events`) do not reach the mod; a view asks again on a
// `cx.timer` where its HTML view waits for an event (docs/herdr-facts.md, "oxolotl's tab").

/** A request the facade refused or could not answer; `detail` names the request and the cause. */
export class FacadeFault extends Error {
  constructor(request, detail) {
    super(`${request}: ${detail}`);
    this.name = "FacadeFault";
    this.request = request;
    this.detail = detail;
  }
}

/** Sends requests to the server found by connection.js, with its token. */
export function facadeClient({ address, token }, fetch) {
  return {
    /** The facade's answer to `name` with `input`; throws a FacadeFault when there is none. */
    async request(name, input) {
      let response;
      try {
        response = await fetch(`${address}/requests/${name}`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: JSON.stringify(input),
        });
      } catch (error) {
        throw new FacadeFault(
          name,
          `no answer from ${address}: ${messageOf(error)}`,
        );
      }
      const text = await response.text();
      let answer;
      try {
        answer = JSON.parse(text);
      } catch {
        throw new FacadeFault(
          name,
          `answered no JSON (HTTP ${response.status}): ${text.slice(0, 200)}`,
        );
      }
      if (!response.ok)
        throw new FacadeFault(
          name,
          typeof answer?.error === "string"
            ? answer.error
            : `HTTP ${response.status}`,
        );
      return answer;
    },
  };
}

function messageOf(error) {
  return error instanceof Error ? error.message : String(error);
}
