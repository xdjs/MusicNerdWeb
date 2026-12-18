// The `ai` package is ESM-only; Jest maps it here (jest.config.ts) so the artist chat
// loads without a transform.
/** Records its options, so a test can check where the chat sends and with which headers. */
export class DefaultChatTransport {
    constructor(public options: Record<string, unknown>) {}
}
