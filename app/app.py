from app import create_app, socketio

app = create_app()

if __name__ == "__main__":
    # ⭐ IMPORTANTE: Usar socketio.run() en lugar de app.run() para WebSockets
    socketio.run(app, debug=True, host="0.0.0.0", port=5000)