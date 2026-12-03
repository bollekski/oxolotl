---
trigger: [read, plan]
paths: [src/parser/**]
size: M
state: open
---
# Flaky parser

## Damage
The parser drops the last line without a newline.

## Exit
A test reads a file without a trailing newline.
