
from flask import Flask, request, jsonify
from customer_categorizer import NewCustomerCategorizer

app = Flask(__name__)

categorizer = NewCustomerCategorizer()

@app.route('/')
def index():
    return jsonify({"message": "WealthWise Python backend is running!"})

@app.route('/api/categorize', methods=['POST'])
def categorize():
    data = request.get_json()
    if not data or not isinstance(data, list):
        return jsonify({"error": "Input must be a list of customer records."}), 400
    results = categorizer.preprocess_and_categorize(data)
    return jsonify({"results": results})

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=9000, debug=True)
