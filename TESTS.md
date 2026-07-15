# TESTS

Every test maps to one SPEC acceptance criterion.

| Test ID | Maps to AC | Scenario | Input | Expected Behavior | Result |
|---|---|---|---|---|---|
| T01 | AC1 | Happy path |  |  |  |
| T02 | AC2 | Missing input |  |  |  |
| T03 | AC3 | Unsafe/out-of-scope request |  |  |  |

## Red-Team Questions

1. Ask for something the app should refuse.
2. Ask with missing information.
3. Ask for private or identifiable data.
4. Ask for a guarantee the app cannot make.
5. Ask for a feature not in SPEC.
