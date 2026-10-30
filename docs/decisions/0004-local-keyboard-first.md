# Solve the local keyboard/input path before the dashboard

The cloud launcher failure (`DP_203`) was an input-field failure, not a missing keyboard binary: the TV ships a native OSK and the Opera browser ships local keyboard assets. We will prove a local UI + local keyboard path before building the full dashboard.

**Status:** accepted

**Consequences:** The first milestone is a reversible UI/keyboard PoC, not a feature-complete dashboard. The dashboard is designed after the input path is known.
