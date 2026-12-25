from flask import Flask, jsonify, render_template, request

from package import compute_package_quote, default_nights_distribution

app = Flask(__name__)


@app.route("/")
def index():
    """Render the Umrah package calculator and shareable quote studio."""
    return render_template("index.html")


@app.route("/api/default-nights")
def api_default_nights():
    """Return the default (Makkah 1, Madina, Makkah 2) nights split for a given day count."""
    try:
        days = int(request.args.get("days", 15))
    except (TypeError, ValueError):
        return jsonify({"error": "Invalid days value."}), 400

    makkah1, madina, makkah2 = default_nights_distribution(days)
    return jsonify({"makkah1": makkah1, "madina": madina, "makkah2": makkah2})


@app.route("/api/calculate", methods=["POST"])
def api_calculate():
    """Compute package quote and itemized breakdown from JSON inputs."""
    payload = request.get_json(silent=True) or {}
    try:
        legs = payload.get("legs", [])
        if len(legs) != 3:
            return jsonify({"error": "Exactly 3 stay legs are required."}), 400

        quote = compute_package_quote(
            legs_data=legs,
            ticket=payload.get("ticket", 0),
            visa_sar=payload.get("visa_sar", 0),
            avg_taken=payload.get("avg_taken", 4.5),
            separate_room=payload.get("separate_room", False),
            separate_room_beds=payload.get("separate_room_beds", 0),
            package_type=payload.get("package_type", "shuttle"),
        )
        return jsonify(quote)
    except (TypeError, ValueError) as exc:
        return jsonify({"error": str(exc)}), 400


if __name__ == "__main__":
    app.run(debug=True)
