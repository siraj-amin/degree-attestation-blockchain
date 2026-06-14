"""
Degree Attestation Chatbot Agent
Rule-based natural language interface to the blockchain API.
Understands questions like:
  - "Is degree DEG001 valid?"
  - "Verify DEG010"
  - "Tell me about DEG002"
  - "How many degrees are on the ledger?"
  - "List all degrees"
"""

import re
import requests
from flask import Flask, request, jsonify
from flask_cors import CORS

app = Flask(__name__)
CORS(app)

# Your existing blockchain REST API on EC2
API_BASE = "http://localhost:3000"

PORT = 5000


# ---------------------------------------------------------
# Intent detection via keyword matching
# ---------------------------------------------------------
def detect_intent(text):
    text = text.lower()

    # greetings
    if re.search(r'\b(hi|hello|hey|salam|assalam)\b', text):
        return "greeting"

    # help
    if re.search(r'\b(help|what can you|how do|how to|guide)\b', text):
        return "help"

    # count / how many
    if re.search(r'\b(how many|count|total|number of)\b', text):
        return "count"

    # list all
    if re.search(r'\b(list|show all|all degrees|everyone)\b', text):
        return "list"

    # verify / check (default if a degree ID is present)
    if re.search(r'\b(verify|check|valid|authentic|real|fake|status|about|find|lookup|look up)\b', text):
        return "verify"

    return "unknown"


# ---------------------------------------------------------
# Extract a degree ID like DEG001 from the text
# ---------------------------------------------------------
def extract_degree_id(text):
    match = re.search(r'(deg\s*-?\s*\d+)', text, re.IGNORECASE)
    if match:
        # normalize "deg 001" / "deg-001" -> "DEG001"
        return re.sub(r'[\s-]', '', match.group(1)).upper()
    return None


# ---------------------------------------------------------
# API calls to the blockchain backend
# ---------------------------------------------------------
def verify_degree(degree_id):
    try:
        res = requests.get(f"{API_BASE}/verify/{degree_id}", timeout=15)
        data = res.json()
        if data.get("success"):
            return data["data"]
        return None
    except Exception as e:
        return {"error": str(e)}


def get_all_degrees():
    try:
        res = requests.get(f"{API_BASE}/degrees", timeout=15)
        data = res.json()
        if data.get("success"):
            return data["data"]
        return []
    except Exception as e:
        return {"error": str(e)}


# ---------------------------------------------------------
# Build natural-language replies
# ---------------------------------------------------------
def format_degree_reply(degree):
    status = degree["status"]
    if status == "active":
        reply = (
            f"Yes — degree {degree['degreeID']} is authentic and currently valid. "
            f"It was issued to {degree['studentName']} for a {degree['degreeTitle']} "
            f"from {degree['university']} on {degree['issueDate']}."
        )
    else:
        reason = degree.get("revocationReason", "no reason provided")
        reply = (
            f"Warning: degree {degree['degreeID']} exists on the ledger but has been REVOKED. "
            f"It was issued to {degree['studentName']} ({degree['degreeTitle']}, {degree['university']}), "
            f"but the issuer revoked it. Reason: {reason}."
        )
    reply += f" The on-chain document fingerprint is {degree['documentHash'][:16]}..."
    return reply


def handle_message(message):
    intent = detect_intent(message)
    degree_id = extract_degree_id(message)

    if intent == "greeting":
        return ("Hello! I'm the Attestra verification assistant. "
                "Ask me to verify a degree, for example: \"Is DEG001 valid?\"")

    if intent == "help":
        return ("I can check academic credentials on the blockchain. Try:\n"
                "- \"Is degree DEG001 valid?\"\n"
                "- \"Verify DEG010\"\n"
                "- \"How many degrees are on the ledger?\"\n"
                "- \"List all degrees\"")

    if intent == "count":
        degrees = get_all_degrees()
        if isinstance(degrees, dict) and degrees.get("error"):
            return "I couldn't reach the ledger right now. Please try again shortly."
        return f"There are currently {len(degrees)} degree record(s) on the blockchain ledger."

    if intent == "list":
        degrees = get_all_degrees()
        if isinstance(degrees, dict) and degrees.get("error"):
            return "I couldn't reach the ledger right now. Please try again shortly."
        if not degrees:
            return "There are no degrees on the ledger yet."
        lines = [f"Here are the {len(degrees)} degree(s) on the ledger:"]
        for d in degrees:
            lines.append(f"- {d['degreeID']}: {d['studentName']} ({d['degreeTitle']}) — {d['status']}")
        return "\n".join(lines)

    if intent == "verify" or degree_id:
        if not degree_id:
            return ("I can verify a degree if you give me its ID. "
                    "For example: \"Verify DEG001\".")
        result = verify_degree(degree_id)
        if result is None:
            return (f"I couldn't find any record for {degree_id} on the ledger. "
                    f"It may not have been issued, or the ID is incorrect.")
        if isinstance(result, dict) and result.get("error"):
            return "I couldn't reach the ledger right now. Please try again shortly."
        return format_degree_reply(result)

    return ("I'm not sure I understood that. I can verify degrees on the blockchain — "
            "try asking \"Is DEG001 valid?\" or type \"help\".")


# ---------------------------------------------------------
# Routes
# ---------------------------------------------------------
@app.route("/")
def home():
    return jsonify({"message": "Attestra Chatbot Agent is running"})


@app.route("/chat", methods=["POST"])
def chat():
    body = request.get_json(silent=True) or {}
    message = (body.get("message") or "").strip()
    if not message:
        return jsonify({"reply": "Please type a question."})
    reply = handle_message(message)
    return jsonify({"reply": reply})


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=PORT)
