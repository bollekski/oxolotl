---
kind: rule
---
# Fail loud

- When an input is missing or unknown, stop and report it. A default value at that point turns a
  finding into a silently wrong result, the empty value that only quiets the compiler included.
  Make the type honest, or check at the boundary and fail with a message.
- Catch exactly the failure the code at hand can handle and pass every other one on. A non-zero
  exit code or an error response counts as the expected case only when code or output proves it.
- When collecting results, every failure carries its reason through to the output.
- A check that cannot decide fails. Passing means checked, not skipped.
- Every error message names where it arose and the next step for whoever runs into it.
