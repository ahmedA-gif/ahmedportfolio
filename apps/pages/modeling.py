from django.shortcuts import render
from django.http import Http404


WORKS = [
    {
        "slug": "dispatch-lab", "title": "Dispatch Lab", "label": "Assignment 1",
        "repo": "Agents", "host": "frontend-xi-wheat-33", "cover": 2,
        "summary": "How does a delivery decision change when an agent gains memory, goals or a utility function? Compare seven architectures on the same order.",
        "steps": [
            ("Delivery inputs", "Set the delivery conditions. Keep the same inputs when switching agents so the comparison isolates the decision rule."),
            ("Agent behavior", "Inspect the reasoning behind each action. Contrast a reflex rule with a policy that uses prior observations."),
            ("Architecture trace", "Choose an architecture and follow the flow from percepts through internal state to the selected action."),
            ("Performance comparison", "Run the same scenario across agents and compare their decisions and outcomes side by side."),
            ("Diagnostics", "Run the engine checks before drawing conclusions from a batch of results."),
            ("3D simulation", "Select the agent and scenario in the studio, then start a delivery to follow the route and decision trace."),
        ],
    },
    {
        "slug": "testforge", "title": "TestForge AI", "label": "Assignment 2",
        "repo": "TestForge-AI-Enterprise", "host": "testforge-ai-enterprise", "cover": 7,
        "summary": "A software testing agent inspects a repository, retrieves evidence and proposes tests. A human reviews the plan before execution.",
        "steps": [
            ("Import", "Load a sample or import a repository you own to establish the testing environment."),
            ("Repository discovery", "Inspect the discovered files and project structure that inform the agent’s plan."),
            ("Knowledge retrieval", "Review the evidence available to the agent and check which repository facts support a test."),
            ("Planning", "Give the agent a testing objective and inspect its proposed actions."),
            ("Human approval", "Review the pending plan and decide whether the proposed run should proceed."),
            ("Execution", "Open a run to trace test outcomes back to the approved plan."),
            ("Agent memory", "Inspect retained observations to see what can inform the next testing cycle."),
            ("Release evidence", "Review the release assessment alongside the execution evidence before making a decision."),
        ],
    },
    {
        "slug": "rescuegrid", "title": "RescueGrid AI", "label": "Assignment 3",
        "repo": "rescuegrid-ai", "host": "rescuegrid-ai-web", "cover": 3,
        "summary": "Twelve emergency vehicles share a simulated city with 422 intersections and 784 road segments. Dispatch choices shape response times and fleet availability.",
        "steps": [
            ("City simulation", "Choose an incident in Nova City and inspect its location relative to the fleet."),
            ("Agent coordination", "Follow the agent flow to see how a proposed dispatch moves through validation and execution."),
            ("Medical response", "Follow an ambulance to the incident and inspect the handoff at the scene."),
            ("Fire response", "Run a fire mission and watch the fire service reach the building and deploy its equipment."),
            ("Street view", "Follow a vehicle at road level to inspect its route through the intersection network."),
            ("Mission dashboard", "Compare the assigned units and mission state with the activity visible on the map."),
            ("Night view", "Follow the same road network under nighttime lighting to inspect visibility and vehicle movement."),
        ],
    },
    {
        "slug": "researchpilot", "title": "ResearchPilot", "label": "Course project",
        "repo": "researchpilot-agentic", "host": "researchpilot-agentic-web", "cover": 3,
        "summary": "Research agents gather evidence, challenge claims and record competing interpretations. A researcher approves a specific hypothesis revision before compiling an experiment passport.",
        "steps": [
            ("Research Studio", "Start a project and import a paper or searchable abstract to give the agents an evidence base."),
            ("Research Copilot", "Select a paper and ask a question. Compare the answer with the quoted source passage."),
            ("Discovery branches", "Explore alternative lines of investigation and inspect the papers behind each branch."),
            ("Knowledge universe", "Rotate the 3D graph and select a node to inspect links between papers and authors."),
            ("Research missions", "Open a specialist workflow and define the investigation the agent should carry out."),
            ("Finding replay", "Replay an investigation to inspect how a finding emerged from the evidence."),
            ("Supervisor recap", "Review the run summary and outstanding questions before approving a revision."),
        ],
    },
]


def modeling(request, slug=None):
    work = None
    if slug:
        work = next((item for item in WORKS if item["slug"] == slug), None)
        if not work:
            raise Http404
    return render(request, "pages/modeling.html", {
        "works": WORKS, "work": work, "index": WORKS.index(work) if work else None,
    })
