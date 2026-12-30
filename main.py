import os
from typing import Literal

from fastapi import FastAPI, HTTPException
from fastapi.staticfiles import StaticFiles
from google import genai
from pydantic import BaseModel, Field

app = FastAPI()
MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash")


# The shape of the data we want back from Gemini
class Point(BaseModel):
    id: str
    category: Literal["deliverable", "feature", "constraint", "date", "responsibility"]
    text: str
    status: Literal["Confirmed", "Unclear", "Missing"]
    quote: str


class Question(BaseModel):
    point_ids: list[str]
    priority: Literal["High", "Medium", "Low"]
    question: str
    why: str
    option_a: str
    option_b: str


class Review(BaseModel):
    points: list[Point]
    questions: list[Question]


class ClientRequest(BaseModel):
    text: str = Field(min_length=10, max_length=5000)


PROMPT = """You review a project request sent by a client.
Rules:
- Never invent a requirement.
- Confirmed: clearly stated. Unclear: stated but vague, like "modern" or "ASAP".
- Missing: an important decision the request does not mention.
- For Confirmed and Unclear, quote the exact words from the request.
- For Missing, leave the quote empty.
- Give each point a short unique id like p1, p2.
- Write up to 8 short questions for Unclear and Missing points.
  Link each question to its point ids. Options must be neutral examples.

Client request:
"""

def clean(text):
    """Ignore capital letters and extra spaces when comparing."""
    return " ".join(text.lower().split())


def check_quotes(review, request_text):
    """A point cannot keep its label if its quote is not in the request."""
    for point in review.points:
        found = point.quote and clean(point.quote) in clean(request_text)
        if not found:
            point.quote = ""
            point.status = "Missing"
    return review


@app.post("/api/review")
def review_request(request: ClientRequest):
    try:
        client = genai.Client(api_key=os.environ["GEMINI_API_KEY"])
        response = client.models.generate_content(
            model=MODEL,
            contents=PROMPT + request.text,
            config={"response_mime_type": "application/json", "response_schema": Review},
        )
        review = Review.model_validate_json(response.text)
    except Exception as error:
        print("Review failed:", error)
        raise HTTPException(502, "Could not review the request. Please try again.")
    return check_quotes(review, request.text)


# Serve the web page
app.mount("/", StaticFiles(directory="static", html=True), name="static")
