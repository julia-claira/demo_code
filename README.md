
# Flask Document Predictions Viewer (with Category Names)

- Loads `data/docs.json` with predictions & sentences.
- Loads `data/categories.json` to map numeric IDs -> human-readable names.
- Dropdown to switch documents, two panels for categories + sentences.
- Leaflet map (static center for now).

## JSON formats

### docs.json
{
  "sample_doc_1": {
    "predictions": [16, 4],
    "sentences": [
      ["Landslide debris above Bowlens Creek Rd.", "Building the wall carefully is important"],
      ["Parties who contract services, data", "Rivers must be cleaned when done"]
    ]
  }
}

### categories.json
{
  "4": "Water Quality & Stream Protection",
  "7": "Trails & Recreation",
  "12": "Facility Cleanup & Demolition",
  "16": "Road / Bridge Repair"
}

## Run

```bash
cd flask-doc-viewer
python3 -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
flask --app app --debug run
# http://127.0.0.1:5000
```

## Environment overrides

- `DATA_JSON=/path/to/docs.json`
- `CATEGORIES_JSON=/path/to/categories.json`

## Notes
- Unknown category IDs fall back to "Category N".
- For production, consider serving Leaflet locally or pin a CDN + SRI.
