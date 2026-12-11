# herdr

Used through its CLI `hc` during the trial of 2026-12-09/10.

- **Terminals**: `hc ls` prints JSON with `terminals[]`, each with `address` and `status`
  (`working` while the agent runs).
- **Wait for a turn end**: `hc wait <address>` blocks until the terminal stops working.
- **Screen**: `hc read <address>`; `hc get <address>` shows one terminal's metadata.
