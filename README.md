# BriefReady

**Clarity before commitment.**

BriefReady is a project brief generation tool designed to turn vague client requests into structured, actionable project briefs.

It helps freelancers, developers and small teams understand client expectations before starting a project.

## Features

- Client request input and analysis.
- Identification of confirmed requirements.
- Detection of unclear requirements.
- Identification of missing project details.
- Prioritised questions for clients.
- Structured project brief generation.
- Editable and copyable results.
- AI-powered analysis using Google's Gemini API.

## Tech Stack

- **Frontend:** HTML, CSS, JavaScript
- **Backend:** Python, FastAPI
- **AI Integration:** Google Gemini API
- **Data Validation:** Pydantic

## Project Structure

```text
BriefReady/
├── main.py
├── requirements.txt
├── .gitignore
└── static/
    ├── index.html
    ├── style.css
    └── script.js
```

## Setup and Installation

1. Clone the repository:

```bash
git clone https://github.com/YOUR_USERNAME/BriefReady.git
cd BriefReady
```

2. Install dependencies:

```bash
pip install -r requirements.txt
```

3. Set your Gemini API key as an environment variable:

```bash
# Windows PowerShell
$env:GEMINI_API_KEY="your_api_key"
```

4. Run the application:

```bash
uvicorn main:app --reload
```

5. Open `http://127.0.0.1:8000` in your browser.

## Environment Variables

| Variable | Description |
|---|---|
| `GEMINI_API_KEY` | Your Google Gemini API key |
| `GEMINI_MODEL` | Gemini model used for analysis |

## Purpose

BriefReady aims to reduce misunderstandings, prevent scope confusion and help teams establish project expectations before committing to development.

---

**Built with Python, FastAPI, HTML, CSS, JavaScript and Gemini.**
