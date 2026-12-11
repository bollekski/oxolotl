# Levels and session size

| Level | Smallest scope that fits |
| --- | --- |
| Story | One observable change that one agent can understand, implement and test in a coding session. |
| Feature | A capability that is valuable in its own right and takes several such changes to deliver. |
| Epic | An outcome that takes several independently valuable capabilities to achieve. |

For each proposed story, estimate the build from its behaviours, affected areas, likely files and test surface. Account for what its prerequisites already provide. Aim for 60–70% of the builder's context window for implementation and tests, excluding review. In a 200K window that is 120–140K tokens. The full window is the ceiling. If a story strains that budget, look for a smaller observable result that can be demonstrated on its own.

As a rough guide, a build that changes up to about five files usually stays within the target, and one that changes twenty or more usually exceeds the full window.
