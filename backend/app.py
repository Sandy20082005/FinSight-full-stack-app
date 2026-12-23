from flask import Flask, jsonify
from flask_cors import CORS
from config import Config
from routes.analytics_routes import analytics_bp
from routes.auth_routes import auth_bp
from routes.budget_routes import budgets_bp
from routes.goal_routes import goals_bp
from routes.profile_routes import profile_bp
from routes.transaction_routes import transactions_bp
from services.sample_data import ensure_demo_account_seeded
from storage.json_store import ensure_data_files


def create_app() -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)

    allowed_origins = [o.strip() for o in Config.FRONTEND_URL.split(",") if o.strip()]
    CORS(
        app,
        origins=allowed_origins,
        supports_credentials=True,
    )

    ensure_data_files()
    ensure_demo_account_seeded()

    app.register_blueprint(auth_bp)
    app.register_blueprint(transactions_bp)
    app.register_blueprint(budgets_bp)
    app.register_blueprint(goals_bp)
    app.register_blueprint(analytics_bp)
    app.register_blueprint(profile_bp)

    @app.get("/api/health")
    def health():
        return jsonify({"success": True, "service": "FinSight Flask API", "status": "ok"})

    @app.errorhandler(404)
    def handle_404(_err):
        return jsonify({"success": False, "message": "API endpoint not found."}), 404

    @app.errorhandler(500)
    def handle_500(_err):
        return jsonify({"success": False, "message": "Internal server error."}), 500

    return app


app = create_app()

if __name__ == "__main__":
    host = "0.0.0.0" if Config.IS_PRODUCTION else "127.0.0.1"
    app.run(host=host, port=Config.PORT, debug=not Config.IS_PRODUCTION)
