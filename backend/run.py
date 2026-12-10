"""Start the API for development: python run.py  (http://127.0.0.1:5000). The Vite dev server proxies /api to it."""

from marlowby_api import create_app
from marlowby_api.cli import seed
from marlowby_api.extensions import db

app = create_app()

if __name__ == "__main__":
    with app.app_context():
        db.create_all()
        seed()
    app.run(host="127.0.0.1", port=5000, debug=False)
