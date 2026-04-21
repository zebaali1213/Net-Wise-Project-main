"""
NETWISE SERVER — The Backend That Powers the Website
====================================================
This file runs the website and the tools. When you open the site
in a browser, this server sends the pages and runs the network scan
when you click "Yes, Start Scan".

To start: run "python app.py" in the server folder, then open
http://localhost:5001 in your browser.
"""
from dataclasses import asdict

from flask import Flask, jsonify, send_from_directory
from flask_cors import CORS

app = Flask(__name__, static_folder='..', static_url_path='')
CORS(app)


@app.route('/')
def index():
    """Send the home page when someone visits the site."""
    return send_from_directory(app.static_folder, 'index.html')


@app.route('/api/ping', methods=['GET'])
def ping():
    """Simple test — returns a message so we know the server is running."""
    return jsonify({'status': 'success', 'message': 'Flask is running'})


@app.route('/api/scan/network', methods=['POST'])
def network_scan():
    """Runs the network scan when the user clicks "Yes, Start Scan" on the Zeba page."""
    from tools.network_scan import run_scan
    try:
        report = run_scan(skip_consent=True)
        return jsonify({'status': 'success', 'data': asdict(report)})
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 500


@app.route('/api/scan/vulnerability', methods=['POST'])
def priscila_vulnerability_scan():
    """Runs the Priscila vulnerability assessment when the user confirms."""
    try:
        from tools.device_vulnerability_check import (
            run_device_vulnerability_check,
            generate_full_report,
        )

        results = run_device_vulnerability_check()
        report_text = generate_full_report(results)

        return jsonify({
            'status': 'success',
            'data': {
                'results': results,
                'report_text': report_text
            }
        })
    except Exception as e:
        return jsonify({'status': 'error', 'message': str(e)}), 500


@app.route('/<path:path>')
def serve_static(path):
    """Send HTML, CSS, JS, and image files when the browser asks for them."""
    return send_from_directory(app.static_folder, path)


if __name__ == '__main__':
    app.run(debug=True, port=5001)
