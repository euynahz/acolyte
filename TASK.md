Read all files in docs/ and CLAUDE.md first.

Then complete these P1 tasks:

1. Rewrite src/main/gateway/client.ts to align with real OpenClaw protocol.
   I already created src/main/gateway/device-identity.ts with Ed25519 key generation and signing.

2. Create src/main/gateway/device-auth-store.ts for persisting device tokens.

3. The connect flow must:
   - receive connect.challenge event
   - sign nonce with Ed25519
   - send connect request with device identity
   - handle hello-ok response
   - store deviceToken

4. Add tick heartbeat monitoring (close if no tick for 2x tickInterval).

5. Handle incoming node.invoke requests from Gateway (command dispatch).

Key protocol details:
- signPayload format: version|deviceId|clientId|clientMode|role|scopes|signedAtMs|token|nonce
- Use ws library
- Keep Chinese comments
- Output files one at a time
