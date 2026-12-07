from flask import jsonify

def success(data=None, message="OK", status=200):
    return jsonify({"success": True, "message": message, "data": data}), status

def error(message="Error", status=400, errors=None):
    body = {"success": False, "message": message, "data": None}
    if errors:
        body["errors"] = errors
    return jsonify(body), status
