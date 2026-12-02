from pathlib import Path

from reportlab.lib.colors import HexColor
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import KeepTogether, Paragraph, SimpleDocTemplate, Spacer


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "deliverables" / "Moss_Inference_Evaluation.pdf"


def p(text: str, style: ParagraphStyle):
    return Paragraph(text, style)


def main() -> None:
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    doc = SimpleDocTemplate(
        str(OUTPUT),
        pagesize=letter,
        leftMargin=0.66 * inch,
        rightMargin=0.66 * inch,
        topMargin=0.56 * inch,
        bottomMargin=0.54 * inch,
        title="Moss Inference Work Sample",
        author="Shubham Chauhan",
    )

    base = getSampleStyleSheet()["BodyText"]
    body = ParagraphStyle(
        "EvaluationBody",
        parent=base,
        fontName="Helvetica",
        fontSize=10.0,
        leading=13.1,
        textColor=HexColor("#111111"),
        spaceAfter=5.2,
        alignment=TA_LEFT,
    )
    title = ParagraphStyle(
        "EvaluationTitle",
        parent=base,
        fontName="Helvetica-Bold",
        fontSize=17,
        leading=20,
        textColor=HexColor("#000000"),
        spaceAfter=4,
    )
    section = ParagraphStyle(
        "EvaluationSection",
        parent=base,
        fontName="Helvetica-Bold",
        fontSize=10.3,
        leading=12.4,
        textColor=HexColor("#000000"),
        spaceBefore=4.5,
        spaceAfter=2.2,
    )
    small = ParagraphStyle(
        "EvaluationSmall",
        parent=base,
        fontName="Helvetica",
        fontSize=9.0,
        leading=11.4,
        textColor=HexColor("#333333"),
        spaceAfter=6,
    )

    story = [
        p("Moss Inference Work Sample", title),
        p("Hello team,", body),
        p(
            "I used the portal evidence supplied for the assignment and ran real Inference and Tasks API requests with my Moss credits. "
            "I kept the scripts and sanitized request/response records in the repository.",
            small,
        ),
        KeepTogether(
            [
                p("Portal", section),
                p(
                    "What I liked: I liked that Build, Observe, and Manage make the path from setup to debugging clear, and separating Inference from Retrieval makes the first product choice easier.",
                    body,
                ),
                p(
                    "What I did not like: I could not tell what to do next from the 3/5 state. The first-call path and current usage were not obvious, and Build an agent is marked Coming soon. "
                    "What I would improve after joining: add a copyable first request, make onboarding steps actionable, show a usage indicator, and replace the unavailable card with a preview or waitlist.",
                    body,
                ),
            ]
        ),
        KeepTogether(
            [
                p("Inference API", section),
                p(
                    "I checked authenticated model discovery (200, 826 ms), a capped non-streaming moss/fastlane-1 completion (200, 1.78 s), "
                    "and invalid tools object input (400, tools must be a list). A small usage-capture request returned MOSS_OK with 97 total tokens. "
                    "I then ran three long-context gpt-6-astra audits "
                    "(all 200; 206,895 input plus 16,565 output tokens). The authenticated Usage page reports $7.62 aggregate cycle spend; "
                    "this is account-level billing, not an attribution of every line item to one script. One additional premium long-form request "
                    "ended with a client-side fetch failure (fetch failed) after about five minutes and returned no HTTP status or usage metadata, so it is not counted as successful.",
                    body,
                ),
                p(
                    "What I liked: I liked the OpenAI-compatible shape, concrete model IDs, usage metadata, and request IDs. "
                    "What I did not like: a client timeout can hide upstream processing and billing, and responses do not show a simple per-request dollar amount. "
                    "What I would improve after joining: return server-calculated cost, clearer field/type details in validation errors, and cache-write usage for long requests.",
                    body,
                ),
            ]
        ),
        KeepTogether(
            [
                p("Tasks API", section),
                p(
                    "I created a real low-effort browser task with a 60-second and $0.05 cap. It moved from queued to running to completed in 14.685 seconds, "
                    "returned the H1 Herman Melville - Moby-Dick exactly, and reported $0.004900 total cost. The configured cap is a model budget, not an all-in guarantee. "
                    "File listing returned 200; cancelling after completion returned 200 "
                    "without changing the task; a derived nonexistent ID correctly returned 404.",
                    body,
                ),
                p(
                    "Where I broke it: my first target, example.com, had no H1, so its empty heading was a test-design issue rather than a Moss defect. I used https://httpbin.org/html for the follow-up, which passed. "
                    "I also ran one larger browser task as a documentation audit; it used 19 model calls and reported $0.324493. Its recommendations were documentation review, not additional live API tests. "
                    "What I liked: I liked the clear lifecycle, bounded controls, and detailed usage. What I did not like: a schema can pass an empty answer, and polling gives little reason for delays. "
                    "What I would improve after joining: add semantic-output examples and a concise progress reason.",
                    body,
                ),
            ]
        ),
        Spacer(1, 2),
        p("Thanks,", body),
        p("Shubham Chauhan", body),
    ]
    doc.build(story)


if __name__ == "__main__":
    main()
