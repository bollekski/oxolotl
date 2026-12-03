---
kind: rule
---
# Clean code

Write for the reader who opens the code without your context. On conflict, this order decides:
tests pass, intent is clear, each piece of knowledge stands once, the fewest elements.

- A name says what something does or means, in the words of the domain. A term keeps one meaning
  across the repository. When no short, exact name fits, cut the piece differently.
- A function does one thing on one level of abstraction and stays small. A section that earns its
  own name becomes its own function. A boolean parameter that switches behaviour becomes two
  functions.
- A function changes state or returns a value, not both; every side effect shows in its name.
- Express intent in code: name, extracted function, type. A comment says what code cannot: why a
  surprising decision fell, a warning of a consequence, the contract of a public interface.
  Delete commented-out code.
- Make invalid states unrepresentable. Parse input at the boundary into types that carry the
  check, and prefer immutable data.
- Test observable behaviour through the public interface. Each test is fast, independent and
  repeatable. Before restructuring untested code, capture its current behaviour in tests.
- Separate structural changes from behavioural ones, in their own commits, and keep the tests
  passing after each step.
