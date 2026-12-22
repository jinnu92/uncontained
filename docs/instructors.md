# Running this course for a team

## Where the answers are

Cluster-lab flags are stored only as SHA-256 in `content/` and gzip+base64 in `lab/scenarios/`. The simulated
terminal labs show their flag in `lab/mock.json` (the app answers from the server, so learners in the browser
can't read it). The capstone's answer key is in its `debrief.mdx`, which the app sends to the browser only after
the module's flag is submitted.

## Assessing learners

The course is built for self-study, so **captured flags and the progress dashboard are not evidence of skill**:
- Every learner installs the whole repository, answers included.
- Each learner is cluster-admin on their own practice cluster, so they can read a planted flag directly
  instead of using the lab's technique.
- Progress is kept in the browser and can be edited; the dashboard's "Unlock all (instructors)" switch skips the module order.

To check what someone can actually do, use one of these instead:
1. **The capstone findings report.** Ask for the written report from `k8s-19-capstone-blind-assessment`: each
   issue with its evidence command and real output, severity with reasoning, OWASP Kubernetes Top 10 2025
   mapping and fix, plus the attack chain. Compare it with the module's `debrief.mdx`. A report copied from the
   answer key shows, because the evidence must come from the learner's own cluster.
2. **A live session.** Watch the learner do one lab, or the capstone within its two-hour time-box, on a
   screen share.
3. **A scenario they have not seen.** For a formal exam, seed a cluster from a scenario folder that is not in
   the copy of the repository the learners have (same format as `lab/scenarios/`), so no answers ship with it.

## On real engagements

Real assessments need written approval and an agreed scope. Record Secret names and who can read them, never
their values.
