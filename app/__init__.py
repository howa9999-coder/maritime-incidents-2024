from flask import Flask


app = Flask(__name__, static_folder='static')
app.secret_key = "your_secret_key"
from app import routes
