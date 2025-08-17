import os, json
from flask import Flask, jsonify, render_template

app = Flask(__name__)
DATA_PATH = os.environ.get("DATA_JSON", os.path.join(os.path.dirname(__file__), "data", "docs.json"))
CATEGORIES_PATH = os.environ.get("CATEGORIES_JSON", os.path.join(os.path.dirname(__file__), "data", "categories.json"))

def load_data():
    with open(DATA_PATH, "r") as f:
        return json.load(f)

def load_categories():
    try:
        with open(CATEGORIES_PATH, "r") as f:
            return json.load(f)
    except FileNotFoundError:
        return {}

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/docs")
def list_docs():
    data = load_data()
    return jsonify(sorted(list(data.keys())))

@app.route("/api/doc/<doc_id>")
def get_doc(doc_id):
    data = load_data()
    if doc_id not in data:
        return jsonify({"error": f"Document '{doc_id}' not found"}), 404
    return jsonify(data[doc_id])

@app.route("/api/categories")
def list_categories():
    return jsonify(load_categories())

if __name__ == "__main__":
    app.run(debug=True)